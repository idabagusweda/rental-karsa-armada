# Contributing to Rental Karsa

Thanks for your interest in contributing. This document covers the ground rules and the checks every pull request must pass.

## Getting Started

1. Fork or clone the repository.
2. Follow the setup guide in the root [README.md](./README.md) (Docker Compose is the fastest path).
3. Create a feature or fix branch from `main`, for example `feat/vehicle-filter` or `fix/checkout-validation`.

## Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short description in English>

[optional body]
```

Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `perf`.

Examples:

```
feat(checkout): validate addon quantity per vehicle
fix(api): return 404 instead of 403 for other users' rentals
docs: update backend README environment table
```

## Before You Open a Pull Request

Run these from the repository root and make sure all of them pass:

```bash
# Backend (from backend/ or inside the container)
vendor/bin/pint --test        # code style
php artisan test              # unit + feature tests
composer audit --locked       # dependency security audit

# Frontend (from frontend/)
npm run lint                  # oxlint (0 errors required)
npm run test:ci               # vitest with coverage thresholds
npm run build                 # production build must succeed
npm audit --audit-level=high  # dependency security audit
```

CI runs the same checks on every pull request. A PR is mergeable only when the CI workflow is green.

## Pull Request Guidelines

- Keep the change focused; one topic per PR.
- Add or update tests for any behavior change.
- Update documentation (`README.md`, `docs/API.md`) when configuration, endpoints, or application behavior change.
- Never commit `.env`, tokens, passwords, or service credentials. Use `.env.example` to document new variables.
- Write PR descriptions in English or Indonesian; include a summary and the verification results.

## Reporting Security Issues

Do not open public issues for security vulnerabilities. See [SECURITY.md](./SECURITY.md) for the private reporting channel.

## Code Style

- Backend: Laravel Pint (default Laravel preset). Run `vendor/bin/pint` to auto-fix.
- Frontend: oxlint. Keep warnings from growing; 0 errors is a hard requirement.
- Comments should explain *why*, not *what*.
