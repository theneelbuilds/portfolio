# Acceptable use — interactive lab demos

These demos exist so visitors can evaluate Neel Contractor's projects quickly
from a browser. They are provided **as-is, best effort, on free tiers, with no
warranty and no service-level guarantee**. The lab is not a security boundary
for arbitrary code, a hosting service, or an anonymity service.

## You may

- Browse the public replays, simulations, and browser Python sandbox.
- Use the invite-only live NeuralCode sandbox if you were given the invite
  code, with your own throwaway OpenRouter key and a low spending cap.
- Explore the UI, inspect the client-side code, and share feedback.

## You may not

- Attack, overload, scrape, or attempt to bypass rate limits, the invite gate,
  the kill switch, or the sandbox network allowlist.
- Use the demos to run malware, port scanners, credential stuffing, spam,
  illegal content, or any activity that harms others or violates law.
- Paste real secrets, confidential documents, customer data, or information
  you are not allowed to share. In particular:
  - **my-fast-rlm:** pasted context stays in your browser, but do not paste
    secrets anyway.
  - **NeuralCode live sandbox:** the terminal and pod are ephemeral, but use a
    **throwaway** OpenRouter key with a spending limit and revoke it afterwards.
    The CLI has shell access inside the in-tab sandbox; a model could print
    your key or use it for OpenRouter calls within your own spending cap. It
    cannot reach this portfolio's server.
  - **Always On Agent:** all data shown is simulated; do not enter real secrets
    into any field.
- Attempt to access other visitors' sessions, the portfolio server filesystem,
  environment variables, or logs.
- Embed, mirror, or redistribute the BrowserPod runtime (its Community Licence
  requires loading from BrowserPod's CDN and keeping the attribution visible).

## Enforcement

- The live sandbox can be closed at any time via the kill switch
  (`DEMOS_ENABLED=false` or removing the invite env); active tabs reload and
  discard their in-tab pod within ~15 seconds. No new unlocks are accepted.
- Requests may be rate limited (per IP and globally) and capped per day.
- We may log hashed client IPs and outcome metadata for abuse prevention and
  capacity alerts. We do not log invite codes, prompts, pasted documents, raw
  IP addresses, or API keys.
- Abuse or violations can be blocked without notice.

## Report abuse or a security issue

Use the reporting link in [`SECURITY.md`](../../SECURITY.md). Include only the
minimum information needed to reproduce the issue; never include real keys or
other people's private data.

## Privacy summary

- **Portfolio pages:** no analytics scripts, no ad trackers.
- **my-fast-rlm:** sample/custom context, typed Python cells, and trace state
  remain in your browser tab.
- **NeuralCode:** the key is typed hidden inside the terminal and sent only
  from your browser to `openrouter.ai`. It is not sent to the portfolio server,
  stored in cookies/localStorage, or logged. BrowserPod downloads the runtime
  from `rt.browserpod.io`; pinned packages come from
  `files.pythonhosted.org`; Pyodide loads from `cdn.jsdelivr.net` inside the
  isolated RLM sandbox.
- **Always On Agent:** entirely local simulation; nothing is sent anywhere.
