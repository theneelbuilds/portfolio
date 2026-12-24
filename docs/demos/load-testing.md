# Lab load tests (k6)

Two small k6 scripts cover the server-side surface and one end-to-end in-tab
sandbox session.

## Prerequisites

```bash
brew install k6   # macOS; see k6.io/docs for Linux/Windows
bun run build
bun run start -p 3100
```

Use a local production build or a preview deployment with a high enough
`LAB_DAILY_UNLOCK_CAP` (the invite script only uses the real code every 20th
iteration). **Do not run the sandbox-session script against production while
interviewers are using it**; it boots a real BrowserPod session.

## API load (access status + invite attempts)

```bash
BASE_URL=http://127.0.0.1:3100 INVITE_CODE=test-invite \
  k6 run tests/load/access-route.js
```

Covers:

- `GET /api/lab/neuralcode/access` status probes (p95 < 300 ms, no-store).
- Mixed `POST` invite attempts (invalid codes, real code every 20th) checking
  Zod validation, rate limiting (`Retry-After`), and no-store headers.
- Thresholds: HTTP failure rate < 1%, p95 < 500 ms.

The in-memory rate limiter is expected to return 429 under sustained load
from one IP; that is a pass condition.

## One BrowserPod sandbox session (browser scenario)

```bash
BASE_URL=http://127.0.0.1:3100 INVITE_CODE=test-invite \
  k6 run tests/load/neuralcode-session.js
```

Requires k6 with browser support (Chromium is downloaded by k6). It loads
`/lab/neuralcode`, unlocks with the invite code, clicks Start, and waits for
“Sandbox ready” (up to 120 s). The model turn itself needs a real throwaway
OpenRouter key typed interactively, so it is verified manually (see
`docs/demos/neuralcode-runbook.md`) rather than in k6.
