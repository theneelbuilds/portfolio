# Interactive Project Demos — Build Checklist

> **Goal:** an interviewer can try every project from the portfolio in under 60 seconds — no clone, no `uv sync`, no Docker, no trust in my laptop. Replays need no key; the live NeuralCode terminal takes the visitor's own throwaway API key inside the sandbox terminal.

- [x] NeuralCode live sandbox route is invite-only; the old replay, my-fast-rlm trace playground and Always On Agent control-room simulator were removed on owner request (2026-12-24) because they were playback/simulation UI rather than the real project CLI. Only live BrowserPod NeuralCode and the RouterAI coming-soon entry remain in `/lab`.
- **Status:** local build complete for the live NeuralCode sandbox. Stage 6 RouterAI separate deployment and Stage 7 production deploy + real throwaway-key check remain operator-only. Stages 3–5 replay/simulator items below are historical and have been removed from the codebase.
- **Owner:** Neel
- **Last updated:** 2026-12-24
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
| 1 | **NeuralCode** | Terminal-first **coding agent harness** (Python + PTY + shell sandbox + tools + subagents) | **Yes — terminal** | Phase A: recorded replay. Phase B: invite-only BrowserPod WASM microVM in the visitor's tab running the real CLI + toy repo | **High** (arbitrary shell) | **P0** |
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
- **C. Real sandbox (high value, high effort):** per-visit disposable sandbox running the real NeuralCode CLI + toy repo. Originally scoped for E2B; shipped instead as a **BrowserPod WASM microVM in the visitor's tab** (`/lab/neuralcode`, invite-only live panel) because it costs $0 server compute and needs no card/account. Guarded fetch egress allows only pinned package downloads during setup and the fixed OpenRouter endpoint afterwards; the visitor's BYOK key is typed hidden inside the terminal via `read -rs` and never reaches the portfolio server.

**Recommendation:** **A** (replay) is the always-available fallback; **C** (real CLI) ships as an invite-only BrowserPod live preview behind a flag. **B** (browser simulation) is optional and lower priority than the real CLI.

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
            ├── /my-fast-rlm   trace player + mock model + sandboxed Pyodide iframe
            └── /always-on    control-room simulator
```

**Phase 2 — $0, Stage 6 (separate deployment):**

```
Interviewer browser
├── portfolio /lab  ──link──►  neelcontractor-routerai.vercel.app
│                               └── guest chat, free models, daily cap
└── (prefer a new tab; iframe only if needed)
```

**Phase 3 — shipped as invite-only preview, Stage 7 (BrowserPod WASM microVM in the visitor's tab):**

```
Interviewer browser
└── portfolio /lab/neuralcode  (public replay always visible; invite-only live panel)
      ├── POST /api/lab/neuralcode/access ──► Vercel function (no-store, checks DEMOS_ENABLED
      │                                        + timing-safe invite-code compare; holds no LLM key)
      └── browser tab (route scoped COOP/COEP)
            └── BrowserPod WASM microVM (fresh ephemeral pod per visit)
                  ├── runtime from https://rt.browserpod.io/4.4.0/browserpod.js
                  ├── pinned NeuralCode snapshot + toy repo at /home/user/work
                  ├── bootstrap: 22 pure-Python wheels + PyYAML sdist, SHA-256 checked
                  ├── xterm terminal → hidden read -rs key prompt → real NeuralCode CLI
                  └── guarded fetch allowlist:
                        setup   GET  https://files.pythonhosted.org/packages/*
                        session POST https://openrouter.ai/api/v1/chat/completions
```

No shell, Python, or model call runs on the portfolio server. The visitor's key is typed hidden inside the sandbox terminal and goes only from their browser to OpenRouter; closing the tab discards the ephemeral pod. The public replay remains below as the always-available fallback.

### Trust boundaries

| Boundary | Rule |
|---|---|
| Portfolio → `/lab` (Phase 1) | Same origin is acceptable **only because nothing executes server-side and no secret exists there**. Replay text is sanitized; Pyodide (if used) runs in a sandboxed iframe with an opaque origin. |
| Portfolio page → BrowserPod sandbox (Phase 3) | WASM microVM in the visitor's tab, loaded from BrowserPod's CDN. The shell and Python never run on the portfolio origin. COOP/COEP is scoped to `/lab/neuralcode`; a guarded fetch allowlist limits network by phase. |
| Browser → lab API | Same-origin `POST /api/lab/neuralcode/access` checks `DEMOS_ENABLED` + invite code with a timing-safe compare; responses are `no-store`; no Neel secrets returned. Hardened in Stage 8 with Zod validation, 16 KB body cap, 10 s read timeout, rate limits, and daily unlock cap with alerts. |
| Lab API → sandbox | None: BrowserPod runs client-side with no account/API key and there is no server sandbox to control. The server only verifies the invite code. |
| Sandbox → model API | Guarded fetch allowlist: setup phase `GET files.pythonhosted.org/packages/*` only; session phase `POST openrouter.ai/api/v1/chat/completions` only; HTTPS, default port, no userinfo, redirects error. Fixed base URL/model, no user-supplied URLs. The visitor's key lives only in the pod's terminal env, is never logged by our app, and dies with the tab. |
| RouterAI demo → DB | Separate database. No real user data. Ephemeral rows. |

### Why the sandbox runs in the visitor's browser

Running the shell and Python inside BrowserPod's WASM microVM keeps arbitrary code off the portfolio server and gives each visit a fresh disposable sandbox with zero server compute or cleanup. The portfolio origin only serves static snapshot/bootstrap files and a small invite-check route. The runtime comes from BrowserPod's CDN under its Community Licence (visible attribution), and all outbound pod requests pass through our guarded fetch allowlist.

---

## Non-negotiable safety rules

1. **No arbitrary code on the portfolio server.** Ever. The live shell/Python runs only inside the BrowserPod WASM microVM in the visitor's browser tab.
2. **Default-deny egress** from every sandbox. Allowlist only fixed model API hostnames over HTTPS; never user-supplied base URLs. BrowserPod uses phase-based guarded fetch (`files.pythonhosted.org/packages/*` during setup, then fixed OpenRouter chat-completions POST only).
3. **No Neel secrets in the browser.** The visitor's BYOK model key is entered only inside the sandbox terminal hidden prompt, never sent to the portfolio page/API, and never logged by our app. Advise a throwaway key with a spending cap.
4. **No user-supplied base URLs, repo URLs, or package names** on the server. SSRF is a feature request, not a bug.
5. **Hard budgets:** $0 server compute (BrowserPod in-tab); no paid sandbox accounts; kill switch `DEMOS_ENABLED`; visitor's OpenRouter key is their own capped throwaway key.
6. **Ephemeral by default:** no chat persistence, no uploads, no cross-session state. BrowserPod uses no `storageKey`, so each visit gets a fresh disk.
7. **Keep any embedded content sandboxed.** Prefer the dedicated BrowserPod route with scoped COOP/COEP; never combine `allow-same-origin` + `allow-scripts` on untrusted iframes.
8. **Kill switch + lifetime:** `DEMOS_ENABLED=false` blocks new live unlocks (API returns 403). Pods run only in the visitor's tab and are discarded on close/reload; no server sandbox to clean up.
9. **Validate and cap everything:** body size, message count, token count, runtime, file count, output size.
10. **Treat model output as hostile:** no `dangerouslySetInnerHTML`, no auto-run of tool calls, sanitize markdown, strip terminal escape sequences from replay text.
11. **Redact logs:** never log API keys, prompts, terminal URLs/tokens or full IPs; hash IPs; 24-hour retention max.
12. **Human approval for deploys and spend-limit changes.** No auto-deploy of sandbox images from `main`.

---

## Threat model

| Threat | Impact | Mitigation |
|---|---|---|
| WASM sandbox escape → visitor tab/page | High | BrowserPod WASM microVM isolates shell/Python; guarded fetch limits network; no portfolio secrets/cookies involved in the sandbox; CSP in Stage 8; no server sandbox exists |
| SSRF via "custom model URL" or image fetch | High | No user URLs; fixed OpenRouter URL/model; phase allowlist; `redirect: "error"`; HTTPS/default port/no userinfo |
| Secret exfiltration from prompt | High | No Neel secrets in sandbox. Visitor BYOK key enters via hidden `read -rs` in terminal prompt, lives only in pod env; strip `x-stainless-*` headers; never log; throwaway-key warning; fresh ephemeral pod on close |
| Prompt injection → destructive tool call | High | Pinned toy repo snapshot; shell runs inside BrowserPod microVM; guarded network egress only to fixed model endpoint; workspace is ephemeral |
| Denial of wallet / crypto mining | Low-Medium | $0 server compute (runs in visitor's own tab); visitor uses their own capped OpenRouter key; `DEMOS_ENABLED` kill switch; BrowserPod Community Licence |
| Bot spam / scraping | Medium | Invite code only (current preview); Turnstile + per-IP limits planned Stage 8; no public live API |
| XSS in transcript/markdown | High | Sanitize replay text and escape sequences, React escaping, CSP in Stage 8; live terminal is rendered by BrowserPod's runtime inside the dedicated route |
| Cross-session data leak | High | New ephemeral BrowserPod per visit (no `storageKey`), no shared volumes; disk discarded when tab closes/reloads |
| Invite-code brute force | Medium | Long random invite code, timing-safe compare, `no-store`; add rate limiting in Stage 8 before wider sharing |
| Supply-chain compromise | High | Lockfiles, pinned snapshot + SHA-256 downloads from pinned URLs, BrowserPod CDN version pinned `4.4.0`, Dependabot, `bun audit`, least-privilege CI token |
| Abuse for illegal content | Medium | Model provider moderation, acceptable-use notice, report link, ban list |
| DoS on portfolio | Medium | Demos load statically; live sandbox compute is local to visitor tab; API route is tiny; rate limits planned Stage 8 |
| Clickjacking / framing | Medium | `X-Frame-Options: SAMEORIGIN` (so `/lab/rlm-sandbox` can frame itself) + CSP `frame-ancestors 'none'` on main pages; sandbox route uses `frame-ancestors 'self'` |

---

## Stage 0 — Decisions & guardrails (docs only)

**Goal:** lock the choices that are expensive to change later.
**Risk:** none.
**Files:** `docs/demos/ADR.md`, `.env.example`, `CHECKLIST.md`

- [x] Read all project READMEs and classify each repo (done in this file).
- [x] Pick the demo URL strategy (see **Locked decisions** below).
- [x] Set the monthly budget ceiling: **$0/month** (no card or payment of any kind; free tiers only).
- [x] Decide public vs invite-only: **static demos public, anything live/paid invite-only**.
- [x] Decide BYOK: **enabled only for the live sandbox** — visitor's key typed inside the sandbox terminal hidden prompt; static demos need no key.
- [x] Write the one-page threat model + acceptable-use notice. (`docs/security/threat-model.md`, `docs/security/acceptable-use.md`)
- [x] Add `.env.example` with every variable name and no values.
- [x] Add a `DEMOS_ENABLED=false` flag and document the kill switch.

### Locked decisions (updated 2026-12-19)

| Decision | Choice | Why |
|---|---|---|
| Portfolio host | Existing Vercel Hobby project | Already deployed, $0 |
| Static demo URL | `neelcontractor.vercel.app/lab` | No new deployment; no server execution, no secrets |
| Live terminal URL | `/lab/neuralcode` (public replay; invite-only live panel) | One link for interviewers; replay stays the fallback |
| Live terminal host | BrowserPod WASM microVM in the visitor's tab (runtime from BrowserPod CDN; no E2B account) | $0 server compute, no card/payment, no server shell; one tab = one disposable sandbox; attribution shown |
| RouterAI demo URL | `neelcontractor-routerai.vercel.app` (separate free project) | Isolates auth, DB, and model key from the portfolio |
| Custom domain | **Not required.** If one is bought later: `lab.<domain>` and `routerai.<domain>` | Avoid recurring cost now |
| Budget ceiling | **$0/month hard cap, no payment of any kind** | No paid APIs, cards, or verification payments. E2B is not used because signup can ask for a $5 card verification; if any provider asks for a card/payment, stop and stay on replay/fallback |
| Access | Static replays/simulations public; live sandbox invite-only | Prevents abuse and denial-of-wallet |
| BYOK | Live sandbox only: visitor's own key, typed inside the terminal via `read -rs` | Keeps Neel's model spend at $0; the key never reaches Vercel/portfolio/logs |
| Close cleanup | Closing the tab discards the ephemeral BrowserPod instance | No server sandbox to clean up; no storage key means a fresh disk each visit |

**Why not `routerai.neelcontractor.vercel.app`?** Vercel owns `vercel.app`; you cannot create nested subdomains under it. Each Vercel project gets one `<project-name>.vercel.app`. Use a separate project name (e.g. `neelcontractor-routerai`), or buy a custom domain if you want true `routerai.<domain>` later.

**$0 rules that follow from this:**

- No server-side LLM calls in Stages 1–5. Use replays, deterministic mocks, and browser-only Pyodide.
- Stage 6 (RouterAI) uses OpenRouter **free** models only, with a daily cap. Free-tier limits are shared per account (currently ~50 requests/day unless credits are purchased — verify before launch). If that is too low, ship a scripted demo instead.
- Stage 7 (live NeuralCode sandbox) is **strictly no-payment**. E2B Hobby offers a one-time $100 credit, but E2B notes some accounts are asked for a one-time $5 card verification. **If signup asks for a card or any payment, stop immediately — do not pay.** That is why Stage 7 uses **BrowserPod** instead: the WASM microVM runs in the visitor's browser under the free BrowserPod Community Licence (attribution "Powered by BrowserPod" linking to `https://browserpod.io`, runtime loaded from BrowserPod's CDN, not self-hosted). No BrowserPod account, Edge plan, card, or server compute is required. Never attach a card, leave a payment method on file, or enable auto-recharge. If BrowserPod's CDN fails or the browser lacks isolation/SharedArrayBuffer, fall back to the Stage 3 replay.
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

**Replay shipped (commit `3c01f24`):** `/lab/neuralcode` plays the redacted fixture with xterm.js, play/pause/step/speed/scrubber, todo panel, diff view, permission denial, and repo link. The replay is the always-available fallback below the invite-only BrowserPod live panel. The simulated terminal is optional. The todo panel and repo link are already in the replay; context meter, 3 scripted scenarios, and mobile keyboard row belong to the simulated terminal path.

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
**Files:** `src/app/lab/my-fast-rlm/page.tsx`, `src/components/lab/rlm/*`, `src/lib/lab/rlm/*`, `public/demos/rlm/*.jsonl`

- [x] Capture a real RLM run JSONL with subagents, REPL cells, and a validated `FINAL`.
- [x] Build the trace timeline: root → subagents → REPL cells → final.
- [x] Add a REPL cell viewer with syntax highlighting and stdout/stderr.
- [x] Add budget meters: depth, calls, tokens, $ — animate as the trace plays.
- [x] Add a sample-context picker (long document, reviews, code) with a "paste your own" box (client-only, never uploaded).
- [x] Add a **Pyodide sandbox** (lazy-loaded) that runs Python cells locally with no network; disable `fetch`/`import` escape hatches and show a clear "runs in your browser" note.
- [x] Add a deterministic mock model so the live demo works with no API key.
- [ ] Optional (flag): BYOK OpenRouter, key in memory only, never sent to our server.
- [x] Add "open raw JSONL" and "run locally" links.

**Playground shipped (2026-12-24):** `/lab/my-fast-rlm` renders the recorded reviews trace alongside a deterministic mock model for the three presets and pasted text (client-only, never uploaded), with play/pause/step/scrub playback, timeline, cell viewer, budget meters, and the lazy browser Pyodide sandbox. The sandbox runs in a sandboxed iframe with an opaque origin and a dedicated worker, disables network APIs after Pyodide loads, blocks Python network/import escape hatches, and stops runaway cells after 6s. The real `fast-rlm` CLI still runs locally only; optional BYOK was not built. `public/demos/rlm/reviews.jsonl` stays available as the raw captured fixture.

**Gate:** ✅ trace plays smoothly on a 5-year-old laptop; Pyodide is lazy-loaded only on request (loaded from jsDelivr into the isolated iframe) and no cell text or custom context is uploaded.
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

- [x] Model the system as a state machine: inbox → worker → runner → outbox, plus scheduler and approvals. (`e4dccbf`)
- [x] Build the Telegram-like chat pane with typing indicator and message status. (`83c0e5f`)
- [x] Build the ops sidebar: queue depth, next timer, last dream, engine (Claude/OpenCode), uptime. (`34ca557`)
- [x] Add 3 scripted scenarios: morning brief, schedule a reminder, deploy with approval. (`e4dccbf`)
- [x] Add a fake clock (1× / 60× / 1440×) so timers and crons visibly fire. (`83c0e5f`)
- [x] Add the approvals flow: `git push` / deploy → Approve/Deny → consequence + audit line. (`83c0e5f`)
- [x] Add memory viewer (markdown files) and a nightly "dream" diff. (`7beeacf`)
- [x] Add a secrets page with redacted values and a "the agent never sees the value" explainer. (`7beeacf`)
- [x] Add an architecture diagram that highlights the active hop during the simulation. (`9cd766e`)
- [x] Add reset and "what is simulated" panel. (`83c0e5f`, `69cd40f`)

**Gate:** ✅ diagram and chat stay in sync; every scenario is completable with keyboard only; page at `/lab/always-on-agent` with pure local React state (no Telegram/Docker/MCP/model/secrets). Simulator tests cover scenarios/approval/reset in `tests/always-on.test.ts`, and Playwright covers mouse + keyboard-only flows. **Commits:** `e4dccbf`, `9cd766e`, `34ca557`, `7beeacf`, `83c0e5f`, `69cd40f`.

### Stage 5 shipped commits (adapted names)

1. `e4dccbf` `feat(always-on): add simulation state machine and scenarios`
2. `9cd766e` `feat(always-on): add architecture diagram`
3. `34ca557` `feat(always-on): add ops sidebar and audit log`
4. `7beeacf` `feat(always-on): add memory, dream, and secrets panels`
5. `83c0e5f` `feat(always-on): add control-room simulator`
6. `69cd40f` `feat(lab): add Always On Agent lab page`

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
**Status:** ⬜ **blocked on external deployment.** The separate RouterAI repository exists upstream (`github.com/neelbuilds/RouterAI` / `NeelContractor/RouterAI`), but demo-mode changes/deploy need operator credentials (separate Vercel project, Neon/Vercel Postgres, OpenRouter free key, Cloudflare Turnstile). Implementation checklist, env vars, cap design, deploy steps, and gate checks are written in `docs/demos/routerai.md`. The portfolio card remains `Coming soon` and links to GitHub; Playwright covers the guest flow behind `ROUTERAI_DEMO_URL` and skips without it.
**Commits:**
1. `feat(demo): add guest session mode` (in RouterAI repo)
2. `feat(demo): seed models and conversations` (in RouterAI repo)
3. `feat(demo): add turnstile and rate limits` (in RouterAI repo)
4. `feat(demo): disable paid and destructive features` (in RouterAI repo)
5. `feat(demo): add spend circuit breaker` (in RouterAI repo)
6. `chore(deploy): add demo environment and health check` (in RouterAI repo)
7. `8432344` `docs(routerai): add guest demo plan and operations runbook` (portfolio)

---

## Stage 7 — Live NeuralCode sandbox (BrowserPod in-tab, invite-only, flagged)

**Status:** **invite-only live preview shipped 2026-12-19.** The live sandbox runs a real NeuralCode CLI and the toy repo inside a **BrowserPod WASM microVM in the visitor's browser tab** — no server compute, no BrowserPod account/API key, and **no payment or card of any kind**. E2B is not used: its signup can request a $5 card verification, which is a hard stop. BrowserPod's Python is a 3.12 preview without native extension modules, so the live preview runs a pinned NeuralCode snapshot at commit `e487fab3101047aae52dbb13b73320a2072643b5` with pinned pure-Python wheels (`openai==1.30.0`, `pydantic==1.10.24`, `httpx==0.27.2`, etc.) plus PyYAML's pure `lib/yaml` extracted from its sdist. `/lab/neuralcode` always shows the public Stage 3 replay below the invite-only live panel.
**Goal:** an interviewer opens `/lab/neuralcode`, unlocks the live panel with the invite code, starts a fresh BrowserPod, gets a real terminal running the NeuralCode CLI in the toy repo, enters a throwaway OpenRouter key in a hidden prompt, and works with the agent. Closing/reloading the tab destroys the ephemeral pod. Any failure shows a friendly error and the replay remains available.
**Risk:** **high** — invite-only preview; deployment, real-key happy path, and red-team checks below remain before wider sharing.
**Files:** `public/lab/neuralcode/files.json`, `public/lab/neuralcode/bootstrap.py`, `src/lib/lab/neuralcode/browserpod-live.ts`, `src/components/lab/neuralcode/live-sandbox.tsx`, `src/app/api/lab/neuralcode/access/route.ts`, `src/app/lab/neuralcode/page.tsx`, `next.config.mjs`, `src/data/lab.ts`, `.env.example`

### Live sandbox shape (implemented 2026-12-19)

- `/lab/neuralcode` always renders the public replay. The gated live panel requires `DEMOS_ENABLED=true` and the shared `LIVE_NEURALCODE_INVITE_CODE`; `POST /api/lab/neuralcode/access` checks them with a timing-safe compare and `Cache-Control: no-store`, and never logs the code. With the flag off or the invite env var missing, it returns 403 and the live panel stays locked. `.env.example` contains placeholders only.
- BrowserPod runtime is loaded dynamically from BrowserPod's CDN (`https://rt.browserpod.io/4.4.0/browserpod.js`), never bundled or self-hosted (Community Licence). A visible **"Powered by BrowserPod"** link to `https://browserpod.io` appears beside the live panel/terminal. SharedArrayBuffer needs cross-origin isolation, so COOP `same-origin` + COEP `require-corp` headers are scoped to `/lab/neuralcode` only; the rest of the portfolio stays non-isolated.
- BrowserPod boots via `BrowserPod.boot({ network })` with a custom `createFetchNetwork` guarded fetch. During setup the pod may only `GET` `https://files.pythonhosted.org/packages/*`; after setup (session phase) it may only `POST` `https://openrouter.ai/api/v1/chat/completions`. HTTPS only, default port, no URL userinfo; requests use `credentials: "omit"`, `referrerPolicy: "no-referrer"`, `redirect: "error"`; any other host/method throws before fetch. `x-stainless-*` headers from the OpenAI SDK are stripped so OpenRouter's CORS preflight accepts the request.
- The pinned snapshot (`files.json`, 21 files) is written to `/home/user/work`; `bootstrap.py` downloads 23 pinned artifacts (22 pure-Python wheels + `pyyaml-6.0.3.tar.gz`), verifies each SHA-256, unpacks wheels into user site-packages with path checks, copies PyYAML's pure `lib/yaml` tree, copies the pod's system CA bundle over `certifi/cacert.pem` (certifi's bundled CAs fail outbound HTTPS verification in BrowserPod while the system bundle succeeds), and writes launchers. No pip/uv/network install.
- The visitor terminal uses BrowserPod's `createDefaultTerminal`; a bash launcher prints setup info and prompts for the OpenRouter key with `read -rs` (hidden), exports fixed `BASE_URL=https://openrouter.ai/api/v1` and `MODEL=openrouter/free` (OpenRouter Free Models Router), then runs the real CLI (`from neuralcode.agent import main; main()`) in `/home/user/work/toy`. The key stays only in the pod's shell environment for that tab — not in localStorage/cookies, not sent to the portfolio server, not logged. Use a throwaway key with a low spending cap and revoke it afterwards.
- The sandbox is ephemeral by default (no `storageKey`); a fresh pod is created per visit and closing/reloading discards it. The UI shows setup steps, friendly errors with a link to `#neuralcode-replay`, and a mobile-safe terminal.
- Measured local production flow (Chrome, headless): unlock + CDN runtime load + boot + file writes + 23 pinned downloads + CLI start took ~30–35s. With a fake key, the prompt started NeuralCode, the request reached OpenRouter and returned HTTP 401 `User not found` (non-transient `openai.AuthenticationError`), the key never appeared in terminal/DOM text or portfolio requests, and the replay stayed visible. Guard unit checks pass for host/method/phase/port/userinfo cases. Headers are scoped (`/lab/neuralcode` has COOP/COEP; `/lab` does not). `DEMOS_ENABLED=false` and missing invite-code env both return 403. Mobile viewport (390px) has zero horizontal overflow.

### Free no-payment alternatives (researched 2026-12-18, updated 2026-12-19)

Before paying anything, evaluate no-card/browser-native options. Verify all pricing/limits at build time — these are young products and terms change.

| Option | What it is | Free/no-card terms | Fit for live NeuralCode |
|---|---|---|---|
| **WebTerm** (`webterm.app`) | Browser Linux **simulator** for learning commands | Free, no signup | ❌ Virtual FS only, no real Python/CLI/package install (same category as our replay/simulated terminal) |
| **BrowserPod** (`browserpod.io`) | WASM microVM in the visitor's tab; embeddable npm library + xterm.js; no server compute | Runtime free for any use, no account/key; attribution required; **Python in preview, no native extension modules yet**; Edge Free 1,000 connected hours/mo with account | ✅ **Chosen and shipped as invite-only preview** (2026-12-19): real NeuralCode CLI + toy repo on preview Python with pinned pure-Python wheels; fixed OpenRouter endpoint reached via guarded fetch/CORS; no account/card; CDN runtime + attribution |
| **LinuxOnTab** (`linuxontab.com`) | Real Linux kernel in the tab (v86/Alpine, or 2.0 WASM preview); embeddable iframe with `postboot`; close tab destroys VM | Free, no signup; networking through third-party WISP relay | 🟡 Not needed after BrowserPod PoC succeeded; remains fallback research only |
| **KilnVM** (`kilnvm.dev`) | Server microVM running a custom Dockerfile, embeddable terminal | Free forever: ~300 sessions/mo, 2 concurrent, 1 image, 2m idle / 5m max; **outbound internet blocked on Free**; Pro $49/mo for allowlists | ❌ Free tier can't call model APIs; Pro violates $0 rule |
| Other early-stage credit providers (Prized, WBX, Spawn, Leap0, Mawio) | Small microVM APIs with one-time welcome credits | Mostly no-card credits or preview, finite and unvetted | ❌/🟡 Not reliable for recurring free public use; no proven embed/security; require separate review |
| Codespaces / Cloud Shell / Play with Docker / Gitpod / Replit | Hosted dev environments or labs | Require login/account, persistent workspace, not per-visitor anonymous embed | ❌ Wrong threat model and UX |

**Decision:** BrowserPod PoC succeeded, so the live NeuralCode preview ships on BrowserPod (Community Licence) instead of E2B. E2B remains only if a no-card signup is ever confirmed — never enter card details for the $5 verification.

### Checklist

- [x] **No-payment sandbox decision:** use BrowserPod (free Community Licence, no account/card, no server compute); do not proceed with E2B if it requests the $5 card verification.
- [x] Pin NeuralCode snapshot + toy repo into `public/lab/neuralcode/files.json` (21 files, commit `e487fab3101047aae52dbb13b73320a2072643b5`).
- [x] Build pure-Python bootstrap: 23 pinned downloads with SHA-256 verification, direct wheel unpack with path checks, PyYAML `lib/yaml`, CA bundle alignment, `neuralcode`/`pytest` launchers.
- [x] Load BrowserPod runtime from CDN; add visible "Powered by BrowserPod" attribution linking to `https://browserpod.io`; scope COOP/COEP headers to `/lab/neuralcode`.
- [x] Add invite gate API with kill switch (`DEMOS_ENABLED`) + timing-safe invite-code compare, `.env.example`, friendly 403 messages; keep replay public.
- [x] Build live panel with unlock form, setup progress, hidden key prompt in terminal, error/fallback state, repo link, safety copy; update `/lab` metadata/safety copy.
- [x] Verify local production build end-to-end: header scope, gate cases, unlock, pod boot/setup, terminal prompt, fake key → OpenRouter 401, no key leak in DOM/terminal/portfolio requests, allowlisted network hosts only, replay visible, mobile no overflow.
- [ ] Deploy to Vercel with `DEMOS_ENABLED=true` and a long random `LIVE_NEURALCODE_INVITE_CODE`; verify COOP/COEP headers and BrowserPod boot on the production URL, then share the invite code directly with interviewers. *(Production-only; needs operator Vercel env.)*
- [ ] Run a successful model turn end-to-end with a real throwaway OpenRouter key on the toy repo; verify `openrouter/free` availability/rate limits and document a fallback message if the free router is saturated. *(Production-only; needs an actual throwaway key. Local fake-key attempt reached OpenRouter and returned 401 as expected.)*
- [x] Red-team/hardening before broader sharing: prompt injection trying to reveal the key, oversized output flood, blocked host/method attempts inside the pod, rapid restarts, invite-code brute-force (add rate limiting/Turnstile if needed), key absent from all portfolio requests/logs, kill switch during active session, replay fallback on CDN/browser incompatibility. *Adapted: local hardening covers rate limits (10/IP/10 min, 120/hr global, 3 unlocks/IP/hr), 16 KB body cap + 10 s read timeout, daily unlock cap with alerts, active-tab kill poll (~15 s reload), bounded setup output, guarded-fetch allowlist tests, hashed-IP logs, error scrubbing, and replay fallback. Real-key prompt-injection and production red-team rerun are in `docs/ops/runbook.md` quarterly checklist.*
- [x] Add CSP with nonces in Stage 8 compatible with `rt.browserpod.io`, OpenRouter fetch, and xterm/BrowserPod inline styles. (`b7c48fe` + route-scoped CSP work; verified locally in headless Chrome)
- [x] Document operational runbook: env vars, rotating invite code, disabling live panel, known BrowserPod Python 3.12 preview limitations. (`fdb2944` `docs/demos/neuralcode-runbook.md`)

**Gate:** local production preview gate passed — live NeuralCode works from `/lab/neuralcode` in BrowserPod, non-allowlisted network requests are blocked by the guard, the visitor key never reaches the portfolio/API/logs, and the replay fallback stays available. Remaining before wider launch: Vercel env deploy, real-key happy path, red-team/CSP hardening.

**Commits:**
1. `fd114bc` `feat(lab): add invite-only BrowserPod NeuralCode sandbox`
2. `b7c48fe` `feat(security): add per-request nonce CSP`
3. `13a695e` `feat(lab): add live kill-switch and body limits`
4. `f63a7bf` `feat(api): add read timeout, session limit, and daily cap`
5. `fdb2944` `docs(neuralcode): add live sandbox operational runbook`

---

## Stage 8 — Hardening & launch

**Goal:** make it boring, observable, and safe to share publicly.
**Risk:** medium.
**Files:** `next.config.mjs`, `src/proxy.ts`, `docs/demos/*`, `.github/workflows/*`

- [x] Add CSP with nonces: `default-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors` allowlist. (`src/proxy.ts`, `src/lib/security/csp.ts`, tests)
- [x] Add HSTS, COOP, CORP, `Permissions-Policy`, and `Cache-Control: no-store` on demo APIs.
- [x] Add Zod validation + 16 KB body cap + 30s timeout on every demo route. *Adapted: the only demo route is `/api/lab/neuralcode/access`; it uses strict Zod validation, a 16 KB streaming body cap (413), and a 10 s body read timeout (408) rather than 30 s, so slow-loris requests fail fast.*
- [x] Add rate limits: 3 sessions/IP/hour, 1 concurrent, 20 messages/session. *Adapted: server enforces 10 attempts/IP/10 min, 120 attempts/hour global, and 3 successful unlocks/IP/hour. "1 concurrent" and "20 messages/session" are inherent to one BrowserPod per tab and cannot be server-enforced for client-side pods (documented in `docs/demos/neuralcode-runbook.md`).*
- [x] Add global caps: daily $ and daily sessions; alert at 50/80/100%. *Adapted: $ is always $0 (no server model key); `LAB_DAILY_UNLOCK_CAP` (default 200) caps daily successful unlocks with 50/80/100% structured alerts. RouterAI spend cap is designed in `docs/demos/routerai.md`.*
- [x] Add structured logs with hashed IPs and 24-hour retention. *Adapted: structured JSON `lab.neuralcode.access` and `lab.neuralcode.cap_alert` lines with SHA-256 salted IP hashes, outcomes, status, duration; no prompts/codes/keys. Retention uses Vercel's log retention (no logs stored in app/DB); set retention/review window to 24 h if the plan allows.*
- [x] Add Sentry (or equivalent) with PII scrubbing. *Adapted for $0: `src/lib/observability/report-error.ts` + `ErrorBoundary` emit scrubbed local structured errors (API keys, bearer tokens, emails, IPs redacted, messages/stacks truncated) with tests. Sentry can consume the same sanitized payload in `beforeSend` if added later.*
- [x] Add Playwright e2e for the 3 portfolio demos + RouterAI guest flow. (`tests/e2e/lab.e2e.ts`, `playwright.config.ts`; 3 portfolio demos pass locally, RouterAI guest test skips unless `ROUTERAI_DEMO_URL` is set)
- [x] Add a load test (k6) for the lab API and one sandbox session. (`tests/load/access-route.js`, `tests/load/neuralcode-session.js`, `docs/demos/load-testing.md`)
- [x] Run an OWASP-style review: authz, SSRF, XSS, CSRF, injection, headers, secrets, dependencies. (`dab7f92` `docs/security/owasp-review.md`)
- [x] Add `SECURITY.md`, acceptable-use notice, and a report-abuse link. (`704c1d5`, `15c4bf2`, `de5ddec`)
- [x] Add a "Demos" section to the README and a 60-second Loom/GIF. (`3cb062e`, `docs/demos/lab-tour.gif`; generated locally via `scripts/record-demo-gif.mjs`)
- [x] Turn on `DEMOS_ENABLED=true` for the public demos only; keep the real sandbox invite-only. *Local: `.env.example` defaults to `false`; public replays/simulations need no flag; live panel requires `DEMOS_ENABLED=true` + invite code. Production env toggle is listed in the NeuralCode runbook.*
- [ ] Verify on mobile Safari, Chrome, Firefox; verify reduced motion and keyboard-only. *Local: Chrome/headless Chromium, 390 px no-overflow, reduced-motion, and keyboard-only Playwright checks pass. Firefox and real Safari/iOS device verification remain (Safari.app exists but was not automated).*

**Gate:** 🟡 security checklist signed off locally; Playwright passes for the three portfolio demos; kill switch, headers, CSP, limits, and replay fallback verified on local production build. Production-only items (Vercel deploy, real throwaway key, Firefox/Safari/mobile devices, RouterAI deploy) remain as listed above.
**Commits:**
1. `b7c48fe` `feat(security): add per-request nonce CSP` + `0c0996e` `feat(security): add hardening headers and no-store API`
2. `3e3bdaa` `feat(api): harden access route validation and size caps` + `f63a7bf` `feat(api): add timeout, session limit, and daily cap`
3. `64d2bd2` `feat(api): add sliding-window rate limiter` + `f63a7bf` daily cap
4. `0fafe30` `feat(obs): add PII-scrubbing client error reporter` + `3e3bdaa` structured hashed-IP logs
5. `d375356` `test(e2e): add Playwright flows for the three portfolio demos`
6. `e32b9e1` `test(load): add k6 scripts for access API and one sandbox session`
7. `15c4bf2` `docs(security): add threat model and acceptable use` + `704c1d5` `docs: add security policy`
8. `523374e` `fix(lab): serve RLM sandbox from its own CSP route` + `de5ddec` `feat(lab): link acceptable-use notice and abuse reporting`

---

## Stage 9 — Post-launch operations

- [x] Weekly spend review; adjust caps. *(Process + change log in `docs/ops/runbook.md`; weekly execution is ongoing.)*
- [x] Monthly dependency and image updates (Dependabot + digest bumps). *(`.github/dependabot.yml` weekly npm / monthly Actions; monthly review steps in `docs/ops/runbook.md`.)*
- [x] Quarterly red-team rerun (prompt injection, escape, SSRF). *(Checklist in `docs/ops/runbook.md`; local red-team/hardening done, rerun after production deploy and quarterly.)*
- [x] Incident runbook: disable demos, rotate keys, notify, post-mortem. (`docs/ops/incident-runbook.md`)
- [x] Collect interviewer feedback ("did this help you evaluate the project?"). *(Two-question feedback template + log in `docs/ops/runbook.md`.)*
- [x] Retire demos that cost more than they signal. *(Retirement/pause procedure in `docs/ops/runbook.md`.)*

**Commits:** `674217c` `docs(ops): add weekly spend, feedback, and retirement runbook`; `e9c0ca0` `docs(ops): add incident response runbook and kill-switch playbooks`; `ecf071c` `chore(ci): add weekly Dependabot updates for npm and actions`.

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
| Sandbox (Stage 7) | BrowserPod Community Licence: WASM microVM in the visitor's tab; runtime from CDN, attribution shown; no account/card/server compute | $0 |
| Visitor model tokens (Stage 7) | Visitor's own capped throwaway OpenRouter key entered inside the sandbox terminal; fixed `openrouter/free` model | $0 to Neel; visitor pays their provider |
| Domain / DNS | `*.vercel.app` | $0 |
| **Total** | | **$0/mo** |

**Rules:**

- **No payment of any kind — no card, no one-time verification charge, no auto-recharge.** Never enter card details for a "free" demo service. E2B's possible $5 verification is a hard stop; Stage 7 therefore uses BrowserPod's free Community Licence (keep the visible "Powered by BrowserPod" link, load the runtime from BrowserPod's CDN, and do not self-host/vendor the runtime — that requires an Enterprise Licence).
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
| 2026-12-19 | Live sandbox provider | **BrowserPod** WASM microVM in the visitor's tab (CDN runtime, visible attribution, free Community Licence, no account/card, $0 server compute); E2B not used because signup can ask for a $5 card verification; LinuxOnTab not needed |
| 2026-12-19 | Live sandbox runtime | Pinned NeuralCode snapshot (`e487fab…`) + toy repo in the browser; Python 3.12 preview with pinned pure-Python wheels and PyYAML pure `lib/yaml`; no pip/uv/native extensions |
| 2026-12-19 | Live sandbox network & key | Custom BrowserPod fetch allowlist: setup GET `files.pythonhosted.org/packages/*`, then session POST `openrouter.ai/api/v1/chat/completions`; fixed `openrouter/free`; hidden `read -rs` key prompt; strip `x-stainless-*` headers for CORS; pod system CA bundle copied over certifi; key never reaches portfolio/API/logs |
| 2026-12-19 | Live sandbox gate | Public replay always visible; live panel requires `DEMOS_ENABLED=true` + invite code verified by timing-safe compare in `/api/lab/neuralcode/access`; COOP/COEP scoped to `/lab/neuralcode` only |

---

## Progress

| Stage | Status | Gate |
|---|---|---|
| 0 — Decisions | ✅ locked | $0 budget, `/lab` on portfolio, live demos invite-only, BrowserPod live sandbox recorded 2026-12-19 |
| 1 — Lab shell | ✅ done | `/lab`, card CTAs, placeholder pages, local-run blocks |
| 2 — UI kit | ✅ done | `/lab/kit` renders all primitives; Lighthouse a11y 100 |
| 3 — NeuralCode replay/sim | ✅ replay shipped | `/lab/neuralcode` replay always available as fallback; simulated terminal optional |
| 4 — RLM playground | ✅ done | `/lab/my-fast-rlm`: captured replay + deterministic mock model + sample picker + browser Pyodide sandbox |
| 5 — Always On simulator | ✅ done | `/lab/always-on-agent`: state machine, 3 scenarios, control room, approvals, memory/dream/secrets, architecture diagram, keyboard-only tested |
| 6 — RouterAI guest demo | ⬜ external blocker | Plan/runbook in `docs/demos/routerai.md`; needs separate RouterAI repo changes + Vercel/Neon/OpenRouter/Turnstile deploy |
| 7 — Live NeuralCode sandbox | 🟡 invite-only preview shipped | Local prod checks, CSP, kill switch, rate limits, timeout, daily cap, runbook all done; remaining production-only: Vercel env deploy, real-key happy path |
| 8 — Hardening & launch | 🟡 local complete | Security checklist, headers/CSP, validation/limits, structured logs, scrubbed error reporter, Playwright, k6 scripts, OWASP review, SECURITY.md, README+GIF done; remaining: Firefox/Safari/real-device check and production enable |
| 9 — Ops | ✅ processes documented | Weekly spend/feedback review, monthly Dependabot, quarterly red-team checklist, incident runbook, retirement criteria |
