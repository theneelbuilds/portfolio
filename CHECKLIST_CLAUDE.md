# Interactive Project Demos: Build Checklist

> **Goal:** an interviewer can try each project from the portfolio quickly, with no clone or install. The live NeuralCode demo uses **their own API key**.

- **Status:** building; Stage 3 replay shipped, live sandbox deferred
- **Owner:** Neel
- **Last updated:** 2026-12-18
- **Repo:** `theneelbuilds/portfolio` (Next.js 16, App Router)

## How to use this file

1. Work top to bottom. Don't start a stage until the previous gate is green. **Exception:** do Stage 3 replay, then Stage 7, before Stages 4–6.
2. One checkbox = one small commit. Split anything over ~150 lines.
3. `bun run lint` and `bun run build` must pass before pushing.
4. Feature flags default to **off**.
5. Never commit a secret. Only `.env.example` with placeholders.
6. Update this file in the commit that completes a checkbox.

## Projects

| # | Project | What it is | Demo | Priority |
|---|---|---|---|---|
| 1 | NeuralCode | Terminal coding agent harness (Python) | Replay, then live E2B terminal | **P0** |
| 2 | my-fast-rlm | RLM harness (Deno + Pyodide) | Trace replay, optional browser Python | P1 |
| 3 | Always On Agent | Always-on agent control plane | In-browser simulation | P1 |
| 4 | RouterAI | Full-stack AI chat app | Separate guest deployment | P2 |

## Locked decisions (2026-12-17)

| Decision | Choice |
|---|---|
| Budget | $0/month, no card on any service |
| Portfolio | Existing Vercel Hobby project, `neelcontractor.vercel.app` |
| Demo URL | `/lab` on the same project. The live terminal is an iframe from E2B's own origin, so no second Vercel project |
| Sandbox | One E2B microVM per visitor, destroyed after use |
| Model key | **Visitor brings their own.** Neel provides none |
| Key entry | Typed into a hidden prompt **inside the terminal**. The website and its API never receive it |
| Access | Public, with Turnstile, rate limit and concurrency cap. Invite code available as a switch |
| Small local model | Optional experiment (Stage 7b), for visitors without a key |
| RouterAI | Separate deployment, `neelcontractor-routerai.vercel.app` |

## Architecture

```
Visitor browser
├── /lab (static pages: replays, simulations)
└── /lab/neuralcode/live
      ├── POST /api/lab/session ──► Vercel function (holds E2B key)
      │                               creates sandbox, returns terminal URL
      └── iframe ──► E2B sandbox: ttyd → start.sh → NeuralCode
                        outbound: allowlisted model APIs only
```

### Trust boundaries

| Boundary | Rule |
|---|---|
| Sandbox | The microVM is the **only** security boundary. NeuralCode's permission rules are a UX feature |
| Sandbox contents | Nothing of Neel's: no keys, tokens or private code |
| Visitor's key | Lives only in their sandbox. The agent process can read it, so advise a limited, throwaway key |
| Network | Deny all, then allow named model API domains |
| Vercel API | Holds `E2B_API_KEY`. Never sent to the browser or sandbox |
| Lifetime | Heartbeat timeout plus a hard 10-minute cap |

## Safety rules

1. No visitor code runs on Vercel or the portfolio origin.
2. Default-deny outbound network from every sandbox. Allowlist model API domains only.
3. None of Neel's secrets in the browser or sandbox.
4. No user-supplied base URLs, repo URLs, package names or image names.
5. Hard caps: per IP, concurrent sandboxes, session length, daily sessions.
6. Ephemeral: no persistence, uploads or shared state between sessions.
7. Never use `allow-same-origin` with `allow-scripts` on an iframe serving **same-origin** content. The cross-origin E2B terminal may use both.
8. Kill switch: `DEMOS_ENABLED=false` blocks new sessions. A script kills running ones.
9. Validate and cap every request.
10. Model output is untrusted: no `dangerouslySetInnerHTML`.
11. Never log keys or prompts. Hash IPs; keep logs 24 hours at most.
12. Test sandbox image changes before deploying them.

No public demo can be guaranteed unhackable. The goal is that a break-in reaches only a throwaway machine.

## Threat model

| Threat | Mitigation |
|---|---|
| Sandbox escape | Rely on E2B's microVM isolation; keep nothing valuable inside |
| Visitor key leak | Hidden entry, no logging, egress allowlist, destroy on exit, visible warning |
| Prompt injection reading the key | Strip key from tool subprocesses; egress allowlist; throwaway-key advice |
| Abuse of free credit (mining, spam) | Turnstile, IP limit, concurrency cap, short lifetime, egress allowlist |
| Someone else opens the terminal | Random per-session URL path, one client only |
| Sandbox left running | Heartbeat expiry, hard cap, close beacon |
| XSS in replays | Render as text; CSP |
| Portfolio paused by Hobby limits | Terminal traffic bypasses Vercel; rate limit session routes |

## Stage 0: Decisions and guardrails

- [x] Read project READMEs and classify each repo.
- [x] Set budget: $0, no card.
- [x] Decide key model: visitor's own key.
- [ ] Write a one-page threat model and acceptable-use notice.
- [ ] Add `.env.example` (`DEMOS_ENABLED`, `E2B_API_KEY`, `SESSION_SECRET`, Turnstile and Upstash variables).
- [ ] Add `DEMOS_ENABLED=false` and document the kill switch.

**Gate:** decisions written down.

## Stage 1: Lab shell

**Verify:** this was marked done, but the `/lab` code and listed commits were not found on GitHub. Push them, then re-tick.

- [ ] `src/data/lab.ts`: one entry per project.
- [ ] `/lab` index page with a card per project.
- [ ] "Try it" button on `ProjectCard`.
- [ ] Status badge: Live, Simulation, Replay, Coming soon.
- [ ] `/lab/[slug]` placeholder, `noindex` until launch.
- [ ] "Run it locally" block.

**Gate:** pushed to GitHub, deployed, no broken links, lint and build pass.

## Stage 2: Shared UI kit

Build only what the next stage needs.

- [ ] `DemoFrame`: badge, reset, GitHub link, expiry timer.
- [ ] `SessionBanner`: ephemeral demo and key warning.
- [ ] `Terminal` (xterm.js) for replays, with mobile fallback.
- [ ] `Chat` and `TraceViewer`.
- [ ] `ApprovalPrompt`, keyboard accessible.
- [ ] Error states: timeout, capacity full, demo disabled.
- [ ] Accessibility, reduced motion, dark/light parity.

**Gate:** accessibility score ≥ 95.

## Stage 3: NeuralCode replay

The fallback whenever the live demo is unavailable.

- [x] Capture one real session; redact paths and keys. *(Real NeuralCode harness against a toy repo; a local scripted model endpoint kept the fixture deterministic and free. Repo-relative paths, no keys.)*
- [x] Parse it into typed steps.
- [x] Player: play, pause, step, speed, diff view.
- [x] "Replay, not live" label and repo link.
- [ ] Optional, after Stage 7: scripted simulated terminal.

**Gate:** ✅ understandable in under 3 minutes (17 steps; ~38s auto-play at 1×).

## Stage 4: my-fast-rlm trace playground

- [ ] Capture a real run with subagents.
- [ ] Timeline, REPL cell viewer, budget meters.
- [ ] Sample contexts.
- [ ] Optional: Pyodide in a Web Worker inside a sandboxed iframe with a CSP that blocks connections (`connect-src` limited to what Pyodide needs to load). Blocking imports is not a security boundary.
- [ ] Check `X-Frame-Options: DENY` in `next.config.mjs` doesn't block the iframe (or use `srcdoc`).

**Gate:** smooth on an old laptop; Pyodide loads lazily.

## Stage 5: Always On Agent simulator

- [ ] State machine: inbox → worker → runner → outbox, scheduler, approvals.
- [ ] Telegram-like chat pane and ops sidebar.
- [ ] Scenarios: morning brief, reminder, deploy approval.
- [ ] Fake clock, memory viewer, redacted secrets page.
- [ ] Architecture diagram, reset, "what is simulated" panel.

**Gate:** keyboard-only completion of every scenario.

## Stage 6: RouterAI guest demo

Separate deployment with its own database.

- [ ] `DEMO_MODE=true`: anonymous guest, no OAuth, no Stripe, uploads or sharing.
- [ ] Decide: visitor's key (held in memory, never stored or logged) or free models on Neel's account. The first matches the $0 and BYOK approach.
- [ ] Turnstile, per-IP cap, kill switch.
- [ ] Ephemeral chats and a visible banner.

**Gate:** 20 consecutive guest chats work; no secret in the client bundle.

## Stage 7: Live NeuralCode sandbox

### 7a. NeuralCode changes

- [ ] Remove `API_KEY` from the environment passed to bash subprocesses. (This reduces exposure; a same-user process may still read it from the parent.)
- [ ] Stop auto-allowing `env`, `echo`, `cat`, `find` and `pytest` in demo mode, or label clearly that the VM is the boundary.
- [ ] Show when the shell sandbox is `none`.

### 7b. Template

- [ ] E2B template: Python 3.14, `uv`, NeuralCode, `ttyd`, toy repo with a failing test, non-root user.
- [ ] `start.sh`: choose provider from a fixed list, read model name, read key with `read -rs`, export, launch NeuralCode.
- [ ] Confirm the user has no `sudo`.

### 7c. Session API

- [ ] `POST /api/lab/session`: check flag, Turnstile, rate limit (Upstash), running sandbox count.
- [ ] Create sandbox with a 2-minute timeout and network `denyOut` all, `allowOut` model domains.
- [ ] Start `ttyd -W -m 1 -o -b /<random> ... start.sh` in the background.
- [ ] Return the terminal URL and an HMAC-signed session token.
- [ ] `POST /api/lab/session/heartbeat`: extend timeout, never past 10 minutes from start.
- [ ] `POST /api/lab/session/end`: kill the sandbox.

### 7d. Page

- [ ] Iframe the terminal; show timer and "End session" button.
- [ ] Heartbeat every 45 seconds.
- [ ] On `pagehide`, call `end` with `navigator.sendBeacon`. This can fail, so the timeout is the real guarantee.
- [ ] Warning: "Use a temporary key with a spending limit. Revoke it afterwards."
- [ ] Fall back to the replay on any failure.

### 7e. Red team

- [ ] Try: reach a non-allowlisted host, gain root, find Neel's secrets, open a second client, outlive the cap, fork bomb, flood output.

**Gate:** all tests pass; closing the tab removes the sandbox within 2 minutes.

## Stage 7b (optional): Small local model

- [ ] Benchmark a small (about 1–3B) tool-capable model on the sandbox CPU.
- [ ] Ship only if it can finish the toy task in reasonable time. Expect slow replies and unreliable tool calls.
- [ ] Bake weights into the template; no downloads at runtime.
- [ ] Label it "small demo model, lower quality".

**Gate:** 4 out of 5 toy-task runs succeed. Otherwise drop it.

## Stage 8: Hardening and launch

- [ ] Static CSP (nonces would force dynamic rendering); `frame-src` allows E2B.
- [ ] HSTS and `Permissions-Policy`.
- [ ] Validation, body caps and timeouts on demo APIs.
- [ ] Limits: 3 sessions per IP per hour, 1 concurrent per IP, global cap.
- [ ] Update dependencies; run `bun audit`.
- [ ] End-to-end tests for each demo.
- [ ] `SECURITY.md` and report-abuse link.
- [ ] Test on mobile Safari, Chrome, Firefox.
- [ ] Set `DEMOS_ENABLED=true`.

**Gate:** kill switch tested in production.

## Stage 9: Operations

- [ ] Weekly: check E2B credit and Vercel usage.
- [ ] Monthly: update dependencies and template.
- [ ] Runbook: disable demos, kill sandboxes, rotate keys.
- [ ] Retire demos that aren't used.

## Budget

| Item | Service | Cost to Neel |
|---|---|---|
| Portfolio and `/lab` | Vercel Hobby (non-commercial use; can pause on limits) | $0 |
| Sandboxes | E2B Hobby, one-time $100 credit, not monthly | $0 until used up |
| Rate limits, bot check | Upstash and Turnstile free tiers | $0 |
| Model usage | Visitor's own key | $0 |

When the E2B credit ends, show the replay.

## What not to build

- A shell on the portfolio origin.
- A "run any repo" feature.
- A key field on the website that passes keys through Neel's server.
- Persistent history for anonymous visitors.

## Progress

| Stage | Status |
|---|---|
| 0: Decisions | partly done |
| 1: Lab shell | verify and push |
| 2: Shared UI kit | done (see CHECKLIST.md) |
| 3: NeuralCode replay | done |
| 4–6, 7, 7b, 8, 9 | not started |
