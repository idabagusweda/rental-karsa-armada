# Rental Karsa Backend

Laravel 13 REST API for the Rental Karsa vehicle rental platform. Laravel Sanctum protects user endpoints; an `is_admin` middleware restricts management endpoints.

See the root [README.md](../README.md) for the full-stack setup and [docs/API.md](../docs/API.md) for the endpoint contracts.

## Requirements

- PHP 8.3+
- Composer 2
- SQLite (default) or MySQL 8

## Setup

```bash
cp .env.example .env
composer install
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
php artisan serve
```

The API runs at `http://localhost:8000/api`. The seeder creates an admin from `ADMIN_EMAIL` / `ADMIN_PASSWORD` and demo customers only in `local` / `testing` environments.

For MySQL, set `DB_CONNECTION=mysql` plus `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` in `.env`, then re-run the migration.

## Testing and Linting

```bash
vendor/bin/pint --test     # code style
php artisan test           # unit + feature tests (SQLite in memory)
composer audit --locked    # dependency security audit
```

## Architecture

```
app/
├── Http/
│   ├── Controllers/Api/    # Customer and admin endpoints
│   ├── Middleware/         # IsAdmin, SecurityHeaders
│   ├── Requests/           # FormRequest validation per action
│   └── Resources/          # API Resource transformers
├── Mail/                   # Payment status and password reset emails
├── Models/                 # Eloquent models
└── Services/               # Business logic (rental, payment, return, review, notification)
```

Checkout, payment, and return calculations live in `app/Services` and are validated server-side; client amounts are never trusted. Booking conflicts are checked in a database transaction.

## Queue and Mail

Payment status and password reset emails use the `database` queue. Start a worker:

```bash
php artisan queue:work
```

Local development defaults to `MAIL_MAILER=log`, so emails are written to the log instead of being sent. Configure SMTP in `.env` for real delivery.

## Key Environment Variables

| Variable | Description |
| --- | --- |
| `APP_URL` | Backend origin, default `http://localhost:8000`. |
| `FRONTEND_URL` | Frontend origin for OAuth redirect, default `http://localhost:5173`. |
| `SANCTUM_EXPIRATION_MINUTES` | Token lifetime in minutes; empty disables expiry. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins; never `*`. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Initial admin credentials for the seeder. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Optional Google login. |

See `.env.example` for the full list.
