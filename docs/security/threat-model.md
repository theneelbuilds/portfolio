# Threat model — interactive lab demos

Last reviewed: 2026-12-24

This is the one-page threat model for the public `/lab` demos in this
repository. It covers the static portfolio deployment, the in-tab BrowserPod
NeuralCode sandbox, the browser-only Pyodide sandbox in the my-fast-rlm
playground, the Always On Agent simulator, and the (separate) RouterAI guest
demo. The budget rule for everything here is **$0/month, no card, free tiers
only**.

## Assets

| Asset | Why it matters | Where it lives |
|---|---|---|
| Portfolio origin and deployment secrets | Could be used to deface or spend the Vercel project | Vercel project env vars only |
| Visitor's OpenRouter key | Visitor-owned credential; must never reach our server or logs | Visitor's browser tab / BrowserPod shell env only |
| Portfolio server filesystem and other origin data | Must not be readable by demo code | Never mounted into any in-tab sandbox |
| Model spend | Hard ceiling is $0 to Neel | No server-side model key; visitor BYOK in live sandbox, separate capped guest deployment for RouterAI |
| Availability of the lab | Abusive bursts should not exhaust free-tier quotas | Vercel edge + in-memory rate limits + daily cap |
| Invite code | Shared only with interviewers; brute-force must be expensive | Vercel env var, timing-safe compare, rate limited |
| Visitor privacy | No prompts, keys, raw IPs, or pasted documents in logs | Structured logs with hashed IPs; browser-only processing |

## Actors

- **Interviewer / invited visitor** — trusted to use a throwaway key, not
  trusted with server secrets.
- **Anonymous internet visitor** — can view public pages and replay/simulation
  demos; cannot unlock the live sandbox without the invite code.
- **Malicious website or injected prompt** — may try to make the CLI exfiltrate
  the visitor's key, escape the sandbox, or flood output.
- **Abuser / bot** — may try to brute-force the invite code, spam the access
  API, or exhaust free-tier limits.

## Trust boundaries and controls

### 1. Portfolio origin (Next.js on Vercel)

- **No demo shell, Python, or model calls run on the server.** The only API
  route is `POST/GET /api/lab/neuralcode/access`, which checks the invite gate
  and returns JSON.
- **Content-Security-Policy** (per-request nonce, `strict-dynamic`,
  `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`) is issued
  in `src/proxy.ts`. Only `/lab/neuralcode` adds BrowserPod, OpenRouter,
  `files.pythonhosted.org`, and `wss://*.browserpod.io` to
  `connect-src`/`worker-src`. Other pages stay on `connect-src 'self'`.
- **Headers**: HSTS (2 years, preload), COOP `same-origin`, CORP
  `same-origin`, `X-Content-Type-Options: nosniff`, `X-Frame-Options:
  SAMEORIGIN` (needed only for the self-hosted Pyodide sandbox document;
  main pages also send CSP `frame-ancestors 'none'`), `Permissions-Policy`
  disabling camera/mic/geolocation/payment/USB/topics, and `Cache-Control:
  no-store` on `/api/lab/*`.
- **COOP/COEP** (`require-corp`) is scoped to `/lab/neuralcode` because
  BrowserPod needs `SharedArrayBuffer`; the rest of the portfolio is not
  cross-origin isolated.
- **Access API hardening**: Zod schema (strict object, trimmed 1–512 char
  code), streaming 16 KB body cap with a 10 s read timeout, timing-safe SHA-256
  compare, no-store responses, in-memory limits (10 attempts / IP / 10 min,
  120 attempts / hour globally, 3 successful unlocks / IP / hour, daily global
  unlock cap default 200 with 50/80/100% structured alerts), hashed IP logs
  with `LAB_LOG_SALT`, and kill switch (`DEMOS_ENABLED` +
  `LIVE_NEURALCODE_INVITE_CODE` presence). The invite code, body, and raw IP
  are never logged.

### 2. NeuralCode live sandbox (BrowserPod WASM microVM in the tab)

- **Runs entirely in the visitor's browser tab** via BrowserPod's CDN runtime
  (Community Licence, visible attribution). No server compute, no account, no
  card. Closing/reloading the tab destroys the pod.
- **No access to portfolio DOM/storage/server**: the microVM is a separate
  WASM environment with a virtual filesystem seeded only with a pinned
  NeuralCode snapshot and toy repo (`public/lab/neuralcode/files.json`,
  21 files). It never receives portfolio cookies, `localStorage`, or server
  files.
- **Egress allowlist** in `createGuardedFetch`: setup phase may only `GET
  https://files.pythonhosted.org/packages/*`; session phase may only `POST
  https://openrouter.ai/api/v1/chat/completions`. HTTPS only, default port, no
  userinfo, `credentials: "omit"`, `referrerPolicy: "no-referrer"`,
  `redirect: "error"`, non-GET/POST rejected, `x-stainless-*` headers
  stripped. Any other host/method throws before `fetch`.
- **Pinned supply chain**: 23 artifacts (22 pure-Python wheels + PyYAML sdist)
  are pinned by version and verified against SHA-256 in `bootstrap.py`; no
  pip/uv/native extensions. The pod's system CA bundle is copied over
  certifi's bundle for outbound TLS.
- **Key handling**: the visitor pastes a throwaway OpenRouter key into a
  hidden `read -rs` prompt inside the terminal; it lives only in the pod's
  shell environment for that tab and is sent from the browser to
  `openrouter.ai` only. It never reaches the portfolio server, API routes,
  localStorage/cookies, or logs.
- **Kill switch**: `DEMOS_ENABLED=false` or removing the invite env closes the
  gate. The page renders a closed notice and the invite form is hidden. An
  active tab polls `GET /api/lab/neuralcode/access` every 15 s and reloads to
  discard the in-tab pod when the gate closes (server cannot reach into a
  client-side pod otherwise).
- **Fallback**: the recorded replay is always rendered below the live panel.
  CDN failure, missing cross-origin isolation, unsupported browser, timeout, or
  setup error show a friendly error linking to the replay.

**Residual risks accepted for the invite-only preview**

- The real NeuralCode CLI has shell access *inside the pod* and the key is in
  its environment (the CLI must read it to call OpenRouter). A prompt-injected
  or malicious model turn could print the visitor's own key in their own
  terminal, or include it in a request body to OpenRouter. It cannot send it
  to any other host because egress is allowlisted, and it never reaches our
  server. Mitigation: use a throwaway key with a low spending cap and revoke
  it afterward; the UI says this before the terminal opens.
- The model can flood output or loop; it only affects the visitor's tab.
  Setup log buffers are bounded in memory.
- BrowserPod's runtime is loaded from `rt.browserpod.io` (required by its
  Community Licence). A CDN compromise is outside our control; the live panel
  is invite-only, and the replay remains the safe default. CSP restricts the
  runtime's permissions to its documented origins plus OpenRouter/PyPI.
- No server-side session cap/concurrency limit is possible for client-side
  pods; one pod per tab is inherent, and the daily unlock cap bounds invite
  gate checks. No server model spend exists.

### 3. my-fast-rlm playground (browser-only)

- Captured trace replay and deterministic mock model run in React; the
  visitor's pasted context never leaves the page (no network, no upload).
- Python cells run in a sandboxed iframe (`sandbox="allow-scripts"`, opaque
  origin, no `allow-same-origin`) served from `/lab/rlm-sandbox` with its own
  CSP (`default-src 'none'`, only `cdn.jsdelivr.net` + inline bootstrap +
  `worker-src blob:`). Pyodide loads lazily only on user click; the worker
  disables `fetch`/XHR/WebSocket/sendBeacon/importScripts and Python network
  imports after init; the parent CSP also blocks the iframe from reaching our
  origin. 6 s execution timeout terminates a runaway worker.
- The documented limitation is that Python import blocking plus CSP is not a
  hard VM boundary like BrowserPod; it is still isolated from the portfolio
  origin by the opaque-origin iframe and CSP, with no server execution. No
  secrets or portfolio data are reachable from that origin.

### 4. Always On Agent control room (pure simulation)

- Deterministic React state machine only. No Telegram bot, Docker, Tailscale,
  MCP server, model call, or credentials. "Secrets" are visibly redacted
  placeholders; approvals mutate only local state.

### 5. RouterAI guest demo (separate deployment, tracked in `docs/demos/routerai.md`)

- Must be a separate Vercel project with separate env vars and database, no
  production data, guest-only sessions, allowlisted free/cheap models, Turnstile
  on first message, per-IP and global daily caps, spend circuit breaker, and
  no uploads/sharing/Stripe/email inside demo mode. If it is not running, the
  portfolio card links to the repo instead of a live guest app.

## Supply chain and dependencies

- Dependencies are locked in `bun.lock`; `bun test`, lint, typecheck and
  `bun run build` must pass before deploy.
- External runtime code is limited to BrowserPod CDN (pinned 4.4.0 URL, no
  self-hosting per licence), Pyodide CDN inside the isolated sandbox (pinned
  0.29.3), pinned PyPI artifacts verified by SHA-256, and OpenRouter API.
- No analytics or ad scripts; no visitor prompts/keys in logs or error
  reporting.

## Known gaps / follow-ups

- Real-key end-to-end happy path and production Vercel header/BrowserPod boot
  verification require the operator's Vercel deployment and a throwaway
  OpenRouter key; see `docs/demos/neuralcode-runbook.md`.
- In-memory rate limits reset on cold starts / are per-instance. Before a
  high-traffic public launch, swap in a shared store (for example Upstash
  Redis free tier) for `RateLimiter`, `DailyCap`, and alerting; the current
  invite-only preview is bounded by the invite gate and $0 server spend.
- Sentry/error-reporting PII scrubbing: the current lab uses structured
  console logs with hashed IPs and no prompt/key logging; wire the optional
  error reporter in `docs/security/owasp-review.md` to a Sentry project if one
  is added later.
- RouterAI guest deployment is external to this repository; see its runbook.

## Abuse reporting

Report abuse or a vulnerability through the private security advisory link in
`SECURITY.md` (or open an issue at
<https://github.com/NeelContractor/portfolio/issues>). Do not include real API
keys, exploit payloads containing secrets, or other people's data.
