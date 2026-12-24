# NeuralCode live sandbox — operational runbook

The invite-only live sandbox at `/lab/neuralcode` runs the real NeuralCode CLI
and a toy repo inside a **BrowserPod WASM microVM in the visitor's browser
tab**. There is no server compute, no BrowserPod account, no card, and no
server-side model key. Local run commands are listed below the live panel.

## Quick facts

| Item | Value |
|---|---|
| Route | `/lab/neuralcode` (live sandbox) |
| Sandbox provider | BrowserPod Community Licence, runtime loaded from `https://rt.browserpod.io/4.4.0/browserpod.js` (visible attribution required; do not self-host the runtime) |
| Pinned CLI snapshot | NeuralCode commit `e487fab3101047aae52dbb13b73320a2072643b5`, 21 files in `public/lab/neuralcode/files.json` |
| Setup downloads | 23 pinned artifacts from `files.pythonhosted.org/packages/*`, SHA-256 verified in `public/lab/neuralcode/bootstrap.py` |
| Model endpoint | Fixed `POST https://openrouter.ai/api/v1/chat/completions`, model `openrouter/free` (visitor's throwaway key) |
| Cross-origin isolation | COOP `same-origin` + COEP `require-corp` scoped to `/lab/neuralcode` only |
| Kill switch | `DEMOS_ENABLED=true` **and** non-empty `LIVE_NEURALCODE_INVITE_CODE` |
| Active-tab kill latency | ≤ ~15 s (client polls `GET /api/lab/neuralcode/access`, reloads and discards the pod) |

## Environment variables

Set these in Vercel (Production, and Preview if you test there). Never commit
real values; `.env.example` has placeholders only.

| Variable | Required | Example / notes |
|---|---|---|
| `DEMOS_ENABLED` | Live panel on/off | `true` only while sharing with interviewers; `false` closes the live panel (local-run instructions stay visible) |
| `LIVE_NEURALCODE_INVITE_CODE` | Yes for live | Long random value, e.g. `openssl rand -base64 32`. Share directly with interviewers; rotate after interviews. Empty = locked |
| `LAB_LOG_SALT` | Recommended | Random value for hashing client IPs in structured logs. Logs never contain raw IPs, invite codes, prompts, or keys |
| `LAB_DAILY_UNLOCK_CAP` | Optional | Default `200` successful unlocks per UTC day; logs 50/80/100% cap alerts |

The `/lab` index and local-run instructions do not depend on these variables.

## First deploy / verification checklist

1. **Set env vars** in Vercel → Project → Settings → Environment Variables:
   - `DEMOS_ENABLED=true`
   - `LIVE_NEURALCODE_INVITE_CODE=<long random value>` (e.g.
     `openssl rand -base64 32`)
   - `LAB_LOG_SALT=<random value>`
   - `LAB_DAILY_UNLOCK_CAP=200` (optional)
2. **Deploy** `main` (Vercel project for this repo). No new build settings are
   required beyond the repository defaults (`bun run build`).
3. **Verify headers on the production URL**:

   ```bash
   BASE=https://<your-production-domain>
   curl -sI "$BASE/lab/neuralcode" | grep -iE 'content-security-policy|cross-origin|strict-transport|x-frame|permissions-policy'
   curl -sI "$BASE/lab" | grep -iE 'cross-origin'
   curl -sI "$BASE/api/lab/neuralcode/access" | grep -i cache-control
   ```

   Expected:
   - `/lab/neuralcode`: `Cross-Origin-Opener-Policy: same-origin`,
     `Cross-Origin-Embedder-Policy: require-corp`, per-request `nonce-` in
     `Content-Security-Policy`, HSTS, nosniff, Permissions-Policy.
   - `/lab`: **no** `Cross-Origin-Embedder-Policy`; same CSP minus the
     BrowserPod/OpenRouter/PyPI allowlist.
   - `/api/lab/neuralcode/access`: `Cache-Control: no-store`.
4. **Verify closed gate**: `GET /api/lab/neuralcode/access` returns
   `{"ok":true,"live":true}` when open; with the flag off it returns
   `{"ok":true,"live":false}` and the page shows “Live sandbox is closed right
   now” instead of the invite form. `POST` with the right code returns 403
   when closed.
5. **Boot BrowserPod in production** (desktop Chrome): open
   `/lab/neuralcode`, enter the invite code, click **Start BrowserPod
   sandbox**, confirm the 5 setup steps complete (CDN runtime → boot → files →
   23 pinned packages → terminal) in roughly 30–40 s. If the CDN or WASM fails,
   the page shows a friendly error and retry link alongside the local-run
   commands.
6. **Real-key happy path** (operator-only, use a **throwaway** OpenRouter key
   with a low spending cap):
   - At the hidden `OpenRouter API key:` prompt, paste the key and press Enter.
   - Ask: `fix the failing test in coupon.py` and let NeuralCode run tools,
     edit the file, and rerun `pytest` until it passes.
   - Verify the key does not appear in: terminal/DOM text, browser network
     requests to the portfolio origin, or Vercel function logs. Only requests
     to `openrouter.ai` and `files.pythonhosted.org` should leave the tab.
   - Revoke the throwaway key afterward.
   - If `openrouter/free` is saturated or rate limited, OpenRouter returns a
     rate-limit/upstream error inside the terminal. The CLI surfaces the API
     error; tell the visitor to wait and retry or use the local-run commands.
     There is no fallback paid model and no server key. Document the date and
     result of the check in the PR/issue when done.
7. **Mobile check**: at ~390 px width there should be zero horizontal overflow;
   local-run instructions are available if the terminal keyboard is awkward.
8. **Kill switch test in production**: flip `DEMOS_ENABLED=false` (and
   redeploy if Vercel requires it for env changes). Confirm new unlocks return
   403; an already-unlocked tab reloads to `/lab/neuralcode?live=closed`
   within ~15 s and the pod is discarded.

## Rotating the invite code

1. Generate a new value: `openssl rand -base64 32`.
2. Update `LIVE_NEURALCODE_INVITE_CODE` in Vercel and redeploy.
3. Unlocked tabs are not invalidated by rotation alone (their pod is already
   in-tab); if you need to end live sessions too, set `DEMOS_ENABLED=false`
   briefly so tabs poll and reload, then re-enable with the new code.
4. Share the new code directly with interviewers. Never put it in a public
   README, commit, or screenshot.

## Disabling the live panel / incident response

- **Soft close (no deploy needed if env changes apply live; otherwise
  redeploy):** set `DEMOS_ENABLED=false`. The page shows a closed notice,
  `POST /api/lab/neuralcode/access` returns 403, and active tabs reload within
  ~15 s and discard their pod.
- **Hard close:** also remove `LIVE_NEURALCODE_INVITE_CODE`. Both checks must
  pass to open.
- Because pods run entirely in the visitor's browser, the server cannot
  terminate a compromised tab without the client cooperating. The polling
  reload is best effort; closing the tab always destroys the pod. Do not put
  any secret on the portfolio origin that a visitor could read via their own
  tab.
- Rotate `LAB_LOG_SALT` only if log correlation matters; rotation resets hash
  continuity.
- If abuse is detected: close the panel, rotate the invite code, review Vercel
  function logs for `lab.neuralcode.access` outcomes and `cap_alert` entries
  (hashed IPs only), and follow `docs/ops/incident-runbook.md`.

## Known limitations

- **BrowserPod Python is 3.12 preview with no native extension modules.**
  NeuralCode normally targets Python 3.14; the live build uses `openai 1.30.0`,
  `pydantic 1.10.24`, pure-Python `httpx`/`anyio`/etc., and PyYAML's pure
  `lib/yaml` from the sdist. Packages requiring compiled extensions will not
  work.
- **SharedArrayBuffer / cross-origin isolation** is required. Browsers without
  `SharedArrayBuffer` or pages missing COOP/COEP show a friendly error and
  reload option; load `/lab/neuralcode` directly (full-page navigation) rather
  than navigating client-side. Only `/lab/neuralcode` is cross-origin isolated.
- **BrowserPod runtime comes from its CDN.** Network blocks, CDN outages, or
  browser WASM restrictions fail gracefully with a direct-reload option and
  local-run commands. Do not bundle or self-host the runtime (Community
  Licence requires CDN loading + attribution).
- **Key visibility inside the pod.** The visitor's key is in the pod's shell
  environment because the CLI must call OpenRouter. A hostile prompt/model
  could print it in the visitor's own terminal or send it to OpenRouter; it
  cannot exfiltrate it to any other host due to the egress allowlist and it
  never reaches the portfolio server. Always tell visitors to use a throwaway,
  capped key and revoke it.
- **No server-side session control.** One pod per tab is inherent; the server
  only gates unlocks and counts successful unlocks for the daily cap. The
  in-memory limiters are per-instance and reset on cold starts; the invite gate
  is the primary control for an invite-only preview. Swap in a shared store
  (e.g. Upstash Redis free tier) before public high-traffic use.
- **`openrouter/free` availability** is controlled by OpenRouter and can be
  saturated, rate limited, or changed. The demo does not accept arbitrary
  models, base URLs, or provider keys.
- **No non-ASCII / large repo support**: the snapshot is 21 fixed files; there
  is no upload or arbitrary repo mode.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| “This page is missing cross-origin isolation” | Visiting via a proxy/preview that strips COOP/COEP, or old deployment | Check headers with curl; deploy latest `main`; use production URL |
| “This browser does not expose SharedArrayBuffer” | Unsupported/disabled browser | Use recent desktop Chrome/Edge/Firefox, or run the CLI locally |
| Setup times out (240 s) | Slow network / PyPI blocked by a corporate proxy | Retry on another network, or run the CLI locally |
| `files.pythonhosted.org` blocked by browser extension | CSP or adblock | Temporarily allow the host for this site; do not weaken CSP |
| Live sandbox closed message | `DEMOS_ENABLED` off or invite env missing | Set both in Vercel and redeploy |
| 429 “Too many attempts” | Rate limit hit (10 attempts/10 min/IP, 3 unlocks/hr/IP) | Wait for `Retry-After`; rotate invite code if abuse |
| 503 daily cap | `LAB_DAILY_UNLOCK_CAP` reached | Raise cap for the day or wait until UTC midnight |
| 401 at OpenRouter after pasting key | Bad/revoked key, or free model unavailable | Use a fresh throwaway key with low cap; check openrouter.ai/keys |

## Local verification

```bash
bun test                 # unit tests: guard allowlist, CSP, limits, routes, demos
bun run lint
npx tsc --noEmit
bun run build
# Set .env.local: DEMOS_ENABLED=true, LIVE_NEURALCODE_INVITE_CODE=test-invite
bun run start -p 3100
# Smoke:
curl -sI http://localhost:3100/lab/neuralcode | grep -i cross-origin
curl -s http://localhost:3100/api/lab/neuralcode/access
```

The red-team/hardening checklist is tracked in `CHECKLIST.md`; local tests
cover the network allowlist, CSP scoping, body caps, invite gate, rate limits,
and daily cap math. Production-only checks (Vercel headers, BrowserPod boot,
real-key turn) are listed above and require the operator's deploy and key.
