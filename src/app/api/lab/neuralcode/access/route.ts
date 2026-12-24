import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { DailyCap } from "@/lib/lab/daily-cap";
import { RateLimiter } from "@/lib/lab/rate-limit";

export const runtime = "nodejs";

const MAX_BODY_CHARS = 16 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

class BodyTooLargeError extends Error {}
class BodyTimeoutError extends Error {}

const BODY_READ_TIMEOUT_MS = 10_000;

/**
 * Read a request body without buffering more than `limit` bytes. Prevents a
 * large payload from being fully materialized in memory just to be rejected.
 */
async function readBodyWithLimit(
  request: Request,
  limit: number,
): Promise<string> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let total = 0;
  let text = "";
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    void reader.cancel().catch(() => undefined);
  }, BODY_READ_TIMEOUT_MS);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (timedOut) throw new BodyTimeoutError();
      if (done) break;
      total += value.byteLength;
      if (total > limit) {
        await reader.cancel().catch(() => undefined);
        throw new BodyTooLargeError();
      }
      text += decoder.decode(value, { stream: true });
    }
    text += decoder.decode();
    return text;
  } finally {
    clearTimeout(timer);
  }
}

const AccessBodySchema = z
  .object({
    code: z.string().trim().min(1).max(512),
  })
  .strict();

/**
 * In-memory limits per warm server instance. They blunt invite-code guessing
 * and abusive bursts; see docs/demos/neuralcode-runbook.md for the shared-store
 * note before high-traffic launch.
 */
const ipLimiter = new RateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 });
const sessionLimiter = new RateLimiter({ limit: 3, windowMs: 60 * 60 * 1000 });
const globalLimiter = new RateLimiter({ limit: 120, windowMs: 60 * 60 * 1000 });

function dailyUnlockLimit(): number {
  const parsed = Number(process.env.LAB_DAILY_UNLOCK_CAP ?? "200");
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 200;
}

const dailyUnlockCap = new DailyCap({ limit: dailyUnlockLimit() });

function deny(
  status: number,
  message: string,
  extraHeaders: Record<string, string> = {},
) {
  return NextResponse.json(
    { ok: false, message },
    { status, headers: { ...NO_STORE, ...extraHeaders } },
  );
}

function safeEqual(a: string, b: string): boolean {
  const digestA = createHash("sha256").update(a).digest();
  const digestB = createHash("sha256").update(b).digest();
  return timingSafeEqual(digestA, digestB) && a.length === b.length;
}

function hashClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";
  const salt = process.env.LAB_LOG_SALT || "portfolio-lab-v1";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 16);
}

function isLiveOpen(): boolean {
  return (
    process.env.DEMOS_ENABLED === "true" &&
    Boolean(process.env.LIVE_NEURALCODE_INVITE_CODE)
  );
}

/** Lightweight status probe used by the client to honor the kill switch. */
export function GET() {
  return NextResponse.json(
    { ok: true, live: isLiveOpen() },
    { headers: NO_STORE },
  );
}

export async function POST(request: Request) {
  const startedAt = Date.now();
  const ipHash = hashClientIp(request);

  const log = (outcome: string, status: number) => {
    // Never log the invite code, raw IP, or request body.
    console.info(
      JSON.stringify({
        event: "lab.neuralcode.access",
        at: new Date().toISOString(),
        ipHash,
        outcome,
        status,
        durationMs: Date.now() - startedAt,
      }),
    );
  };

  const fail = (
    status: number,
    message: string,
    outcome: string,
    extraHeaders?: Record<string, string>,
  ) => {
    log(outcome, status);
    return deny(status, message, extraHeaders);
  };

  if (!isLiveOpen()) {
    return fail(
      403,
      "The live sandbox is closed right now. Use the replay below.",
      "closed",
    );
  }

  const expected = process.env.LIVE_NEURALCODE_INVITE_CODE;
  if (!expected) {
    return fail(
      403,
      "The live sandbox is invite-only. Use the replay below.",
      "missing_invite_env",
    );
  }

  const globalLimit = globalLimiter.check("global");
  if (!globalLimit.allowed) {
    return fail(
      429,
      "Too many attempts right now. Try again later.",
      "global_rate_limited",
      { "Retry-After": String(globalLimit.retryAfterSeconds) },
    );
  }

  const ipLimit = ipLimiter.check(ipHash);
  if (!ipLimit.allowed) {
    return fail(
      429,
      "Too many attempts from this connection. Try again later.",
      "ip_rate_limited",
      { "Retry-After": String(ipLimit.retryAfterSeconds) },
    );
  }

  let text: string;
  try {
    text = await readBodyWithLimit(request, MAX_BODY_CHARS);
  } catch (error) {
    if (error instanceof BodyTooLargeError) {
      return fail(413, "Request body is too large.", "body_too_large");
    }
    if (error instanceof BodyTimeoutError) {
      return fail(408, "Request timed out.", "body_timeout");
    }
    return fail(400, "Could not read the invite code.", "read_error");
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, "Could not read the invite code.", "invalid_json");
  }

  const parsed = AccessBodySchema.safeParse(body);
  if (!parsed.success) {
    return fail(400, "Could not read the invite code.", "invalid_body");
  }

  if (!safeEqual(parsed.data.code, expected)) {
    return fail(
      401,
      "That invite code is not valid.",
      "invalid_code",
    );
  }

  const sessionLimit = sessionLimiter.check(ipHash);
  if (!sessionLimit.allowed) {
    return fail(
      429,
      "This connection already unlocked the live sandbox 3 times in the last hour. Try again later.",
      "session_rate_limited",
      { "Retry-After": String(sessionLimit.retryAfterSeconds) },
    );
  }

  const cap = dailyUnlockCap.record();
  if (!cap.allowed) {
    return fail(
      503,
      "The live sandbox reached its daily session limit. Try again tomorrow, or use the replay below.",
      "daily_cap_reached",
      { "Retry-After": "3600" },
    );
  }
  if (cap.alert) {
    console.warn(
      JSON.stringify({
        event: "lab.neuralcode.cap_alert",
        at: new Date().toISOString(),
        thresholdPercent: cap.alert,
        count: cap.count,
        limit: cap.limit,
      }),
    );
  }

  log("unlocked", 200);
  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
