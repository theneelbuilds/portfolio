# Demos — architecture decision record (ADR)

Locked decisions for the `/lab` interactive demos. Updated 2026-12-24; earlier
decisions (2026-12-17 to 2026-12-19) are preserved in `CHECKLIST.md`.

## Budget and host

- **Budget:** `$0/month`, no card, no payment of any kind. No paid sandboxes
  or model API keys on the server. Free tiers only.
- **Host:** existing Vercel Hobby project, `/lab` under the portfolio domain.
  RouterAI runs as a **separate** Vercel project. `vercel.app` does not allow
  nested subdomains, so the RouterAI project uses its own project-name
  subdomain (planned `neelcontractor-routerai.vercel.app`).

## Per-demo decisions

| Demo | Decision | Why |
|---|---|---|
| **NeuralCode** | Invite-only **live** panel runs the real CLI + toy repo in a [BrowserPod](https://browserpod.io) WASM microVM inside the visitor's tab; local run commands below | Arbitrary shell/Python stays off the portfolio server; `$0` server compute; no E2B account/card (E2B can require $5 card verification); fresh ephemeral pod per tab |
| **RouterAI** | Separate guest-mode deployment planned (`docs/demos/routerai.md`); linked in a new tab, not embedded | Isolates OAuth/DB/Stripe/OpenRouter key from the portfolio; needs its own operator credentials |

Replay/mock/simulator demos (NeuralCode session replay, my-fast-rlm trace
playground, Always On Agent control room) were removed on owner request
(2026-12-24) because they were hardcoded frontend simulations rather than the
real project CLI. my-fast-rlm and Always On Agent are listed again as
**Coming soon** pages with project pointers and local run commands only; they
have no browser sandbox until real CLI sandboxing exists.

## Sandbox and network rules

- **No CLI code on the portfolio server.** The only demo API is
  `GET/POST /api/lab/neuralcode/access`, which checks `DEMOS_ENABLED` and the
  invite code and never receives prompts or keys.
- **BrowserPod egress allowlist** in `src/lib/lab/neuralcode/browserpod-live.ts`:
  setup `GET https://files.pythonhosted.org/packages/*`, then session
  `POST https://openrouter.ai/api/v1/chat/completions` only. HTTPS, default
  port, no userinfo, redirects error, `credentials: "omit"`,
  `referrerPolicy: "no-referrer"`.
- **NeuralCode live key:** visitor's own throwaway OpenRouter key typed with
  hidden `read -rs` inside the pod terminal; lives only in that tab's pod env;
  never sent to the portfolio server, cookies/localStorage, or logs.
- **Pinned artifacts:** NeuralCode commit `e487fab…` (21 files), BrowserPod
  runtime `4.4.0` from BrowserPod's CDN with visible attribution (Community
  Licence), 23 SHA-256-verified Python artifacts.
- **Kill switch:** `DEMOS_ENABLED=false` closes the gate; active live tabs poll
  status and reload to discard their pod within ~15 s. Closing the tab always
  destroys the pod.

## Security posture

- Nonce CSP per request (`src/proxy.ts` + `src/lib/security/csp.ts`,
  `strict-dynamic`), HSTS, COOP/CORP, Permissions-Policy, `no-store` on demo
  APIs.
- Access route: Zod validation, 16 KB streaming body cap, 10 s read timeout,
  SHA-256 + timing-safe invite compare, per-IP/global/session rate limits,
  daily unlock cap with 50/80/100% alerts, hashed-IP structured logs.
- In-memory rate limits are per-warm-instance on Vercel; the invite code is
  the primary gate for the invite-only preview. A shared Redis store is the
  upgrade path before public high-traffic use.

## Consequences / accepted trade-offs

- Nonce CSP makes pages dynamically rendered (no full static export of `/lab`).
- BrowserPod Python 3.12 preview has no native extensions; pure-Python wheels
  only, fixed toy repo, no arbitrary repos/uploads.
- Live sandbox setup takes ~30–40 s and depends on BrowserPod's CDN, PyPI, and
  OpenRouter free-model availability; failures show a direct-reload error with
  local-run commands.
- "1 concurrent / 20 messages per session" cannot be server-enforced for
  in-tab BrowserPod pods; they are pod-per-tab by construction, with no server
  sandbox to cap.
