# Security Policy

## Supported Versions

Security fixes are applied to the latest version on `main`. There are no long-term support branches.

| Version | Supported |
| --- | --- |
| main | yes |
| older tags / releases | no |

## Reporting a Vulnerability

Do **not** open a public GitHub issue for security vulnerabilities.

Report privately to: **astawa.2505551123@student.unud.ac.id**

Include:

- A description of the issue and its impact.
- Steps or a proof of concept to reproduce it.
- The affected component (backend API, frontend, infrastructure) and version/commit.

You will get an acknowledgment within 7 days. Please give us a reasonable time to fix the issue before any public disclosure.

## Scope

In scope:

- Authentication and authorization flaws (Sanctum token handling, admin guard).
- Injection, XSS, CSRF, IDOR, and access-control issues.
- Payment and checkout business-logic bypasses.
- Sensitive data exposure in the API or the frontend bundle.

Out of scope:

- Automated scanner reports without a demonstrated vulnerability.
- Missing security headers on third-party hosting (report to the host).
- Denial of service that requires privileged access.
- Issues in dependencies without a reachable attack path in this application.

## Storage of Tokens in the Browser

The frontend stores the Sanctum API token in `localStorage`. This is a known, accepted trade-off: it is readable by any script that runs on the page, which is why CSP on the frontend host matters. A migration to `httpOnly` cookies with CSRF protection is welcome as a contribution (see [CONTRIBUTING.md](./CONTRIBUTING.md)).
