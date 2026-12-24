# Incident runbook — portfolio `/lab` demos

Use this when a demo is being abused, leaking data, or failing in a way that
threatens the portfolio or a visitor. Keep calm, prefer the fastest safe
mitigation, and record what happened after.

## Contacts / accounts

| System | Where to act |
|---|---|
| Portfolio deployment | Vercel project → Settings → Environment Variables / Deployments |
| Live sandbox | env vars `DEMOS_ENABLED`, `LIVE_NEURALCODE_INVITE_CODE` |
| Source code | `github.com/NeelContractor/portfolio` |
| Vulnerabilities | GitHub Security Advisories: `github.com/NeelContractor/portfolio/security/advisories/new` |
| RouterAI demo (separate project) | Its own Vercel project env vars (`DEMO_KILL_SWITCH`) |

There are no long-lived secrets in the portfolio repo or deployment apart from
the invite code and log salt. Visitor OpenRouter keys never reach the server.

## Decide severity first

| Severity | Examples | First action |
|---|---|---|
| **SEV1** | Secret leaked, visitor key exposed by portfolio, unauthorized code execution on the portfolio server, site defacement | Disable live panel + take site offline if needed; rotate affected credentials; preserve logs |
| **SEV2** | Invite code leaked publicly, sustained abuse/brute force, live sandbox failing for everyone, kill switch not working | Close the live panel (`DEMOS_ENABLED=false`), rotate invite code, investigate |
| **SEV3** | Single demo broken, CDN/OpenRouter outage, high error rate but no exposure | Post/maintenance notice, point visitors to local run commands, fix forward |
| **SEV4** | Cosmetic UI bug, slow page | Normal issue/commit |

## Playbook A — Live NeuralCode sandbox abuse (SEV2)

Symptoms: bursts of `outcome=invalid_code` / `outcome=rate_limited` in Vercel
logs, daily cap alerts, reports of spam, or the invite code posted publicly.

1. **Close the live panel immediately**:
   - Vercel → Settings → Environment Variables → set `DEMOS_ENABLED=false`.
   - Redeploy/restart if Vercel does not apply env changes live.
   - Verify: `POST /api/lab/neuralcode/access` returns 403 for the old code,
     and `GET` returns `live:false`. Open tabs reload to
     `/lab/neuralcode?live=closed` within ~15 s and discard their pod.
   - The `/lab` index and local-run instructions stay up; no need to take down
     the whole site.
2. **Rotate the invite code**: generate a new
   `openssl rand -base64 32`; update `LIVE_NEURALCODE_INVITE_CODE`; share only
   directly with intended interviewers.
3. **Check logs**: filter `lab.neuralcode.access` by outcome and `ipHash`
   (hashed only). Note counts and timestamps; there is no PII or key material
   in the logs.
4. **Preserve evidence**: export relevant Vercel log lines to a private note
   before retention expires.
5. **Re-open** only when the abuse vector is understood and closed (e.g.
   stronger rate limiting, shorter interview window, Turnstile if ever added).

## Playbook B — Suspected key or secret exposure (SEV1)

1. **Disable the live panel** (`DEMOS_ENABLED=false`) and, if needed, roll
   back the deployment to the last known-good commit in Vercel.
2. **Identify what leaked**:
   - Visitor OpenRouter key: by design it never reaches the portfolio server;
     if a report says a page is sending keys to the portfolio, capture the
     request URL and immediately roll back. Tell the visitor to revoke the
     throwaway key at `openrouter.ai/keys`.
   - `LIVE_NEURALCODE_INVITE_CODE` / `LAB_LOG_SALT`: rotate both in Vercel.
   - GitHub/Vercel account credentials: revoke sessions, rotate tokens, check
     audit logs.
3. **Invalidate remaining risk**: remove the affected env var or set the kill
   switch; purge any cache/CDN if a leaked artifact was served.
4. **Notify**: if a visitor's key or data may have been affected, contact them
   directly with what happened, what you did, and what they should do. Do not
   include other people's data. For vulnerabilities in the repo, use GitHub
   Security Advisories.
5. **Post-mortem** within 48 hours (template below).

## Playbook C — Sandbox/provider outage (SEV3)

1. Confirm scope: portfolio pages vs production headers vs BrowserPod CDN
   (`rt.browserpod.io`) vs PyPI (`files.pythonhosted.org`) vs OpenRouter
   (`openrouter.ai`).
2. Check `curl -sI https://<deployment>/lab/neuralcode` for headers; check
   `GET /api/lab/neuralcode/access` for gate state.
3. If the live sandbox cannot boot, the page shows local-run commands and a
   direct-reload option. Optionally set `DEMOS_ENABLED=false` while
   investigating.
4. If the portfolio site itself is down, check Vercel deployment/status and
   roll back to the last known-good deployment if a recent deploy caused it.
5. Fix forward, re-run smoke checks (headers, unlock, closed notice), and note
   the incident.

## Playbook D — Daily cap hit / cost spike (SEV2/3)

1. Portfolio live sandbox has **$0 server model cost** — a cap hit only means
   unlock volume reached `LAB_DAILY_UNLOCK_CAP`. Confirm whether that is
   legitimate interview traffic or abuse (Playbook A).
2. RouterAI demo (separate deploy): if spend is unexpected, set
   `DEMO_KILL_SWITCH=true` on the RouterAI Vercel project immediately and
   redeploy; confirm new chat messages are blocked. Rotate the RouterAI
   `OPENROUTER_API_KEY` and check its spend log. Do not touch the portfolio
   deployment.
3. Adjust caps only after the cause is known; log the change in
   `docs/ops/runbook.md`.

## Playbook E — Compromised dependency / supply chain (SEV1/2)

1. If an advisory affects a package in the runtime path, pin/patch or roll back
   the deployment; set `DEMOS_ENABLED=false` meanwhile.
2. For a BrowserPod CDN compromise, disable the live panel and remove the CDN
   URL from the live route if the runtime is untrusted; keep `/lab` and local
   run instructions available.
3. Run `bun audit`, rebuild, redeploy after patching; verify lockfile and no
   unexpected postinstall scripts.

## Kill-switch quick reference

| Thing to stop | Action | Verification |
|---|---|---|
| New live NeuralCode unlocks + active tabs | `DEMOS_ENABLED=false` in Vercel | `POST /api/lab/neuralcode/access` → 403; `GET` → `live:false`; page shows closed notice; open tab reloads within 15 s |
| Invite code | Rotate `LIVE_NEURALCODE_INVITE_CODE` | Old code returns 401 |
| RouterAI chat | `DEMO_KILL_SWITCH=true` on RouterAI project | New messages get maintenance message; `/api/health` reports kill switch |
| Whole site | Roll back deployment in Vercel | Homepage serves previous deployment |

## Post-mortem template (fill within 48 h)

```markdown
# Incident — YYYY-MM-DD — <short title>

- Severity: SEV?
- Detected by / at:
- Duration:
- Impact (who/what):
- Root cause:
- Timeline (UTC):
  - HH:MM —
- What worked:
- What didn't:
- Follow-up actions (owner/date):
  - [ ] ...
- Data/secret exposure? (yes/no; what was rotated/notified):
```

Record completed post-mortems in `docs/ops/postmortems/` (create the directory
when the first one is needed) and link them from this file. Do not include
secrets, raw IPs, invite codes, prompts, or visitor keys in post-mortems.
