/**
 * Privacy-scrubbing error reporter for the demo UI.
 *
 * The $0 setup has no Sentry account, so "error tracking" is a structured,
 * scrubbed console event. If a Sentry (or equivalent) project is added later,
 * forward the sanitized payload from reportClientError and configure the same
 * scrubbing in `beforeSend`.
 */

const REDACTIONS: ReadonlyArray<[RegExp, string]> = [
  // OpenRouter / OpenAI style keys and generic bearer tokens.
  [/\bsk-[A-Za-z0-9_-]{8,}\b/g, "[redacted-key]"],
  [/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}\b/gi, "Bearer [redacted-token]"],
  [
    /\b(?:api[_-]?key|token|secret|authorization)\b\s*["']?\s*[:=]\s*["']?[^\s"',;]+/gi,
    "[redacted-secret]",
  ],
  // Email addresses and IPv4 addresses.
  [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[redacted-email]"],
  [/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[redacted-ip]"],
];

export function sanitizeText(input: string, maxLength = 1000): string {
  let text = input;
  for (const [pattern, replacement] of REDACTIONS) {
    text = text.replace(pattern, replacement);
  }
  if (text.length > maxLength) {
    text = `${text.slice(0, maxLength)}…`;
  }
  return text;
}

function sanitizeStack(stack: string | undefined): string | undefined {
  if (!stack) return undefined;
  return sanitizeText(
    stack
      .split("\n")
      .slice(0, 12)
      .join("\n"),
    2000,
  );
}

export interface ErrorReportPayload {
  event: "lab.client_error";
  at: string;
  context: string;
  message: string;
  stack?: string;
  componentStack?: string;
}

export function buildErrorReport(
  context: string,
  error: unknown,
  componentStack?: string | null,
): ErrorReportPayload {
  const err = error instanceof Error ? error : new Error(String(error));
  const stack = sanitizeStack(err.stack);
  return {
    event: "lab.client_error",
    at: new Date().toISOString(),
    context: sanitizeText(context, 120),
    message: sanitizeText(err.message || err.name || "Unknown error", 500),
    ...(stack ? { stack } : {}),
    ...(componentStack
      ? { componentStack: sanitizeText(componentStack, 1200) }
      : {}),
  };
}

export function reportClientError(
  context: string,
  error: unknown,
  componentStack?: string | null,
): void {
  // Scrubbed structured log only: no network call, no prompts, keys, or PII.
  console.error(JSON.stringify(buildErrorReport(context, error, componentStack)));
}
