# Portfolio

Personal portfolio and interactive project lab for Neel Contractor. The `/lab`
section lets visitors try selected projects in the browser with no clone and no
install.

## Demos

| Demo | Route | Label | What runs | What to try |
|---|---|---|---|---|
| **neural-swarms** | [`/lab/neural-swarms`](src/app/lab/[slug]/page.tsx) | **Coming soon** — local CLI | No browser sandbox yet; title, project pointers, and copy-paste local run commands | Install the CLI and launch a swarm of coding agents locally |
| **NeuralCode** | [`/lab/neuralcode`](src/app/lab/neuralcode/page.tsx) | **Live** invite-only | Real NeuralCode CLI + toy repo running inside a [BrowserPod](https://browserpod.io) WASM microVM in your browser tab | Unlock with the invite code, paste a hidden throwaway OpenRouter key, and ask `fix the failing test in coupon.py` |
| **my-fast-rlm** | [`/lab/my-fast-rlm`](src/app/lab/[slug]/page.tsx) | **Coming soon** — local CLI | No browser sandbox yet; title, project pointers, and copy-paste local run commands | Clone and run the real `fast-rlm` CLI locally |
| **Always On Agent** | [`/lab/always-on-agent`](src/app/lab/[slug]/page.tsx) | **Coming soon** — local stack | No browser sandbox yet; title, project pointers, and copy-paste local run commands | Clone and run the real stack locally with Docker |
| **RouterAI** | External guest deployment (see [`docs/demos/routerai.md`](docs/demos/routerai.md)) | **Coming soon** — separate deploy | Real chat app in a separate deployment with guest sessions and caps | Pick a model and send a message (link is added once the separate Vercel project is deployed) |

The live NeuralCode page includes copy-paste local run commands, source links,
and a clear status when the live sandbox is closed or can’t start. Projects
without a browser sandbox show a project overview and local run commands only.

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
```

## Deployment notes

Deploy on Vercel with `DEMOS_ENABLED=true` and a long random
`LIVE_NEURALCODE_INVITE_CODE` only when you are ready to share the live
NeuralCode sandbox with invited interviewers. The live panel stays closed
unless both env vars are set. See the
[NeuralCode runbook](docs/demos/neuralcode-runbook.md) for the production
verification checklist.
