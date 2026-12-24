# Portfolio

Personal portfolio and interactive project lab for Neel Contractor. The `/lab`
section lets visitors try selected projects in the browser with no clone, no
install, and no account.

![Lab demo tour — NeuralCode replay, my-fast-rlm trace playground, and Always On Agent control room](docs/demos/lab-tour.gif)

## Demos

| Demo | Route | Label | What runs | What to try |
|---|---|---|---|---|
| **NeuralCode** | [`/lab/neuralcode`](src/app/lab/neuralcode/page.tsx) | **Replay** public · **Live** invite-only | Recorded session playback; optional invite-only live panel runs the real NeuralCode CLI + toy repo inside a [BrowserPod](https://browserpod.io) WASM microVM in your browser tab | Step through the failing-coupon-test replay; if invited, paste a hidden throwaway OpenRouter key and ask `fix the failing test in coupon.py` |
| **my-fast-rlm** | [`/lab/my-fast-rlm`](src/app/lab/my-fast-rlm/page.tsx) | **Simulation** + browser Python | Captured JSONL trace replay, deterministic mock model, and browser-only Pyodide sandbox in an opaque-origin iframe | Toggle Recorded run / Mock model, pick a sample or paste your own context, scrub the recursive timeline, load the Python sandbox and run a cell |
| **Always On Agent** | [`/lab/always-on-agent`](src/app/lab/always-on-agent/page.tsx) | **Simulation** | Pure client-side state machine: Telegram-like chat, inbox → worker → runner → outbox, fake clock, approvals, memory, nightly dream, redacted secrets | Run a scenario, approve/deny a simulated `git push`, switch engines, watch the active-hop diagram, open the dream and secrets tabs |
| **RouterAI** | External guest deployment (see [`docs/demos/routerai.md`](docs/demos/routerai.md)) | Guest demo (separate deploy) | Real chat app in a separate deployment with guest sessions and caps | Pick a model and send a message (link is added once the separate Vercel project is deployed) |

Every demo page includes honesty labels, a “What is real vs simulated” panel,
copy-paste local run commands, source links, reset/restart controls, and a
fallback path. The NeuralCode public replay stays available even when the live
sandbox is closed or unsupported in a browser.

### Safety and privacy

- **No CLI code runs on the portfolio server.** The only demo API route is the
  invite gate (`/api/lab/neuralcode/access`); it never receives prompts or API
  keys.
- **NeuralCode live sandbox:** BrowserPod Community Licence runtime loaded from
  its CDN, strict egress allowlist (pinned `files.pythonhosted.org` setup GETs,
  then fixed `openrouter.ai` chat-completions POST only), SHA-256-verified
  pinned packages, ephemeral per-tab pod, visible attribution. The visitor's
  throwaway OpenRouter key is typed hidden inside the terminal and stays in
  the tab; it never reaches this site's server or logs.
- **my-fast-rlm:** captured trace and mock model run locally; pasted context
  never leaves the browser; Python runs in a sandboxed iframe with a dedicated
  CSP, blocked network APIs/imports, and a 6 s timeout.
- **Always On Agent:** 100% simulation — no Telegram bot, Docker, MCP, model
  calls, or real secrets.
- Security headers include a per-request nonce CSP, HSTS, COOP/CORP, and
  `no-store` on demo APIs. See [`SECURITY.md`](SECURITY.md),
  [`docs/security/threat-model.md`](docs/security/threat-model.md),
  [`docs/security/acceptable-use.md`](docs/security/acceptable-use.md), and
  [`docs/security/owasp-review.md`](docs/security/owasp-review.md).

Report abuse or a vulnerability through
[GitHub Security Advisories](https://github.com/NeelContractor/portfolio/security/advisories/new)
(no real keys or private data, please).

### Demo operations

- [NeuralCode live sandbox runbook](docs/demos/neuralcode-runbook.md) — Vercel
  env vars, production verification checklist, invite-code rotation, kill
  switch, BrowserPod limitations, troubleshooting.
- [RouterAI guest demo plan/runbook](docs/demos/routerai.md) — separate
  deployment, guest sessions, caps, Turnstile, circuit breaker.
- [Load tests (k6)](docs/demos/load-testing.md) — access API and one sandbox
  session.
- [Post-launch runbook](docs/ops/runbook.md) and
  [incident runbook](docs/ops/incident-runbook.md).

Environment variables (local development only; see `.env.example` for
placeholders — never commit real values):

```bash
# Live NeuralCode panel is invite-only and closed by default.
DEMOS_ENABLED=false
LIVE_NEURALCODE_INVITE_CODE=
LAB_LOG_SALT=
LAB_DAILY_UNLOCK_CAP=200
```

## Steps to Start

1. Clone locally
```bash
git clone <repo_url>
```

2. cd and install
```bash
cd <project_folder>
bun install
```

3. Run development server
```bash
bun run dev
```

Open [http://localhost:3000/lab](http://localhost:3000/lab).

## Checks

```bash
bun test                 # unit tests (limits, CSP, allowlist, demos, scrubbing)
bun run lint
npx tsc --noEmit
bun run build
# Playwright e2e (needs a browser; use system Chrome or `bunx playwright install chromium`):
PLAYWRIGHT_CHANNEL=chrome bun run test:e2e
# Optional opt-in real BrowserPod boot test:
PLAYWRIGHT_CHANNEL=chrome E2E_LIVE_BROWSER_POD=1 bun run test:e2e
# Update the README GIF (needs a running server on :3100):
bun run record:gif
```

## Deployment notes

Deploy on Vercel with `DEMOS_ENABLED=true` and a long random
`LIVE_NEURALCODE_INVITE_CODE` only when you are ready to share the live
NeuralCode sandbox with invited interviewers. Replays and simulations stay
available regardless, and the live panel stays closed unless both env vars are
set. See the [NeuralCode runbook](docs/demos/neuralcode-runbook.md) for the
production verification checklist.
