<p align="center">
  <img src="./frontend/public/images/logo/rental-karsa-logo.png" alt="Rental Karsa" width="280" />
</p>

<h1 align="center">Rental Karsa</h1>

<p align="center">
  A web application for vehicle rental and fleet management with public catalog, multi-unit checkout, payment processing, and admin dashboard.
</p>

<p align="center">
  <a href="https://github.com/idabagusweda/rental-karsa-armada">GitHub Repository</a>
  &nbsp;·&nbsp;
  <a href="https://rentalkarsa.my.id">Live Preview</a>
  &nbsp;·&nbsp;
  <a href="./docs/API.md">API Documentation</a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=20232A" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Laravel" src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white" />
  <img alt="PHP" src="https://img.shields.io/badge/PHP-8.3%2B-777BB4?logo=php&logoColor=white" />
  <img alt="MySQL" src="https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-green.svg" />
</p>

---

## Overview

Rental Karsa is a vehicle rental application with a monorepo architecture and a React frontend that communicates with a Laravel REST API backend. Customers can search for vehicles, configure dates and add-ons, create a single transaction for multiple units, submit payments, download invoices, and view notifications. Admins manage vehicles, categories, add-ons, payments, handovers, and returns.

Checkout and payment calculations are performed and validated server-side. Laravel Sanctum protects user endpoints; admin middleware restricts management endpoints.

## Live Preview

- **Frontend:** [https://rentalkarsa.my.id](https://rentalkarsa.my.id)
- **Backend API:** [https://api.rentalkarsa.my.id](https://api.rentalkarsa.my.id) (example: [`/api/vehicles`](https://api.rentalkarsa.my.id/api/vehicles))

The preview runs on Vercel (frontend and API) with a Neon PostgreSQL database. Serverless limitations that apply to the preview:

- Payment proof uploads are ephemeral: files stored on the serverless filesystem disappear after a short time. Persistent storage requires an object storage service.
- Email queue is not processed: payment status emails accumulate in the `jobs` table instead of being delivered. Configure SMTP and run a queue worker on a persistent host for real delivery.
- First request after idle may take a few seconds (cold start + database autosuspend).

Demo accounts from the local seeder exist on the preview database, but passwords have been changed for the public deployment. Use local setup (below) to try the full flow with documented demo credentials.

## Features

### Customer

- **Account:** Register and login with email/password; Google login available when OAuth is configured.
- **Catalog:** Search and filter vehicles, view details, reviews, and booked dates.
- **Cart and checkout:** Book multiple vehicles in one rental, with dates and add-ons per unit.
- **Payment:** Submit down payment, settlement, or penalty payment with transfer proof; cash payments do not require proof.
- **Rental history:** View transaction status and details, cancel pending rentals, and download PDF invoices.
- **Reviews and notifications:** Rate rented units and manage in-app notifications.

### Admin

- Manage vehicles, categories, and master add-ons.
- Verify or reject payments.
- Record vehicle handovers and partial returns.
- View return reports and penalties.
- Monitor summary through dashboard.

## Technology Stack

| Area | Technology |
| --- | --- |
| Frontend | React 19, Vite 6, JavaScript |
| UI and styling | Tailwind CSS 4, Radix UI, Lucide React |
| Routing and HTTP | React Router 7, Axios |
| Backend API | Laravel 13, PHP 8.3+, Laravel Sanctum |
| Database | MySQL 8 for Docker; SQLite or MySQL for local development; PostgreSQL (Neon) for the hosted preview |
| OAuth | Laravel Socialite, optional Google OAuth |
| Invoice | barryvdh/laravel-dompdf |
| Email | Laravel Mail and queue; local mailer writes to log |
| Container | Docker Compose |
| Deployment | Vercel (frontend + API, serverless), Neon PostgreSQL |

## Getting Started

### Prerequisites

- Git
- Docker Desktop and Docker Compose plugin for Docker method; or PHP 8.3+, Composer, Node.js, npm, and SQLite/MySQL for manual method.
- Google OAuth only required if Google login will be used.

### 1. Clone the repository

```bash
git clone https://github.com/idabagusweda/rental-karsa-armada.git
cd rental-karsa-armada
```

### 2. Run with Docker Compose

Copy backend and frontend environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Compose configures MySQL credentials for the backend service. Local database values are in `docker-compose.yml`: database `rental_karsa_db`, user `rental_karsa_user`, password `secret`. Do not use these example credentials in public environments.

```bash
docker compose up -d --build
docker compose exec backend php artisan migrate --seed
```

Seed data includes demo accounts and catalog data. Access:

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend: [http://localhost:8000](http://localhost:8000)
- API: [http://localhost:8000/api](http://localhost:8000/api)
- MySQL: `localhost:3306`

Useful Docker commands:

```bash
docker compose logs -f
docker compose exec backend php artisan queue:work
docker compose down
```

`docker compose down` preserves database volumes. Avoid `docker compose down -v` unless you want to delete local data.

### 3. Run without Docker

#### Backend

```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
touch database/database.sqlite
```

Ensure `.env` uses SQLite:

```env
DB_CONNECTION=sqlite
```

Migrate, seed demo data, then run server:

```bash
php artisan migrate --seed
php artisan serve
```

Backend runs at `http://localhost:8000`. For MySQL, change `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD` according to your local server.

#### Frontend

In a separate terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Vite runs at `http://localhost:5173`. `VITE_API_URL` must point to the backend origin, default `http://localhost:8000`.

## Environment Variables

### Backend (`backend/.env`)

Start from `backend/.env.example`. `APP_KEY` needs to be generated with `php artisan key:generate`.

| Variable | Description |
| --- | --- |
| `APP_URL` | Backend URL, default `http://localhost:8000`. |
| `DB_CONNECTION` | `sqlite` for default manual setup; Compose injects `mysql`. |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | MySQL connection when used. |
| `FRONTEND_URL` | Frontend origin for OAuth redirect, default `http://localhost:5173`. |
| `DB_URL` | Full database URL; used for PostgreSQL/Neon (hosted preview). Overrides the individual `DB_*` values when set. |
| `CORS_ALLOWED_ORIGINS` | Comma-separated origins allowed by the API CORS; defaults to `FRONTEND_URL`. |
| `SANCTUM_EXPIRATION_MINUTES` | Token lifetime in minutes; empty uses Sanctum default. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Initial admin credentials for the production seeder; the local seeder uses the demo accounts below. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Google OAuth credentials; optional. Default callback `${APP_URL}/auth/google/callback`. |
| `MAIL_MAILER` | Default `log`; local emails go to log, not inbox. Configure SMTP for real delivery. |

For Google OAuth, register the same callback as `GOOGLE_REDIRECT_URI` in Google Cloud Console. Fill credentials in backend `.env`, then run `php artisan config:clear` after configuration changes.

For SMTP email, fill `MAIL_MAILER=smtp`, `MAIL_SCHEME`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, and `MAIL_FROM_NAME`. Payment status emails use queue, so run worker:

```bash
php artisan queue:work
```

In Docker, run `docker compose exec backend php artisan queue:work`.

### Frontend (`frontend/.env`)

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Backend API origin URL, default `http://localhost:8000`. |
| `VITE_USE_MOCK` | Provided in environment template; mock feature not yet used by application. |
| `VITE_BANK_1_BANK`, `VITE_BANK_1_NUMBER`, `VITE_BANK_1_HOLDER` | Transfer destination shown at checkout; empty hides the transfer option. Up to 4 accounts (`VITE_BANK_2_*` ... `VITE_BANK_4_*`). |
| `VITE_QRIS_IMAGE_URL` | QRIS image URL shown at checkout; empty hides the QRIS option. |

> `VITE_` variables are included in the browser bundle. Do not store secrets in frontend environment. Do not commit `.env` files.

## Demo Accounts

Local seeder creates the following accounts with password `password123`:

| Role | Email |
| --- | --- |
| Admin | `admin@rental.com` |
| Customer | `budi@gmail.com` |
| Customer | `siti@gmail.com` |

These accounts are for local development/demo only. Change or remove demo credentials before deployment; do not use example passwords in public systems.

## Business Logic

- Checkout accepts multiple vehicles in one rental and runs in a database transaction.
- The same vehicle cannot be booked in a date range that conflicts with active or pending rentals. Same start and end date counts as one day.
- Vehicle and add-on prices are recalculated server-side; client amounts are not trusted. Add-ons can be priced per day or one-time.
- Minimum down payment is 30% of total rental. Settlement can only be submitted after down payment is verified and must not exceed remaining balance.
- Returns are recorded per unit. Rental becomes completed after all units are returned. Late penalties are calculated based on vehicle rate at return time; historical transaction rates are not yet stored.
- Payment emails use queue. In-app notifications are separate from email.

Detailed endpoint contracts, payloads, statuses, and response codes are available in [`docs/API.md`](./docs/API.md). Postman collection is in [`docs/Postman_Collection.json`](./docs/Postman_Collection.json); import then set `base_url` to `http://localhost:8000/api`. ERD diagram is in [`docs/ERD Skema Database.png`](./docs/ERD%20Skema%20Database.png). Additional features are documented in [`docs/FITUR_TAMBAHAN.md`](./docs/FITUR_TAMBAHAN.md).

## Project Structure

```text
rental-karsa-armada/
├── backend/
│   ├── app/                    # Controllers, models, requests, services, resources
│   ├── database/               # Migrations, factories, seeders
│   ├── routes/                 # API and web routes
│   └── tests/                  # Feature and unit tests
├── docs/                       # API, ERD, Postman collection, feature notes
├── frontend/
│   ├── public/images/           # Logo, hero images, vehicle images
│   └── src/
│       ├── api/                 # Axios clients and API services
│       ├── components/          # Shared and UI components
│       ├── context/             # Auth, cart, toast state
│       └── pages/               # Customer and admin pages
├── docker-compose.yml
└── README.md
```

## Testing and Build

Run backend tests:

```bash
cd backend
php artisan test
```

Build frontend for production:

```bash
cd frontend
npm run build
```

Build output is in `frontend/dist/`. Check frontend linting with `npm run lint` from the `frontend/` folder.

Production deployment runs on Vercel (frontend and API as separate projects) with a Neon PostgreSQL database; see the [Live Preview](#live-preview) section. Local production-like testing requires hosting configuration for frontend, backend, database, public storage, email/queue, API URL, and OAuth if used.

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the commit convention and the checks every pull request must pass. Do not commit `.env`, tokens, passwords, or service credentials.

## Security

See [SECURITY.md](./SECURITY.md) for reporting vulnerabilities privately. Known trade-off: the frontend stores the Sanctum API token in `localStorage`, which is readable by any script on the page; keep a strict CSP on the frontend host. A migration to `httpOnly` cookies with CSRF protection is a welcome contribution.

## License

This project is licensed under the [MIT License](./LICENSE).

---

<p align="center">
  <a href="https://github.com/idabagusweda">GitHub: idabagusweda</a>
</p>
