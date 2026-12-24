# RouterAI guest demo — plan and runbook

RouterAI is a full Next.js + tRPC + Prisma + Postgres app with Google OAuth,
Stripe, uploads, sharing, and email. It is **not** embedded in the portfolio
and **must not** share the production database, OAuth app, or env vars. The
portfolio card links to a separate Vercel deployment (prefer a new tab):

`https://neelcontractor-routerai.vercel.app` (planned; add the link to
`src/data/lab.ts` and `src/data/resume.tsx` once deployed).

This repo is not present in the portfolio workspace and the deployment needs
Neon/Vercel/OpenRouter/Turnstile credentials, so the steps below are the
operator runbook for the separate RouterAI repository. Until it is deployed,
the portfolio card stays **coming soon** and links to the GitHub repo.

## Target behavior

- `DEMO_MODE=true` on a dedicated deployment/branch.
- Anonymous **guest session** (signed, httpOnly cookie or server-issued guest
  id); no Google OAuth, no signup, no email, no Stripe.
- 3 seeded demo conversations and 3 allowlisted free/cheap OpenRouter models.
- Guest chats stored in memory or a TTL table; cleared on refresh/guest reset
  and after 1 hour. No cross-user access.
- Cloudflare Turnstile required on the first message (and after session reset).
- Per-IP message cap (e.g. 20/hour), per-session cap (e.g. 20 messages), and a
  global daily spend/session cap with a circuit breaker.
- Disable uploads, sharing, Stripe, email sending, settings writes, and account
  deletion in demo mode.
- Visible banner: “Guest demo — chats are ephemeral; don’t paste secrets.”
- Health endpoint (`/api/health`) and spend log; circuit breaker returns a
  friendly “Demo paused, come back tomorrow” message.
- No secret in the client bundle: only `TURNSTILE_SITE_KEY` is public; the
  OpenRouter key stays server-side.

## Env vars (separate Vercel project only)

```bash
DEMO_MODE=true
DATABASE_URL=postgresql://...            # dedicated Neon/Vercel Postgres free DB; no production data
AUTH_SECRET=<random>                     # sign guest cookies only
AUTH_TRUST_HOST=true
OPENROUTER_API_KEY=<server-only free-tier key>  # never NEXT_PUBLIC_
TURNSTILE_SITE_KEY=<public site key>
TURNSTILE_SITE_SECRET=<secret>
UPSTASH_REDIS_REST_URL=https://...       # optional shared rate-limit/cap store
UPSTASH_REDIS_REST_TOKEN=...
GUEST_DAILY_SPEND_CAP_USD=0.50           # operator-tunable hard ceiling
GUEST_DAILY_MESSAGE_CAP=300
DEMO_KILL_SWITCH=false                   # true disables all chat immediately
```

Do **not** set `GOOGLE_CLIENT_ID/SECRET`, Stripe keys, mail credentials, or
S3/upload credentials in demo mode unless the schema requires placeholders;
relax `src/env.js` in demo mode so those are optional and never read.

## Implementation checklist (in the RouterAI repository)

Current structure from the upstream repo clone:

- `src/env.js` — zod env schema; add `DEMO_MODE`, `DEMO_KILL_SWITCH`,
  `TURNSTILE_*`, cap vars; make OAuth/Stripe/mail optional when `DEMO_MODE`.
- `src/server/auth/config.ts` + `src/app/api/auth/[...nextauth]/route.ts` —
  replace Google provider with a Credentials/guest provider in demo mode
  (server creates a signed guest identity; no login screen).
- `src/server/api/trpc.ts` — add guest context (`ctx.guestId`), expose a
  `demoProcedure` that rejects unauthenticated/over-cap calls; add
  rate-limit middleware using Upstash (or in-memory fallback).
- `src/server/api/routers/*` or `src/models/service.ts` — chat creation /
  message send: allowlist `src/models/constants.ts` models (3 free models from
  OpenRouter), ignore client model/base-URL overrides outside the allowlist,
  cap prompt length (e.g. 4k chars), never accept uploads.
- `src/server/db.ts` + `prisma/schema.prisma` — guest session table with TTL
  `expiresAt`; `Conversation` rows tied to guest id; cron/route to delete
  expired rows; or an in-memory TTL map for a stateless demo. Seed 3 demo
  conversations/read-only examples.
- Chat UI (`src/app/_components/Chat.tsx`, `src/app/(...)` chat pages, sidebar,
  settings, sharing, billing/Stripe routes) — in demo mode hide/disable model
  settings, uploads/attachments, sharing links, account deletion, Stripe
  checkout/portal, and email actions; show the guest banner and “Reset chat”.
- `src/app/api/chat` or tRPC chat procedure — stream OpenRouter response with
  fixed base URL `https://openrouter.ai/api/v1` and fixed free models; add
  Turnstile verification on first message; count messages in Redis/memory;
  increment daily spend estimate (track prompt/completion tokens from the
  response); trip circuit breaker at cap.
- Add `/api/health` returning `{ ok, demoMode, killSwitch, dailySpend,
  dailyMessages, breakerOpen }` without secrets; add structured spend log with
  hashed IPs and no prompt logging.
- Add `middleware.ts` (or `proxy.ts` in Next 16) demo guards: block disabled
  routes (Stripe, uploads, share) and attach security headers (CSP allowing
  Turnstile `challenges.cloudflare.com`, HSTS, frame-ancestors none).
- Tests: guest session creation, no OAuth redirect, allowlist enforcement,
  Turnstile failure, rate cap, circuit breaker, disabled routes, and no
  server key in client bundle (`bun run build` + grep for `OPENROUTER`).

## Deploy steps

1. Fork/branch RouterAI for demo mode; keep the diff small and upstreamable.
2. Create a **second Vercel project** (e.g. `neelcontractor-routerai`) from
   the demo branch; never reuse the production project/env/database.
3. Create Neon or Vercel Postgres free DB; run `bunx prisma migrate deploy`
   (or `db push` for demo) with a dedicated `DATABASE_URL`.
4. Create Cloudflare Turnstile site/secret keys (free tier) and add the
   deployment domain.
5. Add the env vars above; keep `DEMO_KILL_SWITCH=true` initially and verify
   `/api/health` and that chat is blocked.
6. Set `DEMO_KILL_SWITCH=false`; run 20 consecutive guest chats from a clean
   browser session on desktop and mobile; confirm no login, no upload/share/
   Stripe/email UI, and that refresh/reset clears the chat.
7. Test the kill switch: set `DEMO_KILL_SWITCH=true` (redeploy if required),
   confirm a new message is blocked within 60s (or immediately after config
   propagation), then restore.
8. Verify no secret in client bundle: search `.next/static` for key prefixes
   and confirm `OPENROUTER_API_KEY`/`TURNSTILE_SITE_SECRET` are absent.
9. Link from the portfolio: update `src/data/lab.ts` (`routerai` status →
   `live`/guest demo, `demoHref` → external URL, `plannedFormat`), add the
   project card link in `src/data/resume.tsx`, and add `SECURITY.md` contact in
   the RouterAI repo. Prefer a new tab (no iframe); if embedding later, add
   `frame-ancestors` allowlist for the portfolio origin.
10. Run the portfolio Playwright RouterAI spec with
    `ROUTERAI_DEMO_URL=https://neelcontractor-routerai.vercel.app bun run
    test:e2e` and the health/cap smoke checks in the RouterAI repo.

## Circuit breaker and daily caps

- **First defense:** Turnstile on the first message per guest session.
- **Per-IP:** 20 messages/hour (Upstash sliding window; in-memory fallback).
- **Per-session:** 20 messages; guest cookie expires in 1 hour; chat cleared on
  refresh/reset.
- **Global daily:** message cap (`GUEST_DAILY_MESSAGE_CAP`) and estimated spend
  cap (`GUEST_DAILY_SPEND_CAP_USD`), each with 50/80/100% structured alerts.
  When exceeded, the breaker opens, logs an alert, and returns
  “Demo paused, come back tomorrow” with HTTP 429/503. Reset at UTC midnight.
- **Kill switch:** `DEMO_KILL_SWITCH=true` rejects all new messages
  immediately with a friendly maintenance message; health endpoint reports it.

## Gate

20 consecutive guest chats work; kill switch stops new messages within 60s (or
on config propagation); no secret appears in the client bundle; no production
data/OAuth/Stripe/email is reachable from demo mode.

This deployment is external to the portfolio repository and requires operator
credentials (Vercel, Neon, OpenRouter free key, Turnstile). Complete the
checklist above in the RouterAI repo and then mark the portfolio Stage 6 items
done and link the demo.
