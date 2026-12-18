# Interactive Project Demos — Build Checklist

> **Goal:** an interviewer can try every project from the portfolio in under 60 seconds — no clone, no `uv sync`, no Docker, no API key, no trust in my laptop.

- **Status:** planning (audit + decisions done, nothing built yet)
- **Owner:** Neel
- **Last updated:** 2026-12-17
- **Repo:** `theneelbuilds/portfolio` (Next.js 16, App Router, static today)

---

## How to use this file

1. Work top to bottom. **Do not start a stage until the previous stage's gate is green.**
2. **One checkbox = one small commit.** If a checkbox needs more than ~150 lines, split it.
3. Every commit must pass `bun run lint` and `bun run build` before pushing.
4. Feature flags default to **off**. Nothing is public until Stage 8.
5. Never commit a secret. Only `.env.example` with placeholders.
6. Update this file in the same commit that completes the checkbox.

---

## TL;DR — what each repo actually is

| # | Project | What it really is | Needs a custom UI? | Best demo format | Risk | Priority |
|---|---------|-------------------|--------------------|------------------|------|----------|
| 1 | **NeuralCode** | Terminal-first **coding agent harness** (Python + PTY + shell sandbox + tools + subagents) | **Yes — terminal** | Phase A: scripted terminal replay. Phase B: real microVM sandbox with a PTY | **High** (arbitrary shell) | **P0** |
| 2 | **my-fast-rlm** | **RLM inference harness** — LLM writes Python in a REPL, spawns recursive subagents, budgets tokens/$ | **Yes — REPL + trace viewer** | Phase A: replay of a real JSONL run. Phase B: in-browser Pyodide + mock/BYOK model | Medium (code exec, but browser-isolatable) | **P1** |
| 3 | **Always On Agent** | **Always-on agent harness / control plane** — inbox/outbox, cron, memory, approvals, secrets, Telegram, Docker | **Yes — control room** | In-browser simulation with a scripted agent + real state machine | Medium (no real bot/container) | **P1** |
| 4 | **RouterAI** | Full-stack **AI chat app** (Next.js + tRPC + Prisma + Postgres + auth + Stripe) | No — it already has a UI | Separate hosted **guest demo** with caps, linked from the card | Medium (auth, DB, model spend) | **P2** |
| 5 | **Time Vault** | Solana hackathon dApp (Anchor + Next.js frontend) | No | Devnet deploy or short video; optional | Low | **P3** |

### Why the first three need work

- **NeuralCode** is a CLI. There is nothing to click until we render a terminal and give it a disposable machine.
- **my-fast-rlm** is a CLI + JSONL log viewer. The interesting part is the *reasoning trace*, not a chat bubble, so it needs a custom trace UI.
- **Always On Agent** is a Telegram bot inside Docker. Public visitors cannot be given a real Telegram bot, Tailscale, or a shell — so it needs a simulation/control-room UI.
- **RouterAI** already is a web app. The work is deployment, guest access, and spend safety — not UI.
- **Time Vault** is optional and not in the main projects list.

---

## Repo audit (from the READMEs)

### 1. NeuralCode — `theneelbuilds/NeuralCode`

**What it is:** "A minimal coding agent harness written in Python." Terminal-first assistant that runs shell commands, reads/edits files, tracks a plan, and drives any OpenAI-compatible API.

**Runtime requirements:** Python 3.14+, `uv`, an OpenAI-compatible key (`BASE_URL`, `API_KEY`, `MODEL`), macOS Seatbelt / Linux Bubblewrap for shell sandboxing. 23 files, no Dockerfile, no web UI.

**What an interviewer should be able to do:**
- Ask it to fix a failing test in a tiny toy repo.
- Watch it read files, propose edits, and ask permission before risky commands.
- See the todo list, the tool calls, and the diff.
- Hit `/compact`, `/rewind`, `/sessions` and understand the harness features.

**Demo options:**
- **A. Replay (safe, cheap, honest):** ship a recorded JSONL session; play it back with typing animation, pause/step, and annotations. Zero execution.
- **B. Browser simulation (safe, interactive):** xterm.js + virtual filesystem + a deterministic "model" that follows a script. Approval prompts are real UI, commands are fake. Clearly labelled **Simulation**.
- **C. Real sandbox (high value, high effort):** per-session microVM (E2B / Daytona / Fly Machines / Modal), prebuilt image, PTY, no egress, 10-minute TTL, server-side model key with a hard cap.

**Recommendation:** build **A + B** in Stage 3, then **C** behind a flag in Stage 7.

---

### 2. my-fast-rlm — `theneelbuilds/my-fast-rlm`

**What it is:** "A minimal implementation of Recursive Language Models (RLMs) using Deno and Pyodide." The model writes Python in an external REPL, can recurse into subagents, and subagent output comes back as variables/symbols rather than context.

**Key features to show:** recursive decomposition, REPL code cells, custom tools, scoped env vars, typed I/O with Pydantic/JSON Schema, resumable sessions, MCP tools, budget controls (depth/calls/tokens/$), JSONL logs + TUI.

**Runtime requirements:** Python 3.11+, Deno 2+, optional Bun for the TUI, `RLM_MODEL_API_KEY`. 126 files, MIT.

**What an interviewer should be able to do:**
- Paste a long document or pick a sample.
- Watch the agent write REPL cells and recurse into subagents.
- See the budget meter drop and the final validated answer.
- Open the JSONL trace / timeline.

**Demo options:**
- **A. Trace replay:** a real run rendered as an interactive timeline (best signal-to-effort).
- **B. Browser Pyodide:** run actual Python cells in WASM, no server execution. Pair with a deterministic mock model so it works without a key. Optional BYOK (user's own OpenRouter key, kept in memory only).
- **C. Server sandbox:** real `fast-rlm` run per session (reuse Stage 7 infra, expensive).

**Recommendation:** **A** in Stage 4, **B** as a stretch. Avoid **C** until the sandbox is proven.

---

### 3. Always On Agent — `theneelbuilds/always-on-agent`

**What it is:** a self-hosted, always-on personal agent. Telegram/terminal → SQLite inbox → worker → `claude -p` or OpenCode → MCP server (messages, timers, approvals) → outbox. Has memory files, nightly "dream", cron/timers, private Tailscale pages, approval buttons, a secrets page, and GitHub backups.

**Runtime requirements:** Docker, `./setup`, Telegram bot token, Tailscale, Claude login or OpenCode, GitHub App. 80 files.

**What an interviewer should be able to do:**
- Chat with the agent in a Telegram-like pane.
- See the inbox → worker → outbox flow.
- Schedule a timer and watch it fire (time acceleration).
- Approve/deny a `git push` or deploy.
- Browse memory, secrets (redacted), and the nightly dream log.
- Toggle the engine between Claude Code and OpenCode.

**Demo options:**
- **A. In-browser simulation:** real React state machine, scripted agent, fake clock. Zero backend, zero risk. Label **Simulation**.
- **B. Real ephemeral container per session:** OpenCode + free model, fake Telegram over WebSocket. High cost/complexity; only after Stage 7.

**Recommendation:** **A** in Stage 5. Do **B** only if interviewers ask for it.

---

### 4. RouterAI — `theneelbuilds/RouterAI`

**What it is:** an open-source multi-provider AI chat app. Next.js 16, TypeScript, tRPC, Prisma, PostgreSQL, NextAuth (Google OAuth), Cloudflare Turnstile, Stripe, Upstash rate limiting, OpenRouter.

**What an interviewer should be able to do:**
- Open it, pick a model, send a message, get a streamed answer.
- Switch models/providers, see a shared conversation.
- No signup, no Google account, no payment.

**Demo approach:** deploy a **separate** instance at `neelcontractor-routerai.vercel.app` with:
- Guest/anonymous sessions (no OAuth), ephemeral chat rows, cleared on refresh/TTL.
- 2–3 allowlisted free/cheap models; server-side OpenRouter key.
- Per-IP and global daily caps; Turnstile on first message; no uploads; no sharing; no Stripe; no email.
- Seeded demo conversations; read-only settings.

**Recommendation:** Stage 6, after the portfolio-side shell exists.

---

### 5. Time Vault (hackathon, optional)

Solana + Anchor backend, separate Next.js frontend. Needs a wallet and devnet. Not core to the "try my harnesses" story. Deploy the frontend to devnet or record a 60-second video. **P3.**

---

## Target architecture

**Phase 1 — $0, Stages 1–5 (static + browser-only):**

```
Interviewer browser
└── portfolio (existing Vercel Hobby project)
      └── /lab
            ├── /neuralcode   replay + simulated terminal (no execution)
            ├── /rlm          trace player + sandboxed Pyodide iframe
            └── /always-on    control-room simulator
```

**Phase 2 — $0, Stage 6 (separate deployment):**

```
Interviewer browser
├── portfolio /lab  ──link──►  neelcontractor-routerai.vercel.app
│                               └── guest chat, free models, daily cap
└── (prefer a new tab; iframe only if needed)
```

**Phase 3 — deferred, Stage 7 (separate origin + real sandbox):**

```
Interviewer browser
└── portfolio /lab/neuralcode/live  ──iframe──►  neelcontractor-lab.vercel.app
                                                   └── lab API
                                                         ├── Turnstile + invite code
                                                         ├── rate limit + spend breaker
                                                         └── one-time session token
                                                               │
                                                               ▼
                                                   sandbox orchestrator (free credits only)
                                                         └── microVM: NeuralCode + PTY,
                                                             no egress, non-root,
                                                             10-min TTL, destroyed after use
```

### Trust boundaries

| Boundary | Rule |
|---|---|
| Portfolio → `/lab` (Phase 1) | Same origin is acceptable **only because nothing executes server-side and no secret exists there**. Pyodide runs inside a sandboxed iframe with an opaque origin. |
| Portfolio → lab (Phase 3) | Iframe only. Lab is a **different origin** (`neelcontractor-lab.vercel.app` or `lab.<domain>`). No shared cookies/localStorage. |
| Browser → lab API | Same-origin to lab. Turnstile + invite code + rate limit + Zod validation. No secrets in responses. |
| Lab API → sandbox | One-time signed token, server-to-server. Sandbox never reaches the public internet. |
| Sandbox → model API | Egress only through an allowlisted proxy; no user-supplied URLs. |
| RouterAI demo → DB | Separate database. No real user data. Ephemeral rows. |

### Why a separate origin (later)

If a live demo is ever XSS'd or an iframe sandbox is bypassed, it must not be able to read the portfolio's cookies, localStorage, or DOM. `neelcontractor-lab.vercel.app` (or `lab.<domain>`) + `frame-ancestors` is the cheapest strong boundary. Phase 1 does not need it because it has no server execution and no secrets.

---

## Non-negotiable safety rules

1. **No arbitrary code on the portfolio origin.** Ever.
2. **Default-deny egress** from every sandbox. Allowlist only the model proxy.
3. **No secrets in the browser.** Server keys live in env/secret manager, never in `NEXT_PUBLIC_*`.
4. **No user-supplied base URLs, repo URLs, or package names** on the server. SSRF is a feature request, not a bug.
5. **Hard budgets:** per session, per IP, per day, global. Auto-disable on breach.
6. **Ephemeral by default:** no chat persistence, no uploads, no cross-session state.
7. **Iframe without `allow-same-origin` on the portfolio origin.** If the demo needs storage, it lives on its own origin.
8. **Kill switch:** one env var (`DEMOS_ENABLED=false`) disables every demo route.
9. **Validate and cap everything:** body size, message count, token count, runtime, file count.
10. **Treat model output as hostile:** no `dangerouslySetInnerHTML`, no auto-run of tool calls, sanitize markdown.
11. **Redact logs:** never log prompts/keys verbatim; hash IPs; 24-hour retention max.
12. **Human approval for deploys and spend-limit changes.** No auto-deploy of sandbox images from `main`.

---

## Threat model

| Threat | Impact | Mitigation |
|---|---|---|
| Container/sandbox escape → host RCE | Critical | MicroVM (Firecracker/gVisor), non-root, read-only rootfs, no Docker socket, no host mounts, seccomp/AppArmor |
| SSRF via "custom model URL" or image fetch | High | No user URLs; allowlist model hosts; `redirect: "error"`; metadata IP block |
| Secret exfiltration from prompt | High | Sandbox has no secrets; scoped env vars only; redact logs; no `.env` in image |
| Prompt injection → destructive tool call | High | Tool allowlist, workspace-only FS, no network, approval for writes outside workspace |
| Denial of wallet / crypto mining | High | CPU/mem/time quotas, per-session turn cap, global $ cap, circuit breaker, kill switch |
| Bot spam / scraping | Medium | Turnstile, per-IP quotas, ASN throttle, no public API docs |
| XSS in transcript/markdown | High | Sanitize, render code as text, CSP, separate origin, no `allow-same-origin` cross-origin |
| Cross-session data leak | High | New sandbox per session, no shared volumes, destroy on TTL, no persistent DB rows |
| Supply-chain compromise | High | Lockfiles, pinned images by digest, Dependabot, `bun audit`, least-privilege CI token |
| Abuse for illegal content | Medium | Model provider moderation, acceptable-use notice, report link, ban list |
| DoS on portfolio | Medium | Demos on separate origin/deployment; portfolio stays static; rate limits |
| Iframe clickjacking / top navigation | Medium | `sandbox` without `allow-top-navigation`/`allow-popups`; `frame-ancestors` allowlist |

---

## Stage 0 — Decisions & guardrails (docs only)

**Goal:** lock the choices that are expensive to change later.
**Risk:** none.
**Files:** `docs/demos/ADR.md`, `.env.example`, `CHECKLIST.md`

- [x] Read all project READMEs and classify each repo (done in this file).
- [x] Pick the demo URL strategy (see **Locked decisions** below).
- [x] Set the monthly budget ceiling: **$0/month** (no card on file; free tiers only).
- [x] Decide public vs invite-only: **static demos public, anything live/paid invite-only**.
- [x] Decide BYOK: **not in v1** (no user API keys).
- [ ] Write the one-page threat model + acceptable-use notice.
- [ ] Add `.env.example` with every variable name and no values.
- [ ] Add a `DEMOS_ENABLED=false` flag and document the kill switch.

### Locked decisions (2026-12-17)

| Decision | Choice | Why |
|---|---|---|
| Portfolio host | Existing Vercel Hobby project | Already deployed, $0 |
| Static demo URL | `neelcontractor.vercel.app/lab` | No new deployment; no server execution, no secrets |
| Separate-origin URL (only when a live sandbox exists) | `neelcontractor-lab.vercel.app` (second free Vercel project) | Different origin at $0; no DNS purchase |
| RouterAI demo URL | `neelcontractor-routerai.vercel.app` (separate free project) | Isolates auth, DB, and model key from the portfolio |
| Custom domain | **Not required.** If one is bought later: `lab.<domain>` and `routerai.<domain>` | Avoid recurring cost now |
| Budget ceiling | **$0/month hard cap** | No paid APIs, no sandbox provider, no card |
| Access | Static sims/replays public; live model/sandbox demos invite-only | Prevents abuse and denial-of-wallet |
| BYOK | Disabled in v1 | Avoid key handling and support burden |

**Why not `routerai.neelcontractor.vercel.app`?** Vercel owns `vercel.app`; you cannot create nested subdomains under it. Each Vercel project gets one `<project-name>.vercel.app`. Use a separate project name (e.g. `neelcontractor-routerai`), or buy a custom domain if you want true `routerai.<domain>` later.

**$0 rules that follow from this:**

- No server-side LLM calls in Stages 1–5. Use replays, deterministic mocks, and browser-only Pyodide.
- Stage 6 (RouterAI) uses OpenRouter **free** models only, with a daily cap. Free-tier limits are shared per account (currently ~50 requests/day unless credits are purchased — verify before launch). If that is too low, ship a scripted demo instead.
- Stage 7 (real sandbox) is **deferred** until either (a) a provider's free credits cover it, or (b) a paid ceiling is explicitly approved. Do not attach a card for it now.
- Vercel Hobby has monthly caps and may pause rather than bill. Keep the project personal/non-commercial.

**Gate:** domain, budget, and public/invite decision written down.
**Commits:**
1. `docs(demos): record architecture decisions and budget`
2. `chore(env): add demo environment template and kill switch`

---

## Stage 1 — Lab shell & entry points (no backend)

**Goal:** interviewers can discover the demos from the portfolio; every demo is reachable and clearly labelled.
**Risk:** none (static routes only).
**Files:** `src/app/lab/page.tsx`, `src/app/lab/layout.tsx`, `src/data/lab.ts`, `src/components/lab/*`, `src/components/project-card.tsx`, `src/components/section/projects-section.tsx`

- [x] Add `src/data/lab.ts` with one entry per project: slug, title, status (`live` / `simulation` / `replay` / `coming soon`), runtime, safety note, GitHub URL, demo URL.
- [x] Add `/lab` index page with a card per project and a one-line "what to try".
- [x] Add a **Try it** button to `ProjectCard` when a demo exists; keep the GitHub link as secondary.
- [x] Add a status badge (`Live`, `Simulation`, `Replay`, `Coming soon`) so nothing is misleading.
- [x] Add a `/lab/[slug]` placeholder route with a "coming soon" state.
- [x] Add `robots: noindex` to placeholder routes until launch.
- [x] Add a "Run it locally" fallback block with copy-paste commands from the README.

**Gate:** ✅ every project card has a clear next action; no broken links; `tsc`, `eslint`, and `next build --webpack` pass.
**Commits:**
1. `2e2fe93` `feat(lab): add demo registry and lab index`
2. `f3c96c7` `feat(projects): add try-it CTA and demo status badges`
3. `b4ea6d6` `feat(lab): add per-project placeholder routes`
4. `docs(lab): mark Stage 1 complete and add local-run notes`

---

## Stage 2 — Shared demo UI kit

**Goal:** one consistent, accessible shell for all demos.
**Risk:** none.
**Files:** `src/components/lab/terminal.tsx`, `chat.tsx`, `trace.tsx`, `demo-frame.tsx`, `session-banner.tsx`, `error-boundary.tsx`, `src/lib/lab/*`

- [x] `DemoFrame`: header, status badge, "reset" button, "report a problem" link, GitHub link, expiry timer.
- [x] `SessionBanner`: "Ephemeral demo — don't paste secrets or personal data" + "Simulation" variant.
- [x] `Terminal`: xterm.js wrapper with read-only mode, typing animation, ANSI colors, copy button, mobile fallback.
- [x] `Chat`: message list, streaming cursor, code blocks, model badge, retry.
- [x] `TraceViewer`: collapsible steps, tool-call cards, token/$ counters, timeline scrubber.
- [x] `ApprovalPrompt`: keyboard-accessible Approve/Deny with a clear consequence line.
- [x] `ErrorBoundary` + friendly failure states (timeout, budget hit, disabled).
- [x] Keyboard/a11y pass: focus rings, `aria-live` for streaming, reduced motion.
- [x] Dark/light parity with the portfolio theme.

**Preview:** `/lab/kit` (noindex) renders every primitive and variant, including a live error-boundary test.

**Gate:** ✅ Storybook-less demo page renders every primitive; Lighthouse accessibility **100/100** on `/lab/kit`.
**Commits:**
1. `9ad8ed1` `feat(lab): add demo frame and session banner`
2. `0ed893c` `feat(lab): add terminal component`
3. `49294c7` `feat(lab): add chat and trace viewer primitives`
4. `33dffa1` `feat(lab): add approval prompt and error states`
5. `914e807` `feat(lab): add demo kit showcase page`
6. `d988436` `fix(a11y): label icon-only navbar links`

---

## Stage 3 — NeuralCode demo (replay + simulated terminal)

**Goal:** an interviewer can feel the harness without installing Python.
**Risk:** low (no execution).
**Files:** `src/app/lab/neuralcode/*`, `src/data/neuralcode-session.ts`, `src/components/lab/neuralcode/*`

- [ ] Capture one real NeuralCode session as JSONL (bug-fix task, ~20 turns). Redact paths/keys.
- [ ] Build a parser that turns JSONL into typed steps (user, model, tool call, tool result, permission, todo).
- [ ] Build the **Replay** player: play/pause, step, speed, jump to tool call, show diff.
- [ ] Build the **Simulated terminal**: virtual FS (`src/app`, `tests`, `README.md`), commands `ls`, `cat`, `pytest`, `/compact`, `/rewind`, `/sessions`.
- [ ] Add a scripted "model" with 3 scenarios: fix a failing test, add a feature, explain the repo.
- [ ] Add permission prompts for `rm`, `git push`, and writes outside the workspace; make Deny meaningful.
- [ ] Add a todo panel and a context-window meter that moves as the session runs.
- [ ] Add "What is real vs simulated" panel + link to the real repo.
- [ ] Add reset and a 5-minute idle reset.
- [ ] Mobile: terminal keyboard row (Esc, Tab, Ctrl-C, arrows) or a read-only replay fallback.

**Gate:** a non-technical interviewer can complete one scenario in <3 minutes without instructions.
**Commits:**
1. `feat(neuralcode): add session JSONL parser and types`
2. `feat(neuralcode): add replay player`
3. `feat(neuralcode): add virtual filesystem and terminal commands`
4. `feat(neuralcode): add scripted scenarios`
5. `feat(neuralcode): add permission prompts and todo panel`
6. `feat(neuralcode): add context meter and honesty panel`
7. `fix(neuralcode): mobile keyboard and idle reset`

---

## Stage 4 — my-fast-rlm trace playground

**Goal:** show recursive decomposition and budgets visually.
**Risk:** low–medium (browser Python only, or replay).
**Files:** `src/app/lab/rlm/*`, `src/components/lab/rlm/*`, `public/demos/rlm/*.jsonl`

- [ ] Capture a real RLM run JSONL with subagents, REPL cells, and a validated `FINAL`.
- [ ] Build the trace timeline: root → subagents → REPL cells → final.
- [ ] Add a REPL cell viewer with syntax highlighting and stdout/stderr.
- [ ] Add budget meters: depth, calls, tokens, $ — animate as the trace plays.
- [ ] Add a sample-context picker (long document, reviews, code) with a "paste your own" box (client-only, never uploaded).
- [ ] Add a **Pyodide sandbox** (lazy-loaded) that runs Python cells locally with no network; disable `fetch`/`import` escape hatches and show a clear "runs in your browser" note.
- [ ] Add a deterministic mock model so the live demo works with no API key.
- [ ] Optional (flag): BYOK OpenRouter, key in memory only, never sent to our server.
- [ ] Add "open raw JSONL" and "run locally" links.

**Gate:** trace plays smoothly on a 5-year-old laptop; Pyodide bundle is lazy and <5 MB gzipped initial load.
**Commits:**
1. `feat(rlm): add trace types and sample run`
2. `feat(rlm): add recursive trace timeline`
3. `feat(rlm): add REPL cell viewer`
4. `feat(rlm): add budget meters`
5. `feat(rlm): add browser Pyodide sandbox`
6. `feat(rlm): add mock model and sample contexts`
7. `docs(rlm): document what runs locally vs simulated`

---

## Stage 5 — Always On Agent control-room simulator

**Goal:** make the always-on agent's architecture tangible without a real bot.
**Risk:** low (pure client-side simulation).
**Files:** `src/app/lab/always-on/*`, `src/components/lab/always-on/*`, `src/lib/lab/always-on-machine.ts`

- [ ] Model the system as a state machine: inbox → worker → runner → outbox, plus scheduler and approvals.
- [ ] Build the Telegram-like chat pane with typing indicator and message status.
- [ ] Build the ops sidebar: queue depth, next timer, last dream, engine (Claude/OpenCode), uptime.
- [ ] Add 3 scripted scenarios: morning brief, schedule a reminder, deploy with approval.
- [ ] Add a fake clock (1× / 60× / 1440×) so timers and crons visibly fire.
- [ ] Add the approvals flow: `git push` / deploy → Approve/Deny → consequence + audit line.
- [ ] Add memory viewer (markdown files) and a nightly "dream" diff.
- [ ] Add a secrets page with redacted values and a "the agent never sees the value" explainer.
- [ ] Add an architecture diagram that highlights the active hop during the simulation.
- [ ] Add reset and "what is simulated" panel.

**Gate:** the diagram and the chat stay in sync; every scenario is completable with keyboard only.
**Commits:**
1. `feat(always-on): add simulation state machine`
2. `feat(always-on): add telegram-style chat pane`
3. `feat(always-on): add ops sidebar and fake clock`
4. `feat(always-on): add timer and cron scenarios`
5. `feat(always-on): add approvals flow`
6. `feat(always-on): add memory and dream viewer`
7. `feat(always-on): add secrets explainer`
8. `feat(always-on): add live architecture diagram`

---

## Stage 6 — RouterAI guest demo (separate deployment)

**Goal:** a real, working chat demo with no signup and no cost blow-up.
**Risk:** medium (auth, DB, model spend).
**Files:** `RouterAI` repo (separate), `docs/demos/routerai.md`

- [ ] Fork/branch `RouterAI` for demo mode; keep the patch small and upstreamable.
- [ ] Add `DEMO_MODE=true`: anonymous guest session, no Google OAuth, no signup.
- [ ] Seed 3 demo conversations and 3 allowlisted models (free/cheap).
- [ ] Store guest chats in memory or a TTL table; delete on refresh and after 1 hour.
- [ ] Add Turnstile on the first message; per-IP message cap and global daily $ cap.
- [ ] Disable uploads, sharing, Stripe, email, settings writes, and account deletion in demo mode.
- [ ] Add a visible banner: "Guest demo — chats are ephemeral; don't paste secrets."
- [ ] Add a health endpoint + spend log + circuit breaker.
- [ ] Deploy to `neelcontractor-routerai.vercel.app` (or `routerai.<domain>` later) with its own DB and env; no production data. Use Neon/Vercel Postgres free tier.
- [ ] Link from the portfolio card; add `frame-ancestors` if embedding (prefer new tab).

**Gate:** 20 consecutive guest chats work; kill switch stops new messages within 60s; no secret appears in the client bundle.
**Commits:**
1. `feat(demo): add guest session mode`
2. `feat(demo): seed models and conversations`
3. `feat(demo): add turnstile and rate limits`
4. `feat(demo): disable paid and destructive features`
5. `feat(demo): add spend circuit breaker`
6. `chore(deploy): add demo environment and health check`
7. `docs(routerai): add demo runbook and kill switch`

---

## Stage 7 — Real NeuralCode sandbox (invite-only, flagged)

**Status:** **deferred under the $0 ceiling.** The Stage 3 simulation is the public demo. Start this stage only when a provider's free credits cover the image, or when a paid ceiling is explicitly approved.
**Goal:** let a interviewer run the actual harness on a disposable microVM.
**Risk:** **high** — do not ship without the Stage 8 security review.
**Files:** `sandbox/` (new service), `src/app/api/lab/session/*`, `src/app/lab/neuralcode/live/*`

- [ ] Confirm free-credit coverage or an approved paid ceiling **before writing code**.
- [ ] Build a minimal image: Python 3.14, `uv`, NeuralCode, a toy repo with a failing test, non-root user.
- [ ] Pin the base image by digest; no secrets in the image; read-only rootfs; `/workspace` tmpfs.
- [ ] Add a PTY server inside the sandbox that exposes one WebSocket, authenticated by a one-time token.
- [ ] Add the orchestrator: create sandbox on demand, inject the token, destroy on TTL/disconnect.
- [ ] Add a server-side model proxy with an allowlisted model, max turns, max tokens, and a $ cap.
- [ ] Add no-egress policy; allow only the model proxy; block metadata IPs and DNS rebinding.
- [ ] Add resource limits: 1 vCPU, 512 MB RAM, 128 PID, 10-minute wall clock, 5-minute idle.
- [ ] Add Turnstile + invite code + per-IP concurrency = 1.
- [ ] Add a session token (HMAC, 15 min, HttpOnly, Secure, SameSite=Lax) and bind the WS to it.
- [ ] Add a hard kill: `DEMOS_ENABLED=false`, global spend breaker, and per-session `docker kill` equivalent.
- [ ] Add a red-team suite: escape attempts, fork bombs, network scans, prompt injection, huge output.
- [ ] Add a "this is a real disposable machine" banner and a 60-second onboarding prompt.

**Gate:** red-team suite passes; a sandbox escape is not reproducible; cost per session is measured and under budget.
**Commits:**
1. `feat(sandbox): add pinned NeuralCode image`
2. `feat(sandbox): add PTY websocket server`
3. `feat(sandbox): add orchestrator and TTL cleanup`
4. `feat(sandbox): add model proxy with budgets`
5. `feat(sandbox): add network egress deny policy`
6. `feat(sandbox): add session tokens and invite gate`
7. `feat(sandbox): add kill switch and spend breaker`
8. `test(sandbox): add escape and abuse suite`
9. `feat(neuralcode): add live terminal route`
10. `docs(sandbox): add incident runbook`

---

## Stage 8 — Hardening & launch

**Goal:** make it boring, observable, and safe to share publicly.
**Risk:** medium.
**Files:** `next.config.mjs`, `src/proxy.ts`, `docs/demos/*`, `.github/workflows/*`

- [ ] Add CSP with nonces: `default-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors` allowlist.
- [ ] Add HSTS, COOP, CORP, `Permissions-Policy`, and `Cache-Control: no-store` on demo APIs.
- [ ] Add Zod validation + 16 KB body cap + 30s timeout on every demo route.
- [ ] Add rate limits: 3 sessions/IP/hour, 1 concurrent, 20 messages/session.
- [ ] Add global caps: daily $ and daily sessions; alert at 50/80/100%.
- [ ] Add structured logs with hashed IPs and 24-hour retention.
- [ ] Add Sentry (or equivalent) with PII scrubbing.
- [ ] Add Playwright e2e for the 3 portfolio demos + RouterAI guest flow.
- [ ] Add a load test (k6) for the lab API and one sandbox session.
- [ ] Run an OWASP-style review: authz, SSRF, XSS, CSRF, injection, headers, secrets, dependencies.
- [ ] Add `SECURITY.md`, acceptable-use notice, and a report-abuse link.
- [ ] Add a "Demos" section to the README and a 60-second Loom/GIF.
- [ ] Turn on `DEMOS_ENABLED=true` for the public demos only; keep the real sandbox invite-only.
- [ ] Verify on mobile Safari, Chrome, Firefox; verify reduced motion and keyboard-only.

**Gate:** security checklist signed off; p95 first interaction <2s on 4G; kill switch tested in production.
**Commits:**
1. `chore(security): add CSP and hardened headers`
2. `feat(api): add validation, size caps, and timeouts`
3. `feat(api): add rate limits and global budgets`
4. `feat(obs): add structured logs and error tracking`
5. `test(e2e): add demo flows`
6. `test(load): add k6 scenarios`
7. `docs(security): add threat model and acceptable use`
8. `feat(lab): enable public demos behind flags`

---

## Stage 9 — Post-launch operations

- [ ] Weekly spend review; adjust caps.
- [ ] Monthly dependency and image updates (Dependabot + digest bumps).
- [ ] Quarterly red-team rerun (prompt injection, escape, SSRF).
- [ ] Incident runbook: disable demos, rotate keys, notify, post-mortem.
- [ ] Collect interviewer feedback ("did this help you evaluate the project?").
- [ ] Retire demos that cost more than they signal.

**Commits:** `chore(ops): add weekly spend review`, `docs(ops): add incident runbook`, etc.

---

## Interviewer UX requirements (acceptance)

- **0 clicks to value:** the card says what it is and what to try.
- **No signup, no email, no API key** for the default path.
- **<60 seconds** from portfolio to first meaningful interaction.
- **Clear honesty label:** `Live`, `Simulation`, `Replay`, or `Coming soon`.
- **"What to try" chips:** e.g. "Fix the failing test", "Ask it to refactor", "Approve the deploy".
- **Reset** always visible; **session expiry** always visible for live demos.
- **Failure is graceful:** timeout → "Try the replay" link; budget hit → "Demo paused, come back tomorrow".
- **Mobile fallback:** replay mode if the terminal keyboard is awkward.
- **No dead ends:** GitHub + "run locally" + architecture diagram on every demo page.

---

## What NOT to build

- ❌ A shell on the portfolio origin.
- ❌ Docker-in-Docker on Vercel.
- ❌ A generic "run any repo" feature.
- ❌ User-supplied model base URLs, package names, or image names.
- ❌ Persistent chat history for anonymous visitors.
- ❌ A public Telegram bot token or Tailscale access for a demo.
- ❌ `allow-same-origin` on an iframe served from the portfolio origin.
- ❌ Logging raw prompts, API keys, or full IPs.
- ❌ Auto-deploying sandbox images from `main` without review.

---

## Budget — $0/month plan

| Item | $0 choice | Cost |
|---|---|---|
| Portfolio + `/lab` | Existing Vercel Hobby project | $0 |
| RouterAI demo host | Second Vercel Hobby project | $0 |
| Postgres (RouterAI) | Neon free tier or Vercel Postgres free tier | $0 |
| Redis / rate limits | Upstash free tier | $0 |
| Turnstile | Cloudflare free tier | $0 |
| Error tracking | Sentry free tier (or Vercel logs) | $0 |
| Models | OpenRouter free models only, daily cap | $0 |
| Sandbox (Stage 7) | Deferred; free credits only | $0 |
| Domain / DNS | `*.vercel.app` | $0 |
| **Total** | | **$0/mo** |

**Rules:**

- Do not attach a credit card to any demo service.
- Set the OpenRouter daily cap to the free-tier limit and show a friendly "demo paused" message when it is hit.
- Vercel Hobby caps usage and may pause the project; it does not auto-bill. Keep usage personal/non-commercial.
- If a paid ceiling is ever approved, set a hard global cap **below** it and alert at 50/80/100%.

---

## Remaining questions (not blocking Stage 1)

1. Is the OpenRouter free-tier daily limit enough for invite-only RouterAI? If not, ship a scripted demo instead.
2. Do you want a "Lab" link in the navbar, or only on project cards? (Recommend cards only until launch.)
3. Should Time Vault get a demo at all? (Recommend defer.)

### Resolved

| Date | Question | Decision |
|---|---|---|
| 2026-12-17 | Demo hostname | `/lab` on the existing Vercel project for static demos; `neelcontractor-lab.vercel.app` only for a future live sandbox |
| 2026-12-17 | Budget ceiling | **$0/month**, free tiers only, no card |
| 2026-12-17 | Access model | Static demos public; live model/sandbox demos **invite-only** |
| 2026-12-17 | BYOK | Not in v1 |
| 2026-12-17 | RouterAI placement | Separate deployment, new tab (not embedded) |
| 2026-12-17 | Portfolio URL | `https://neelcontractor.vercel.app/` |
| 2026-12-17 | Nested `*.vercel.app` subdomain | **Not possible** — use a separate Vercel project name instead |

---

## Progress

| Stage | Status | Gate |
|---|---|---|
| 0 — Decisions | ✅ locked | $0 budget, `/lab` on portfolio, live demos invite-only |
| 1 — Lab shell | ✅ done | `/lab`, card CTAs, placeholder pages, local-run blocks |
| 2 — UI kit | ✅ done | `/lab/kit` renders all primitives; Lighthouse a11y 100 |
| 3 — NeuralCode replay/sim | ⬜ not started | 3-min scenario |
| 4 — RLM playground | ⬜ not started | trace + budget meters |
| 5 — Always On simulator | ⬜ not started | 3 scenarios |
| 6 — RouterAI guest demo | ⬜ not started | 20 chats + kill switch |
| 7 — Real sandbox | ⬜ not started | red-team pass |
| 8 — Hardening & launch | ⬜ not started | security sign-off |
| 9 — Ops | ⬜ not started | runbook |
