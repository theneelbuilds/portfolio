# Interactive Project Demos — Build Checklist

> **Goal:** an interviewer can try every project from the portfolio in under 60 seconds — no clone, no `uv sync`, no Docker, no trust in my laptop. Replays need no key; the live NeuralCode terminal takes the visitor's own throwaway API key inside the sandbox terminal.

- **Status:** building (Stages 1–2 done; Stage 3 replay shipped; live NeuralCode terminal planned for `/lab/neuralcode` only if a truly no-card, no-payment sandbox path exists)
- **Owner:** Neel
- **Last updated:** 2026-12-18
- **Repo:** `theneelbuilds/portfolio` (Next.js 16, App Router)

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
| 1 | **NeuralCode** | Terminal-first **coding agent harness** (Python + PTY + shell sandbox + tools + subagents) | **Yes — terminal** | Phase A: recorded replay. Phase B: real E2B microVM running ttyd/NeuralCode in a cross-origin xterm iframe | **High** (arbitrary shell) | **P0** |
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
- **C. Real sandbox (high value, high effort):** per-session E2B microVM from a pinned template: Python 3.14 + `uv` + NeuralCode + `ttyd` + a toy repo with a failing test. `/lab/neuralcode` embeds ttyd's xterm.js over HTTPS in a cross-origin iframe. Egress denies all except fixed model API domains; the visitor's BYOK key is typed inside the terminal via `read -rs` and never reaches Vercel; 2-minute heartbeat timeout + 10-minute hard cap; kill on close beacon or TTL.

**Recommendation:** ship **A** (replay) as the always-available fallback, then **C** (live E2B terminal) behind a flag in Stage 7. **B** (browser simulation) is optional and lower priority than the real CLI.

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

**Phase 3 — planned, Stage 7 (live terminal iframe from E2B's own origin):**

```
Interviewer browser
└── portfolio /lab/neuralcode  (replay by default; gated live panel)
      ├── POST /api/lab/session ───► Vercel function (holds E2B_API_KEY only)
      │                               creates sandbox, starts ttyd, returns URL + expiry
      ├── heartbeat / end ────────► /api/lab/session/heartbeat, /end
      └── iframe (cross-origin) ──► https://<port>-<sandbox>.e2b.app/<random-path>
                                         └── ttyd (xterm.js) → start.sh → NeuralCode
                                             ├── toy repo in /workspace
                                             ├── BYOK prompt (`read -rs`) inside terminal
                                             └── outbound: deny all except fixed model API domains
```

No second Vercel project is required for the terminal itself: the interactive shell is served by the sandbox's own E2B origin, never the portfolio origin.

### Trust boundaries

| Boundary | Rule |
|---|---|
| Portfolio → `/lab` (Phase 1) | Same origin is acceptable **only because nothing executes server-side and no secret exists there**. Replay text is sanitized; Pyodide (if used) runs in a sandboxed iframe with an opaque origin. |
| Portfolio page → E2B terminal (Phase 3) | Cross-origin iframe from E2B's HTTPS origin. The shell and ttyd never run on the portfolio origin. `allow-same-origin` + `allow-scripts` is allowed only on the cross-origin E2B terminal, never on same-origin content. |
| Browser → lab API | Same-origin to the portfolio. Turnstile + invite code + rate limit + Zod validation. Signed session token in an HttpOnly cookie or header. No Neel secrets in responses. |
| Lab API → sandbox | E2B API key is server-side only. Server starts ttyd with an unguessable base path and one client. The server never receives the visitor's model key. |
| Sandbox → model API | Default-deny egress; allowlist only fixed provider hostnames over HTTPS. No user-supplied base URLs. The visitor's BYOK key lives only in the sandbox terminal session, is never logged by our app, and dies with the VM. |
| RouterAI demo → DB | Separate database. No real user data. Ephemeral rows. |

### Why the terminal is cross-origin

If a live demo is ever XSS'd or an iframe sandbox is bypassed, it must not be able to read the portfolio's cookies, localStorage, or DOM. Serving the terminal from E2B's origin gives that boundary without a second Vercel project: the portfolio origin only runs the gated session API and embeds the cross-origin iframe. If you later want the API itself on a separate host, `neelcontractor-lab.vercel.app` remains an option.

---

## Non-negotiable safety rules

1. **No arbitrary code on the portfolio origin.** Ever. The live shell runs only inside an E2B microVM in a cross-origin iframe.
2. **Default-deny egress** from every sandbox. Allowlist only fixed model API hostnames over HTTPS; never user-supplied base URLs.
3. **No Neel secrets in the browser.** The visitor's BYOK model key is entered only inside the sandbox terminal, never sent to the portfolio page/API, and never logged by our app. Advise a throwaway key with a spending cap.
4. **No user-supplied base URLs, repo URLs, or package names** on the server. SSRF is a feature request, not a bug.
5. **Hard budgets:** per session, per IP, per day, global. E2B credit meter with alerts; auto-disable on breach.
6. **Ephemeral by default:** no chat persistence, no uploads, no cross-session state.
7. **Never use `allow-same-origin` with `allow-scripts` on same-origin content.** The E2B terminal is cross-origin and may use both; it is never served from the portfolio origin.
8. **Kill switch + TTL:** `DEMOS_ENABLED=false` blocks new sessions and a script kills running sandboxes. Close beacons are best-effort; heartbeat timeout and hard cap guarantee deletion.
9. **Validate and cap everything:** body size, message count, token count, runtime, file count, output size.
10. **Treat model output as hostile:** no `dangerouslySetInnerHTML`, no auto-run of tool calls, sanitize markdown, strip terminal escape sequences from replay text.
11. **Redact logs:** never log API keys, prompts, terminal URLs/tokens or full IPs; hash IPs; 24-hour retention max.
12. **Human approval for deploys and spend-limit changes.** No auto-deploy of sandbox images from `main`.

---

## Threat model

| Threat | Impact | Mitigation |
|---|---|---|
| Container/sandbox escape → host RCE | Critical | MicroVM (Firecracker/gVisor), non-root, read-only rootfs, no Docker socket, no host mounts, seccomp/AppArmor |
| SSRF via "custom model URL" or image fetch | High | No user URLs; allowlist model hosts; `redirect: "error"`; metadata IP block |
| Secret exfiltration from prompt | High | Sandbox has no Neel secrets. Visitor BYOK key lives only in the sandbox env; strip it from tool subprocesses where possible; never log; throwaway-key warning; destroy VM on end |
| Prompt injection → destructive tool call | High | Tool allowlist, workspace-only FS, default-deny egress except fixed model API domains, approval for writes outside workspace |
| Denial of wallet / crypto mining | High | CPU/mem/PID quotas, per-session turn cap, 10-min hard cap, E2B credit meter/alerts, kill switch |
| Bot spam / scraping | Medium | Turnstile, invite code, per-IP quotas, global concurrency cap, no public API docs |
| XSS in transcript/markdown | High | Sanitize replay text and escape sequences, render code as text, CSP, terminal iframe is cross-origin from E2B |
| Cross-session data leak | High | New E2B microVM per session, no shared volumes, kill on close beacon, 2-min heartbeat TTL + 10-min hard cap |
| Leaked terminal URL | High | Unguessable ttyd base path, single client (`-m 1`), ttyd auth if compatible with iframe, never log URL, kill on end |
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
- [x] Set the monthly budget ceiling: **$0/month** (no card or payment of any kind; free tiers only).
- [x] Decide public vs invite-only: **static demos public, anything live/paid invite-only**.
- [x] Decide BYOK: **enabled only for the live sandbox** — visitor's key typed inside the E2B terminal; static demos need no key.
- [ ] Write the one-page threat model + acceptable-use notice.
- [ ] Add `.env.example` with every variable name and no values.
- [ ] Add a `DEMOS_ENABLED=false` flag and document the kill switch.

### Locked decisions (updated 2026-12-18)

| Decision | Choice | Why |
|---|---|---|
| Portfolio host | Existing Vercel Hobby project | Already deployed, $0 |
| Static demo URL | `neelcontractor.vercel.app/lab` | No new deployment; no server execution, no secrets |
| Live terminal URL | `/lab/neuralcode` (replay by default; gated live panel) | One link for interviewers; replay stays the fallback |
| Live terminal host | E2B microVM, embedded as a cross-origin iframe from E2B's HTTPS origin | The shell lives on E2B, not the portfolio origin; no second Vercel project needed |
| RouterAI demo URL | `neelcontractor-routerai.vercel.app` (separate free project) | Isolates auth, DB, and model key from the portfolio |
| Custom domain | **Not required.** If one is bought later: `lab.<domain>` and `routerai.<domain>` | Avoid recurring cost now |
| Budget ceiling | **$0/month hard cap, no payment of any kind** | No paid APIs, cards, or verification payments. E2B Hobby is usable only if signup requires no card/payment; if asked for the $5 verification, stop and stay on replay. Workspace blocks when credits run out |
| Access | Static replays/simulations public; live sandbox invite-only | Prevents abuse and denial-of-wallet |
| BYOK | Live sandbox only: visitor's own key, typed inside the terminal hidden prompt | Keeps Neel's model spend at $0; the key never reaches Vercel/portfolio JS |
| Close cleanup | `pagehide` beacon is best-effort; 2-min heartbeat timeout + 10-min hard cap guarantee cleanup | Browser close/crash can't be trusted |

**Why not `routerai.neelcontractor.vercel.app`?** Vercel owns `vercel.app`; you cannot create nested subdomains under it. Each Vercel project gets one `<project-name>.vercel.app`. Use a separate project name (e.g. `neelcontractor-routerai`), or buy a custom domain if you want true `routerai.<domain>` later.

**$0 rules that follow from this:**

- No server-side LLM calls in Stages 1–5. Use replays, deterministic mocks, and browser-only Pyodide.
- Stage 6 (RouterAI) uses OpenRouter **free** models only, with a daily cap. Free-tier limits are shared per account (currently ~50 requests/day unless credits are purchased — verify before launch). If that is too low, ship a scripted demo instead.
- Stage 7 (live NeuralCode terminal) is **strictly no-payment**. E2B Hobby offers a one-time $100 credit, but E2B notes some accounts are asked for a one-time $5 card verification. **If signup asks for a card or any payment, stop immediately — do not pay.** Keep the Stage 3 replay and only evaluate another no-card provider later after separate review. Never attach a card, leave a payment method on file, or enable auto-recharge. If an E2B account is created with no card, usage is bounded by the one-time credit; when it runs out the workspace blocks and the live terminal falls back to the replay.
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
**Files:** `src/app/lab/neuralcode/*`, `src/data/neuralcode-session.ts`, `src/components/lab/neuralcode/*`, `src/lib/lab/neuralcode/*`

- [x] Capture one real NeuralCode session as JSONL (bug-fix task, ~20 turns). Redact paths/keys. *(Captured with the real harness + a local scripted model endpoint so it is deterministic and free; repo-relative paths, no keys.)*
- [x] Build a parser that turns JSONL into typed steps (user, model, tool call, tool result, permission, todo).
- [x] Build the **Replay** player: play/pause, step, speed, jump to tool call, show diff.
- [ ] Build the **Simulated terminal**: virtual FS (`src/app`, `tests`, `README.md`), commands `ls`, `cat`, `pytest`, `/compact`, `/rewind`, `/sessions`.
- [ ] Add a scripted "model" with 3 scenarios: fix a failing test, add a feature, explain the repo.
- [ ] Add permission prompts for `rm`, `git push`, and writes outside the workspace; make Deny meaningful.
- [ ] Add a todo panel and a context-window meter that moves as the session runs.
- [ ] Add "What is real vs simulated" panel + link to the real repo.
- [ ] Add reset and a 5-minute idle reset.
- [ ] Mobile: terminal keyboard row (Esc, Tab, Ctrl-C, arrows) or a read-only replay fallback.

**Replay shipped (commit `3c01f24`):** `/lab/neuralcode` plays the redacted fixture with xterm.js, play/pause/step/speed/scrubber, todo panel, diff view, permission denial, and repo link. The replay is the always-available fallback for the Stage 7 live terminal. The simulated terminal below is optional if the live E2B terminal ships. The todo panel and repo link are already in the replay; context meter, 3 scripted scenarios, and mobile keyboard row belong to the simulated terminal/live path.

**Gate:** 🟡 replay is understandable in under 3 minutes (~38s auto-play at 1×); simulated terminal scenario not built (optional if Stage 7 live terminal ships).
**Shipped commits:** `a6ce01f` parser + redacted session, `3c01f24` replay player page.
**Original planned commits:**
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

## Stage 7 — Live NeuralCode terminal (E2B microVM, invite-only, flagged)

**Status:** **planned, blocked on confirming a no-payment E2B Hobby signup.** The live terminal must cost **$0 and require no card or payment** — including no $5 verification. E2B notes some accounts are asked for a one-time $5 card verification; if that happens, **do not pay — stop and keep the replay** (only evaluate a different no-card provider after separate review). If a no-card account is available, confirm the credit before writing code. If credits run out or the flag is off, `/lab/neuralcode` stays on the Stage 3 replay.
**Goal:** an interviewer opens `/lab/neuralcode`, starts a live session, gets a real xterm.js terminal (ttyd) from a disposable E2B microVM with the NeuralCode CLI and a toy repo installed, interacts with it, and the VM is deleted when they close/end the session.
**Risk:** **high** — do not ship without Stage 8 hardening and the red-team checks below.
**Files:** `sandbox/` (E2B Dockerfile/template + `start.sh`), `src/app/api/lab/session/*`, `src/app/lab/neuralcode/page.tsx`, `src/components/lab/neuralcode/live-*`

### Live terminal shape (confirmed 2026-12-18)

- `/lab/neuralcode` keeps the replay as the default/public view. When `DEMOS_ENABLED=true` and the invite check passes, a "Start live session" panel swaps in the cross-origin E2B terminal iframe. Any failure/timeout/capacity/budget state falls back to the replay.
- The xterm.js terminal is **ttyd served by E2B on its own HTTPS origin**, embedded with an `<iframe>`. The portfolio origin never serves a shell or a terminal WebSocket.
- The visitor brings their own model key (BYOK). `start.sh` prompts inside the terminal (`read -rs`) for a fixed provider + model and the key, then launches NeuralCode in `/workspace` with the toy repo. The portfolio page and Vercel API never receive the key. It does travel through E2B's HTTPS terminal path to reach the sandbox, so the visitor should use a throwaway key with a low spending cap and revoke it afterwards.
- Closing the tab calls `POST /api/lab/session/end` via `navigator.sendBeacon`, but that is best-effort. A 2-minute E2B timeout with no heartbeat and a 10-minute hard cap guarantee deletion even if the close beacon never arrives.

### Free no-payment alternatives (researched 2026-12-18)

Before paying anything, evaluate no-card/browser-native options. Verify all pricing/limits at build time — these are young products and terms change.

| Option | What it is | Free/no-card terms | Fit for live NeuralCode |
|---|---|---|---|
| **WebTerm** (`webterm.app`) | Browser Linux **simulator** for learning commands | Free, no signup | ❌ Virtual FS only, no real Python/CLI/package install (same category as our replay/simulated terminal) |
| **BrowserPod** (`browserpod.io`) | WASM microVM in the visitor's tab; embeddable npm library + xterm.js; no server compute | Runtime free for any use, no account/key; attribution required; **Python in preview, no native extension modules yet**; Edge Free 1,000 connected hours/mo with account | 🟡 Worth a PoC: zero compute cost, unlimited concurrency, no cleanup. Must verify NeuralCode runs on preview Python (uv/native wheels may not work) and model API is reachable via fetch/CORS or Edge Free |
| **LinuxOnTab** (`linuxontab.com`) | Real Linux kernel in the tab (v86/Alpine, or 2.0 WASM preview); embeddable iframe with `postboot`; close tab destroys VM | Free, no signup; networking through third-party WISP relay | 🟡 Worth a PoC: real shell and xterm, but browser CPU/RAM heavy, Alpine Python/uv 3.14 setup uncertain, small relay sees egress |
| **KilnVM** (`kilnvm.dev`) | Server microVM running a custom Dockerfile, embeddable terminal | Free forever: ~300 sessions/mo, 2 concurrent, 1 image, 2m idle / 5m max; **outbound internet blocked on Free**; Pro $49/mo for allowlists | ❌ Free tier can't call model APIs; Pro violates $0 rule |
| Other early-stage credit providers (Prized, WBX, Spawn, Leap0, Mawio) | Small microVM APIs with one-time welcome credits | Mostly no-card credits or preview, finite and unvetted | ❌/🟡 Not reliable for recurring free public use; no proven embed/security; require separate review |
| Codespaces / Cloud Shell / Play with Docker / Gitpod / Replit | Hosted dev environments or labs | Require login/account, persistent workspace, not per-visitor anonymous embed | ❌ Wrong threat model and UX |

**Decision:** try **BrowserPod** first and **LinuxOnTab** second as no-payment proofs of concept (no signup/card). If neither can run the real NeuralCode CLI + toy repo + BYOK model call reliably, keep the Stage 3 replay and defer the live terminal. E2B remains only if its signup needs no card at all.

### Checklist

- [ ] Create/confirm an E2B Hobby account **only if signup requires no card and no payment**. If asked for the $5 card verification, stop and do not enter card details; stay on the replay (and only evaluate a no-card alternative after separate review). If the free account works, confirm current pricing, calculate expected sessions/credit, and document a stop threshold before writing code.
- [ ] Build and pin the E2B template: Python 3.14, `uv`, NeuralCode, `ttyd`, toy repo with a failing test in `/workspace`, non-root user, no Neel secrets, no `.env`, no Docker socket, minimal packages.
- [ ] Add `start.sh`: fixed provider/model menu, read the API key with `read -rs` (never echo, never write to disk/env file), export only the needed env vars, `exec neuralcode` in `/workspace`; reject arbitrary base URLs and repo URLs.
- [ ] Run `ttyd` on one port with `-W`, `-m 1` (single client), `-b /<random>` base path, and basic auth if compatible with the iframe; verify non-root, no `sudo`, no host mounts, and no secrets in the image.
- [ ] `POST /api/lab/session`: check `DEMOS_ENABLED`, Turnstile + invite code, validate body with Zod; enforce per-IP limits (e.g. 3/hour, 1 concurrent) and a global concurrency cap; call E2B `Sandbox.create` with 1 vCPU, 512 MiB, 2-minute timeout, `network.denyOut` all + `allowOut` fixed model API domains only; start `ttyd`; return iframe URL + expiry and set/return a signed session token.
- [ ] `POST /api/lab/session/heartbeat`: verify session token + sandbox ID; extend timeout no further than 10 minutes from start; return remaining seconds.
- [ ] `POST /api/lab/session/end`: verify session token; `Sandbox.kill`; idempotent; clear session cookie/state.
- [ ] `/lab/neuralcode` live UI: "Live sandbox" panel with countdown, "End session", "Use a temporary key with a spending limit; revoke it afterwards", cross-origin E2B iframe (`sandbox.getHost(port)`), heartbeat every 45s, `pagehide`/`beforeunload` `sendBeacon` to `/end`; graceful fallback to replay on any error/timeout/capacity/budget state.
- [ ] Verify close cleanup: tab close, browser kill, lost network, and missed beacon; sandbox must be gone within 2 minutes (E2B TTL) and never outlive 10 minutes (hard cap).
- [ ] Egress hardening: deny all by default; allow only fixed model API hostnames over HTTPS; no metadata IP, no DNS rebinding, no arbitrary base URLs; confirm curl to a non-allowlisted host gets no response; consider E2B `dnsServers` and private public-URL access where compatible with the iframe.
- [ ] Protect the terminal URL: unguessable base path, one client, ttyd auth if usable in the iframe; never log the URL; ttyd/port stops when the sandbox is killed.
- [ ] Add budget/kill controls: E2B credit meter/alert at 50/80/100%, `DEMOS_ENABLED=false` blocks new sessions and a script kills running sandboxes, daily session cap, no card on file.
- [ ] Logging & privacy: never log API keys, prompts, terminal URL tokens or full IPs; hash IPs; 24-hour retention; friendly error states only.
- [ ] Red-team: escape attempts, fork bomb, non-allowlisted host/network scan, metadata IP, prompt injection reading the visitor key, second client opens the same terminal, sandbox outlives 10 min, huge output flood, kill switch during active sessions, beacon failure cleanup.
- [ ] Add "this is a real disposable Linux VM" banner, 60-second "what to try" prompt, repo link, and replay fallback link.
- [ ] Optional Stage 7b: benchmark a small local model baked into the template; ship only if 4/5 toy runs succeed; label "small demo model, lower quality"; no runtime model downloads.

**Gate:** red-team suite passes; live session works from `/lab/neuralcode`; closing/failed heartbeat destroys the sandbox within 2 minutes and never past 10 minutes; non-allowlisted egress is blocked; the visitor's key never reaches Vercel/portfolio/logs; cost per session and remaining E2B credit are measurable; replay fallback works.

**Commits:**
1. `docs(sandbox): record E2B live terminal design and budget`
2. `feat(sandbox): add pinned NeuralCode E2B template`
3. `feat(sandbox): add ttyd start script with BYOK hidden prompt`
4. `feat(api): add session create endpoint with caps`
5. `feat(api): add heartbeat and end endpoints`
6. `feat(api): add Turnstile, invite gate, and kill switch`
7. `feat(neuralcode): add live terminal iframe panel and replay fallback`
8. `test(sandbox): add red-team and cleanup tests`
9. `docs(sandbox): add incident runbook and credit runbook`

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
- **No signup, no email, no API key** for the default replay path. The live NeuralCode terminal uses the visitor's own temporary key, entered only inside the sandbox terminal.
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
- ❌ A terminal WebSocket hosted on the portfolio origin.
- ❌ Docker-in-Docker on Vercel.
- ❌ A generic "run any repo" feature.
- ❌ User-supplied model base URLs, package names, or image names.
- ❌ A server-side/shared NeuralCode model key for the live sandbox.
- ❌ An E2B public URL without an unguessable path, single client, and short TTL.
- ❌ Persistent chat history for anonymous visitors.
- ❌ A public Telegram bot token or Tailscale access for a demo.
- ❌ `allow-same-origin` on an iframe served from the portfolio origin.
- ❌ Logging raw prompts, API keys, terminal URLs, or full IPs.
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
| Sandbox (Stage 7) | E2B Hobby one-time $100 credit **only if signup needs no card/payment**; if $5 verification is requested, do not proceed | $0 |
| Visitor model tokens (Stage 7) | Visitor's own capped throwaway key (not paid by Neel); advise a free/trial key if they have one | $0 to Neel; visitor pays their provider |
| Domain / DNS | `*.vercel.app` | $0 |
| **Total** | | **$0/mo** |

**Rules:**

- **No payment of any kind — no card, no one-time verification charge, no auto-recharge.** If E2B asks for its $5 card verification, stop immediately and use the Stage 3 replay. Never enter card details for a "free" demo service.
- E2B Hobby is $0/month with a one-time $100 credit, but E2B says some accounts are asked for a one-time $5 card verification. Since Neel does not want to pay anything, that request is a hard stop and fallback to replay. If a no-card account is available: at E2B's published per-second rates (as of 2026-12-18: $0.000014/vCPU/s + $0.0000045/GiB/s), a 5-minute sandbox at 1 vCPU / 0.5 GiB is **$0.004875** (~$0.005; 10-minute hard cap ~$0.00975; 1 hour ~$0.0585) before any template-build costs, so $100 covers roughly 20,000 five-minute sessions. The credit is one-time; when it runs out without a payment method, the workspace blocks rather than billing. Track credit, alert at 50/80/100%, and fall back to replay when low/exhausted.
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
| 2026-12-17 | Demo hostname | `/lab` on the existing Vercel project for static demos; live terminal is an E2B-origin iframe, so no second Vercel project is needed for it |
| 2026-12-17 | Budget ceiling | **$0/month**, free tiers only, **no card or payment of any kind**. E2B Hobby's one-time $100 credit only if signup needs no card; if the $5 verification is requested, stop and stay on replay |
| 2026-12-17 | Access model | Static demos public; live model/sandbox demos **invite-only** |
| 2026-12-17 | BYOK | Not in v1 for static demos; live sandbox added 2026-12-18 (visitor BYOK inside terminal) |
| 2026-12-17 | RouterAI placement | Separate deployment, new tab (not embedded) |
| 2026-12-17 | Portfolio URL | `https://neelcontractor.vercel.app/` |
| 2026-12-17 | Nested `*.vercel.app` subdomain | **Not possible** — use a separate Vercel project name instead |
| 2026-12-18 | Live terminal shape | `/lab/neuralcode` replay by default; gated live panel iframes E2B `ttyd`/xterm.js from E2B's origin; real NeuralCode CLI + toy repo in `/workspace` |
| 2026-12-18 | Live terminal key | Visitor BYOK typed inside the terminal via `read -rs`; never sent to the portfolio or Vercel API; never logged |
| 2026-12-18 | Close cleanup | `pagehide` `sendBeacon` to `/end` is best-effort; heartbeat 45s, 2-min E2B timeout, 10-min hard cap guarantee deletion |
| 2026-12-18 | Sandbox safety | No Neel secrets in template; non-root; default-deny egress + fixed model host allowlist; single client; unguessable path; invite-only + Turnstile + caps + kill switch |

---

## Progress

| Stage | Status | Gate |
|---|---|---|
| 0 — Decisions | ✅ locked | $0 budget, `/lab` on portfolio, live demos invite-only, live terminal design updated 2026-12-18 |
| 1 — Lab shell | ✅ done | `/lab`, card CTAs, placeholder pages, local-run blocks |
| 2 — UI kit | ✅ done | `/lab/kit` renders all primitives; Lighthouse a11y 100 |
| 3 — NeuralCode replay/sim | 🟡 replay shipped | `/lab/neuralcode` replay + fallback; simulated terminal optional if Stage 7 live ships |
| 4 — RLM playground | ⬜ not started | trace + budget meters |
| 5 — Always On simulator | ⬜ not started | 3 scenarios |
| 6 — RouterAI guest demo | ⬜ not started | 20 chats + kill switch |
| 7 — Live NeuralCode terminal | ⬜ planned (only if no-card/no-payment signup works) | red-team pass + close cleanup + egress block |
| 8 — Hardening & launch | ⬜ not started | security sign-off |
| 9 — Ops | ⬜ not started | runbook |
