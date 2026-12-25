# OWASP-style review — interactive lab demos

Reviewed: 2026-12-24
Scope: portfolio `/lab` pages, NeuralCode live-sandbox gate and BrowserPod
client, my-fast-rlm Pyodide sandbox, Always On Agent simulator, headers, and
dependencies. RouterAI is a separate deployment; see `docs/demos/routerai.md`
for its controls and remaining deploy steps.

## Summary

> Scope update (2026-12-24): the NeuralCode replay, my-fast-rlm trace
> playground/Pyodide sandbox, and Always On Agent simulator were removed from
> `/lab` on owner request. Findings below about those removed demos are
> historical; the live NeuralCode sandbox and RouterAI plan remain.

| Area | Status | Notes |
|---|---|---|
| AuthN / AuthZ | ✅ | Invite-only live panel; timing-safe compare; no user accounts or admin routes exposed |
| SSRF | ✅ | No server-side fetch of user URLs; pod egress allowlist is pure + tested; Next upgraded |
| XSS | ✅ | React escaping, no raw HTML rendering, strict nonce CSP (`strict-dynamic`), Next patched past CSP-nonce XSS advisory |
| CSRF | ✅ | No cookies/auth; gate is read-only check; same-origin fetch with `credentials: "omit"`, no CORS headers |
| Injection | ✅ | No SQL/shell on server; Zod-validated body; 16 KB streaming cap; CLI only runs inside visitor's tab pod |
| Security headers / caching | ✅ (local) | CSP, HSTS, COOP/CORP, XFO SAMEORIGIN + frame-ancestors none, Permissions-Policy, no-store on `/api/lab/*`; production header check pending deploy |
| Secrets | ✅ | No real secrets in repo; key never sent to portfolio server; logs hashed IPs only; client error reports scrubbed |
| Dependencies | 🟡 | Upgraded Next 16.1.1 → 16.5.3, zod 4.6.7, postcss 8.5.35; 15 dev/build-time transitive advisories remain (see below) |
| Sandbox isolation | ✅ / caveat | BrowserPod WASM microVM + fetch allowlist; Pyodide opaque-origin iframe + CSP + 6 s timeout (not a hard VM boundary, documented) |
| DoS / abuse | ✅ / caveat | Body cap + timeout, per-IP/global/session limits, daily cap + alerts, fallback replay. In-memory limits are per-instance |
| Logging / privacy | ✅ | Structured JSON with hashed IP; no prompts/codes/keys; no analytics |
| Supply chain | ✅ | Locked `bun.lock`, pinned BrowserPod/Pyodide URLs, 23 SHA-256-verified artifacts |

## Detailed findings by category

### 1. Authentication and authorization

- Only protected function is the live sandbox gate: `DEMOS_ENABLED=true`
  **and** `LIVE_NEURALCODE_INVITE_CODE` must be set. `POST/GET
  /api/lab/neuralcode/access` checks both. Missing either closes the gate with
  403 and the page hides the invite form.
- Code comparison uses SHA-256 digests + `timingSafeEqual` and compares length
  after the constant-time check. The code is never logged, echoed back, or
  stored in state after unlock.
- No admin endpoints, no user accounts, no database, no server-side session
  cookie. BrowserPod pods are ephemeral per tab and controlled by the visitor's
  browser.
- Public replays/simulations have no sensitive action: they only mutate local
  React state.

### 2. SSRF and network controls

- The portfolio server makes **no outbound requests** from any demo route.
  `GET /api/lab/neuralcode/access` and `POST` only read env vars, body, and
  request headers.
- BrowserPod egress is restricted by `isAllowedPodRequest` in
  `src/lib/lab/neuralcode/browserpod-live.ts`: HTTPS, default port, no
  userinfo, setup `GET files.pythonhosted.org/packages/*`, session `POST
  openrouter.ai/api/v1/chat/completions` only. Non-GET/POST rejected; guarded
  fetch forces `credentials: "omit"`, `referrerPolicy: "no-referrer"`,
  `redirect: "error"`; `x-stainless-*` stripped. Covered by
  `tests/neuralcode-guard.test.ts` (hosts, methods, phases, ports, userinfo,
  malformed URLs).
- The Pyodide iframe is served by `/lab/rlm-sandbox` with its own CSP
  (`default-src 'none'`, only `cdn.jsdelivr.net` for initial Pyodide load).
  After init the worker replaces network APIs and blocks Python network
  imports; the document CSP is tightened to `script-src 'none'; connect-src
  'none'; worker-src 'none'`. The iframe is `sandbox="allow-scripts"` (no
  `allow-same-origin`), giving an opaque origin.
- Next.js upgraded to 16.5.3 to include fixes for proxy/middleware bypass,
  image-optimization SSRF/RCE, and RSC DoS advisories. No `next/image` remote
  patterns are configured.

### 3. XSS and content injection

- All dynamic UI text renders through React escaping. MDX is only from local
  content files at build time. `react-markdown` is used without `rehype-raw`
  (raw HTML is not rendered). Replay/demo text from fixtures is sanitized where
  terminal ANSI codes are rendered (no `dangerouslySetInnerHTML` except the
  static blog JSON-LD, which escapes `<`).
- `src/proxy.ts` issues a per-request nonce CSP:
  `default-src 'self'; script-src 'self' 'nonce-…' 'strict-dynamic'
  'wasm-unsafe-eval' https://rt.browserpod.io` (plus `'unsafe-eval'` only
  when `NODE_ENV=development`, for React dev debugging; never in production);
  `style-src 'self'
  'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:;
  connect-src 'self' (+ live-sandbox hosts only on /lab/neuralcode);
  worker-src 'self' blob: (+ rt.browserpod.io on live route); child-src 'self'
  blob:; frame-src 'self' blob: data:; media-src 'self'; object-src 'none';
  base-uri 'none'; form-action 'self'; frame-ancestors 'none'; manifest-src
  'self'; upgrade-insecure-requests`.
- The nested iframe route `/lab/rlm-sandbox` is served with its own isolated
  CSP and excluded from the main proxy matcher. The main `X-Frame-Options` is
  `SAMEORIGIN` only so that route can frame itself; main pages additionally
  send CSP `frame-ancestors 'none'` (modern browsers honor CSP over XFO).
- Verified in headless Chrome: zero CSP violations on `/`, `/lab`,
  `/lab/neuralcode`, `/lab/my-fast-rlm`, `/lab/always-on-agent`; RLM Pyodide
  sandbox loads and runs cells under the isolated route; all inline scripts
  carry nonces.

### 4. CSRF

- No cookies, sessions, or authenticated server state. The access route only
  returns `{ ok: true }` or an error; it does not mutate server state beyond
  in-memory rate counters. CORS is not enabled, and the client sends JSON with
  `credentials: "omit"`. CSRF has no meaningful impact.

### 5. Input validation and injection

- Access body: strict Zod object `{ code: string trimmed 1..512 }`; malformed
  JSON, extra keys, wrong types, and empty values rejected with 400.
- Body is streamed through `readBodyWithLimit` with a 16 KB cap (413) and 10 s
  read timeout (408), so oversized payloads are never fully buffered.
- No SQL, no server-side shell, no template rendering of user input. Demo
  routes other than the gate do not exist. The demo UI templates from captured
  JSONL are parsed defensively (skips invalid lines, caps sizes).

### 6. Security headers and caching

Verified locally against `next start` (production build):

- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload`
- `Cross-Origin-Opener-Policy: same-origin` everywhere; `require-corp` added
  only on `/lab/neuralcode` (needed for SharedArrayBuffer; not applied
  globally to avoid breaking links/external images)
- `Cross-Origin-Resource-Policy: same-origin`
- `X-Content-Type-Options: nosniff`
- `X-Frame-Options: SAMEORIGIN` (+ CSP `frame-ancestors 'none'` on main pages)
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(),
  usb=(), browsing-topics=()`
- `Cache-Control: no-store` on `/api/lab/*` (also set explicitly in the route)
- Referrer-Policy `strict-origin-when-cross-origin`; sandbox iframe adds
  `referrerPolicy="no-referrer"`.

Note: reading the nonce via `headers()` in the root layout makes pages
dynamic-rendered. That is the standard Next.js nonce-CSP tradeoff; pages are
still small and server-rendered on Vercel.

### 7. Secrets and privacy

- `.env.example` has placeholders only; `.env*` ignored except example. No
  keys in repo history or client bundles.
- Visitor OpenRouter key: typed with hidden `read -rs` inside the pod's
  terminal; lives only in the pod shell env for that tab; sent only from the
  browser to `openrouter.ai`; never put in localStorage/cookies, never sent to
  portfolio routes, never logged.
- Invite code: env only, timing-safe compare, never logged.
- Structured logs (`lab.neuralcode.access`) contain event, timestamp, hashed
  IP (SHA-256 with `LAB_LOG_SALT`), outcome, status, duration. No raw IP,
  invite code, prompt, or key. No-ops/log line tests confirm outcomes only.
- Client error reporter (`src/lib/observability/report-error.ts`) scrubs API
  keys, bearer tokens, emails, IPs, truncates messages/stacks, and only logs
  locally. Covered by `tests/report-error.test.ts`. If a Sentry project is
  added later, forward the sanitized payload in `beforeSend` and keep the same
  scrubbing. Vercel function logs provide platform log retention; set the
  project's log retention/review window to 24 hours for demo logs or rely on
  the hashed-IP design.

### 8. Dependency audit

Ran `bun audit` after upgrading direct dependencies and running `bun audit
fix` (semver-compatible transitive updates).

Before: 88 advisories (5 critical, 44 high, 34 moderate, 5 low), including
multiple Next.js 16.1.1 critical/high advisories (image-optimization RCE,
middleware/proxy bypass, RSC DoS, CSP-nonce XSS) and Zod memory exhaustion.

After:

- Direct dependencies upgraded: `next` 16.1.1 → **16.5.3**,
  `eslint-config-next` 16.1.1 → **16.5.3**, `zod` 4.4.3 → **4.6.7**,
  `postcss` 8.5.6/8.5.22 → **8.5.35**. `bun audit fix` updated 21 transitive
  advisories within existing ranges.
- Remaining: **15 advisories (8 high, 6 moderate, 1 low)**, all in build/dev
  transitive chains with no runtime exposure to visitor input:
  - `serialize-javascript@6.0.2` and `toml@3.0.0` and `uuid@9.0.1` via
    `@content-collections/*` / `mdx-bundler` at **build time** (content files
    are repo-owned, not visitor-supplied). Fixing requires upstream bumps
    outside current ranges; track monthly.
  - `zod@3.25.76` via `content-collections` and `eslint-plugin-react-hooks`
    (build/dev only; direct app validation uses zod 4.6.7).
  - `minimatch@3.1.5/10.2.5` via ESLint dev tooling.
  - `postcss-selector-parser@6.0.10` via `@tailwindcss/typography` at build
    time.
- Verify monthly with `bun audit`; Dependabot config is in
  `.github/dependabot.yml`.

### 9. Sandbox and isolation review

- BrowserPod: WASM microVM in the tab; no server compute; no portfolio
  DOM/storage access; strict fetch allowlist; ephemeral; pinned artifacts with
  SHA-256 verification; kill-switch poll reloads active tabs. Residual:
  prompt-injected CLI can expose the visitor's own key inside their own tab or
  to OpenRouter (egress allowlisted); documented with throwaway-key guidance.
- Pyodide: opaque-origin iframe + dedicated CSP + worker API stubs + Python
  import blocks + 6 s timeout + parent CSP. Documented as defense-in-depth, not
  equivalent to a VM boundary; no portfolio data reachable from the opaque
  origin.
- Always On Agent: no real integrations; deterministic React state.

### 10. Availability / abuse

- Access route: 10 attempts / IP / 10 min, 120 / hour global, 3 successful
  unlocks / IP / hour, daily cap default 200 with 50/80/100% log alerts.
  Responses include `Retry-After` where relevant.
- In-memory limitation: Vercel serverless instances are ephemeral and
  isolated; limits are per-warm-instance. The invite code is the primary
  control for the invite-only preview; swap in Upstash/Redis before public
  high-traffic launch.
- The live sandbox failure modes (CDN blocked, no SharedArrayBuffer, setup
  timeout, setup error, process exit) show friendly errors with a direct
  reload option and local-run commands.
- Next.js DoS advisories addressed by the 16.5.3 upgrade. Image optimization
  routes are only used for local OG images; no remote image patterns.

### 11. Supply chain

- Lockfile committed; direct deps updated; CI/build should run `bun install
  --frozen-lockfile`, `bun test`, `bun run lint`, `npx tsc --noEmit`, `bun run
  build`, and e2e before deploy.
- BrowserPod runtime loaded from pinned CDN URL per Community Licence; Pyodide
  pinned to 0.29.3; Python wheels pinned + SHA-256 verified; NeuralCode
  snapshot pinned to commit `e487fab…`.
- No postinstall scripts from untrusted packages added.

## Remaining actions before wider public sharing

1. Deploy and verify production headers/BrowserPod boot/real-key turn (needs
   operator Vercel env + throwaway key); see `docs/demos/neuralcode-runbook.md`.
2. Repeat header/CSP checks on the production deployment (HSTS is only honored
   over HTTPS).
3. Consider a shared rate-limit store (Upstash free tier) if public traffic is
   ever opened beyond invites.
4. Optional: connect a Sentry project with the scrubbed payload / `beforeSend`
   rules; keep the current hashed-IP logging.
5. Track the 15 dev/build-time transitive advisories monthly; upgrade
   `@content-collections/*` / `mdx-bundler` when patched releases land.

## Sign-off

- Local production build: `bun run build` passes; `bun run start` header/CSP
  checks verified.
- Tests: `bun test` (24 unit tests) and `bun run test:e2e` (Playwright,
  Chromium) pass locally; Playwright run includes CSP-aware pages, Pyodide
  sandbox execution, allowlist/limiter/body-cap/CSP/error-scrub tests.
- Headless Chrome smoke: 0 CSP or runtime errors across `/`, `/lab`,
  `/lab/neuralcode`, `/lab/my-fast-rlm`, `/lab/always-on-agent`.
- Keyboard-only scenario completion, reduced-motion emulation, and 390 px
  no-horizontal-overflow checks pass in Chromium.
- Mobile Safari and Firefox could not be run in this environment; verify
  before public launch.
