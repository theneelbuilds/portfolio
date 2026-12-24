# Security policy

## Reporting a vulnerability or abuse

Please report security issues privately through GitHub Security Advisories on
this repository:

<https://github.com/NeelContractor/portfolio/security/advisories/new>

If advisories are unavailable, open an issue with no sensitive details at
<https://github.com/NeelContractor/portfolio/issues> and ask for a private
channel. For abuse of the `/lab` demos, include the path and approximate time;
do **not** paste invite codes, API keys, or other people's private data.

This is a personal portfolio project maintained on a best-effort basis. There
is no bug bounty. We will acknowledge a complete report when possible and
coordinate a fix before public disclosure.

## Scope

In scope:

- This repository and the portfolio deployment (`/lab`, demo pages, API routes).
- The invite-only NeuralCode BrowserPod live sandbox configuration: CSP,
  headers, invite gate, rate limits, network allowlist, and key handling.

Out of scope:

- Third-party services (Vercel, OpenRouter, BrowserPod, jsDelivr, PyPI). Report
  issues to the affected provider; we still welcome a heads-up if our usage
  makes an issue exploitable.
- Findings that require a compromised browser/extension, physical device
  access, or the visitor's own valid invite code and throwaway key being used
  to attack only their own tab.
- Automated scanner output without a reproducible impact.

## Security measures in place

- Strict per-request nonce CSP (`strict-dynamic`, `object-src 'none'`,
  `base-uri 'none'`, `frame-ancestors 'none'`), HSTS, COOP/CORP, nosniff,
  Permissions-Policy, and `Cache-Control: no-store` on demo APIs.
- No CLI, Python, shell, or model execution on the portfolio server; the only
  demo API is the invite gate.
- Live NeuralCode runs in a BrowserPod WASM microVM in the visitor's tab with
  a strict egress allowlist and SHA-256-verified pinned artifacts.
- Timing-safe invite comparison, Zod validation, 16 KB body cap with timeout,
  per-IP/global/session rate limits, daily unlock cap with alerts, hashed IP
  logs, and an operator kill switch that also reloads active tabs.
- No fallback replay/simulation UI is shipped; failed starts show a friendly
  error with a direct-reload option and local-run instructions. Kill switch
  and rate limits tested locally.

## More detail

- [Threat model](docs/security/threat-model.md)
- [Acceptable use](docs/security/acceptable-use.md)
- [OWASP-style review](docs/security/owasp-review.md)
- [NeuralCode live sandbox runbook](docs/demos/neuralcode-runbook.md)
