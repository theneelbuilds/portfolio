import { RLM_SANDBOX_CSP, RLM_SANDBOX_SRCDOC } from "@/lib/lab/rlm/sandbox-doc";

export const runtime = "nodejs";

/**
 * Serves the isolated Python sandbox document at a real URL so it receives
 * its own CSP instead of inheriting the parent page's nonce-based policy.
 * The iframe that embeds this route is sandboxed without allow-same-origin,
 * so the document still runs in an opaque origin with no access to the
 * portfolio.
 */
export function GET() {
  return new Response(RLM_SANDBOX_SRCDOC, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": RLM_SANDBOX_CSP,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
    },
  });
}
