import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

const MAX_BODY_CHARS = 2048;
const NO_STORE = { "Cache-Control": "no-store" };

function deny(status: number, message: string) {
  return NextResponse.json(
    { ok: false, message },
    { status, headers: NO_STORE },
  );
}

function safeEqual(a: string, b: string): boolean {
  const digestA = createHash("sha256").update(a).digest();
  const digestB = createHash("sha256").update(b).digest();
  return timingSafeEqual(digestA, digestB) && a.length === b.length;
}

export async function POST(request: Request) {
  if (process.env.DEMOS_ENABLED !== "true") {
    return deny(403, "The live sandbox is closed right now. Use the replay below.");
  }

  const expected = process.env.LIVE_NEURALCODE_INVITE_CODE;
  if (!expected) {
    return deny(403, "The live sandbox is invite-only. Use the replay below.");
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return deny(400, "Could not read the invite code.");
  }
  if (text.length > MAX_BODY_CHARS) {
    return deny(413, "Invite code is too long.");
  }

  let code = "";
  try {
    const body = JSON.parse(text) as { code?: unknown };
    if (typeof body.code === "string") code = body.code.trim();
  } catch {
    return deny(400, "Could not read the invite code.");
  }

  if (!code || !safeEqual(code, expected)) {
    return deny(401, "That invite code is not valid.");
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
