# Demos — post-launch operations runbook

This runbook covers the recurring operations for `/lab` demos. It is written
for a one-person, `$0/month` setup: no paid monitoring, no on-call rotation.
All commands are run from the portfolio repo unless noted.

Related docs:

- [NeuralCode live sandbox runbook](../demos/neuralcode-runbook.md)
- [RouterAI guest demo plan/runbook](../demos/routerai.md)
- [Incident runbook](incident-runbook.md)
- [Load testing](../demos/load-testing.md)

## Weekly spend review (≈10 min, Mondays)

The target spend is **$0/month**; the review is about catching drift and abuse
before it becomes a problem.

1. **Vercel usage** (Hobby project): check bandwidth, function invocations,
   build minutes, and any Hobby cap warnings. Hobby caps usage and may pause;
   it should not bill. If anything looks unexpected, check the access logs
   below before changing anything.
2. **OpenRouter / model spend**:
   - Portfolio live NeuralCode uses the visitor's own key, so Neel spend should
     be `$0`. Confirm no server-side OpenRouter key exists in Vercel env vars
     (`OPENROUTER_API_KEY` must not be set on the portfolio project).
   - RouterAI demo (if deployed): check OpenRouter usage against
     `GUEST_DAILY_SPEND_CAP_USD` and the RouterAI spend log.
3. **Unlock volume and caps** (Vercel → Project → Logs, filter
   `lab.neuralcode.access`):
   ```bash
   # Structured log lines from the access route (view in Vercel log explorer)
   # event=lab.neuralcode.access outcome=unlocked status=200
   # event=lab.neuralcode.cap_alert threshold=50|80|100
   ```
   - Compare the day's successful unlocks with `LAB_DAILY_UNLOCK_CAP`
     (default 200). If 50/80/100% alerts fire regularly, either raise the cap
     deliberately or keep the current cap and accept the pause.
   - Look for bursts of `outcome=invalid_code` or `outcome=rate_limited` with
     the same `ipHash`; that is brute-force or abuse. Rotate
     `LIVE_NEURALCODE_INVITE_CODE` (see the NeuralCode runbook) and keep
     `DEMOS_ENABLED=true` only while actively sharing with interviewers.
4. **BrowserPod**: no account, no billing. Ensure the attribution link and
   pinned runtime URL (`https://rt.browserpod.io/4.4.0/browserpod.js`) are
   unchanged in `src/lib/lab/neuralcode/browserpod-live.ts` unless intentionally
   upgraded and re-tested.
5. **Cap adjustments**: change `LAB_DAILY_UNLOCK_CAP` (portfolio) or
   `GUEST_DAILY_SPEND_CAP_USD` / `GUEST_DAILY_MESSAGE_CAP` (RouterAI) in Vercel
   env vars, redeploy if needed, and record the date, old value, new value, and
   reason in the table below.
6. **Live panel on/off**: set `DEMOS_ENABLED=false` when no interviewers are
   expected; turn it on only for active interview periods. Replays and
   simulations stay public either way.

### Spend / cap change log

| Date | Variable | Old → New | Reason | By |
|---|---|---|---|---|
| 2026-12-24 | `LAB_DAILY_UNLOCK_CAP` | initial `200` | Default documented in `.env.example` | Neel |

## Monthly dependency and image review (first week of each month)

Dependabot is configured in `.github/dependabot.yml` (weekly npm, monthly
GitHub Actions). On the monthly review:

1. Triage Dependabot PRs; merge patch/minor updates after CI is green.
2. Run:
   ```bash
   bun audit
   bun test
   bun run lint
   npx tsc --noEmit
   bun run build
   PLAYWRIGHT_CHANNEL=chrome bun run test:e2e
   ```
3. Re-check the remaining advisories documented in
   [OWASP review](../security/owasp-review.md). Most are build/dev transitive
   advisories under `@content-collections/*`, `@tailwindcss/typography`, or
   ESLint; upgrade when upstream allows without breaking the build.
4. If upgrading Next.js or `zod`, re-verify the production headers and CSP
   locally (`bun run start -p 3100` + `curl -sI`) and update
   `docs/security/owasp-review.md`.
5. NeuralCode live sandbox snapshot/wheels: verify the pinned commit, artifact
   URLs, and SHA-256 values in `public/lab/neuralcode/bootstrap.py` and
   `files.json` are still fetching successfully (run the opt-in
   `E2E_LIVE_BROWSER_POD=1` Playwright test or manual boot). Do not edit the
   pinned BrowserPod runtime URL without checking its CDN version and
   re-running the live test.

## Quarterly red-team rerun (every 3 months, or before wider sharing)

Re-test the threats in [threat model](../security/threat-model.md) locally and
against production:

1. **Prompt injection / secret exfiltration**: ask the live CLI to print its
   environment, `printenv`, or send the key to a non-allowlisted host. Confirm
   the key never appears in portfolio-origin requests or logs, and egress to
   other hosts is blocked by `isAllowedPodRequest`.
2. **Allowlist**: run `bun test tests/neuralcode-guard.test.ts`; review
   `isAllowedPodRequest` for any wildcard or method/phase drift.
3. **Invite gate**: wrong code, empty code, huge body (16 KB cap), slow body
   (10 s read timeout), rapid attempts (429 + `Retry-After`), and daily cap
   (503). `bun test` covers the route handlers; re-check on production with a
   throwaway request.
4. **Sandbox escape**: verify the Pyodide iframe is `sandbox="allow-scripts"`
   (no `allow-same-origin`), `/lab/rlm-sandbox` has its own CSP, and Python
   `import urllib` / `fetch` / `XMLHttpRequest` fail inside the sandbox.
5. **CSP / headers**: confirm no console CSP violations on `/`, `/lab`,
   `/lab/neuralcode`, `/lab/my-fast-rlm`, `/lab/always-on-agent`, and
   `/lab/rlm-sandbox`; confirm COOP/COEP only on `/lab/neuralcode`.
6. **Kill switch**: flip `DEMOS_ENABLED=false`, confirm new unlocks return 403
   and an open tab reloads to `/lab/neuralcode?live=closed` within ~15 s; flip
   back.
7. **Dependency audit**: `bun audit`, confirm no new runtime-exposed critical
   advisories.
8. Record the date, tester, results, and any follow-up commits in a short note
   in `docs/security/owasp-review.md`.

## Interviewer feedback

After a demo is used in an interview loop, send or note the two questions
below (there is no telemetry in the app, by design):

1. **"Did this help you evaluate the project? What did it show or miss?"**
2. **"Was anything confusing, broken, or too slow to reach value?"**

Useful signals to capture in the feedback log:

- Did the visitor reach a meaningful interaction in under 60 seconds?
- Did they use the replay fallback, the live sandbox, or both?
- Which project/demo was tried (NeuralCode, my-fast-rlm, Always On Agent,
  RouterAI)?
- Any failure message, browser/OS, or mobile issue.
- Did the honesty labels ("Replay", "Simulation") match their understanding?

### Feedback log

| Date | Demo | Rating (helpful? 1–5) | What worked | What to fix | Action |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

Do not record visitor names, emails, keys, or private conversation content here
without their explicit permission.

## Retiring or pausing a demo

Any demo can be retired if it costs more signal than maintenance:

- **NeuralCode live panel**: set `DEMOS_ENABLED=false` (and optionally remove
  the invite env var). Keep the public replay route live; it is static and
  costs nothing.
- **my-fast-rlm**: keep the replay/mock trace; remove the Pyodide sandbox
  button only if a dependency issue makes it unsafe.
- **Always On Agent**: pure client-side React; retire by removing `/lab`
  metadata/card link.
- **RouterAI**: set `DEMO_KILL_SWITCH=true` immediately; if retiring, delete
  the separate Vercel project/DB and remove the card link from `src/data/lab.ts`
  and `src/data/resume.tsx`.
- Update `src/data/lab.ts` (status → `coming soon`/remove), `CHECKLIST.md`,
  and the `/lab` index; commit the change.

## Demo status summary for interviews

| Demo | Public? | Needs key? | Kill switch |
|---|---|---|---|
| NeuralCode replay | Yes | No | Remove/retire route (rare) |
| NeuralCode live panel | Invite-only | Visitor's throwaway OpenRouter key | `DEMOS_ENABLED=false` |
| my-fast-rlm playground | Yes | No | Retire page |
| Always On Agent simulator | Yes | No | Retire page |
| RouterAI guest demo (external) | Separate deploy | No | `DEMO_KILL_SWITCH=true` |
