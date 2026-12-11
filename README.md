<p align="center">
  <img src="./frontend/public/images/logo/rental-karsa-logo.png" alt="Rental Karsa" width="280" />
</p>

<h1 align="center">Rental Karsa</h1>

<p align="center">
  Aplikasi web penyewaan dan pengelolaan armada kendaraan dengan katalog publik, checkout multi-unit, pembayaran, serta dashboard admin.
</p>

<p align="center">
  <a href="https://github.com/idabagusweda/rental-karsa-armada">Repositori GitHub</a>
  &nbsp;·&nbsp;
  <a href="./docs/API.md">Dokumentasi API</a>
</p>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=20232A" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="Laravel" src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white" />
  <img alt="PHP" src="https://img.shields.io/badge/PHP-8.3%2B-777BB4?logo=php&logoColor=white" />
  <img alt="MySQL" src="https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white" />
</p>

---

## Ringkasan

Rental Karsa adalah aplikasi rental kendaraan dengan arsitektur monorepo dan frontend React yang berkomunikasi dengan backend Laravel REST API. Pelanggan dapat mencari kendaraan, mengatur tanggal dan add-on, membuat satu transaksi untuk beberapa unit, mengirim pembayaran, mengunduh invoice, dan melihat notifikasi. Admin mengelola kendaraan, kategori, add-on, pembayaran, serah terima, dan pengembalian.

Checkout dan pembayaran dihitung serta divalidasi di server. Laravel Sanctum melindungi endpoint pengguna; middleware admin membatasi endpoint pengelolaan.

## Fitur

### Pelanggan

- **Akun:** Registrasi dan login email/password; login Google tersedia bila OAuth dikonfigurasi.
- **Katalog:** Cari dan filter kendaraan, lihat detail, ulasan, serta tanggal yang sudah dipesan.
- **Keranjang dan checkout:** Pesan beberapa kendaraan dalam satu rental, dengan tanggal dan add-on per unit.
- **Pembayaran:** Ajukan DP, pelunasan, atau pembayaran denda dengan bukti transfer; pembayaran tunai tidak memerlukan bukti.
- **Riwayat rental:** Lihat status dan rincian transaksi, batalkan rental yang masih pending, serta unduh invoice PDF.
- **Ulasan dan notifikasi:** Beri rating untuk unit yang disewa dan kelola notifikasi dalam aplikasi.

### Admin

- Kelola kendaraan, kategori, dan master add-on.
- Verifikasi atau tolak pembayaran.
- Catat serah terima kendaraan dan pengembalian parsial.
- Lihat laporan pengembalian serta denda.
- Pantau ringkasan melalui dashboard.

## Teknologi

| Area | Teknologi |
| --- | --- |
| Frontend | React 19, Vite 6, JavaScript |
| UI dan styling | Tailwind CSS 4, Radix UI, Lucide React |
| Routing dan HTTP | React Router 7, Axios |
| Backend API | Laravel 13, PHP 8.3+, Laravel Sanctum |
| Database | MySQL 8 untuk Docker; SQLite atau MySQL untuk pengembangan manual |
| OAuth | Laravel Socialite, Google OAuth opsional |
| Invoice | barryvdh/laravel-dompdf |
| Email | Laravel Mail dan queue; mailer lokal menulis ke log |
| Container | Docker Compose |

## Mulai

### Prasyarat

- Git
- Docker Desktop dan Docker Compose plugin untuk cara Docker; atau PHP 8.3+, Composer, Node.js, npm, dan SQLite/MySQL untuk cara manual.
- Google OAuth hanya diperlukan bila login Google hendak dipakai.

### 1. Clone repositori

```bash
git clone https://github.com/idabagusweda/rental-karsa-armada.git
cd rental-karsa-armada
```

### 2. Jalankan dengan Docker Compose

Salin file environment backend dan frontend:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Compose mengatur kredensial MySQL untuk service backend. Nilai database lokal ada di `docker-compose.yml`: database `rental_karsa_db`, user `rental_karsa_user`, password `secret`. Jangan gunakan kredensial contoh ini untuk lingkungan publik.

```bash
docker compose up -d --build
docker compose exec backend php artisan migrate --seed
```

Seed data mencakup akun demo dan data katalog. Akses:

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend: [http://localhost:8000](http://localhost:8000)
- API: [http://localhost:8000/api](http://localhost:8000/api)
- MySQL: `localhost:3306`

Perintah Docker yang berguna:

```bash
docker compose logs -f
docker compose exec backend php artisan queue:work
docker compose down
```

`docker compose down` mempertahankan volume database. Hindari `docker compose down -v` kecuali memang ingin menghapus data lokal.

### 3. Jalankan tanpa Docker

#### Backend

```bash
cd backend
cp .env.example .env
composer install
php artisan key:generate
touch database/database.sqlite
```

Pastikan `.env` menggunakan SQLite:

```env
DB_CONNECTION=sqlite
```

Migrasikan, isi data demo, lalu jalankan server:

```bash
php artisan migrate --seed
php artisan serve
```

Backend berjalan di `http://localhost:8000`. Untuk MySQL, ubah `DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, dan `DB_PASSWORD` sesuai server lokal.

#### Frontend

Di terminal terpisah:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Vite berjalan di `http://localhost:5173`. `VITE_API_URL` harus menunjuk ke origin backend, default `http://localhost:8000`.

## Environment

### Backend (`backend/.env`)

Mulai dari `backend/.env.example`. `APP_KEY` perlu dibuat dengan `php artisan key:generate`.

| Variabel | Keterangan |
| --- | --- |
| `APP_URL` | URL backend, default `http://localhost:8000`. |
| `DB_CONNECTION` | `sqlite` untuk setup manual bawaan; Compose menyuntikkan `mysql`. |
| `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD` | Koneksi MySQL bila digunakan. |
| `FRONTEND_URL` | Origin frontend untuk redirect OAuth, default `http://localhost:5173`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Kredensial Google OAuth; opsional. Callback default `${APP_URL}/auth/google/callback`. |
| `MAIL_MAILER` | Default `log`; email lokal masuk log, bukan inbox. Atur SMTP untuk pengiriman sungguhan. |

Untuk OAuth Google, daftarkan callback yang sama dengan `GOOGLE_REDIRECT_URI` di Google Cloud Console. Isi credential pada `.env` backend, lalu jalankan `php artisan config:clear` setelah perubahan konfigurasi.

Untuk email SMTP, isi `MAIL_MAILER=smtp`, `MAIL_SCHEME`, `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM_ADDRESS`, dan `MAIL_FROM_NAME`. Email status pembayaran memakai queue, jadi jalankan worker:

```bash
php artisan queue:work
```

Di Docker, jalankan `docker compose exec backend php artisan queue:work`.

### Frontend (`frontend/.env`)

| Variabel | Keterangan |
| --- | --- |
| `VITE_API_URL` | URL backend API origin, default `http://localhost:8000`. |
| `VITE_USE_MOCK` | Disediakan di template environment; fitur mock belum digunakan aplikasi. |

> Variabel `VITE_` ikut masuk bundle browser. Jangan simpan secret di environment frontend. Jangan commit file `.env`.

## Akun Demo

Seeder lokal membuat akun berikut dengan password `password123`:

| Peran | Email |
| --- | --- |
| Admin | `admin@rental.com` |
| Customer | `budi@gmail.com` |
| Customer | `siti@gmail.com` |

Akun ini hanya untuk development/demo lokal. Ganti atau hapus kredensial demo sebelum deployment; jangan gunakan password contoh pada sistem publik.

## Logika Bisnis

- Checkout menerima beberapa kendaraan di satu rental dan dijalankan dalam transaksi database.
- Kendaraan yang sama tidak dapat dipesan pada rentang yang bentrok dengan rental aktif atau pending. Tanggal mulai dan selesai yang sama dihitung satu hari.
- Harga kendaraan dan add-on dihitung ulang server; nominal dari klien tidak dipercaya. Add-on dapat bertarif per hari atau sekali bayar.
- DP minimum 30% dari total rental. Pelunasan hanya dapat diajukan setelah DP diverifikasi dan tidak boleh melebihi sisa tagihan.
- Pengembalian dicatat per unit. Rental menjadi completed setelah seluruh unit dikembalikan. Denda keterlambatan dihitung berdasarkan tarif kendaraan saat pengembalian; tarif historis transaksi belum disimpan.
- Email pembayaran masuk queue. Notifikasi dalam aplikasi terpisah dari email.

Detail kontrak endpoint, payload, status, dan kode respons tersedia di [`docs/API.md`](./docs/API.md). Koleksi Postman ada di [`docs/Postman_Collection.json`](./docs/Postman_Collection.json); impor lalu set `base_url` ke `http://localhost:8000/api`. Diagram ERD ada di [`docs/ERD Skema Database.png`](./docs/ERD%20Skema%20Database.png). Fitur tambahan dijelaskan di [`docs/FITUR_TAMBAHAN.md`](./docs/FITUR_TAMBAHAN.md).

## Struktur Proyek

```text
rental-karsa-armada/
├── backend/
│   ├── app/                    # Controllers, models, requests, services, resources
│   ├── database/               # Migrations, factories, seeders
│   ├── routes/                 # API dan web routes
│   └── tests/                  # Feature dan unit tests
├── docs/                       # API, ERD, Postman collection, catatan fitur
├── frontend/
│   ├── public/images/           # Logo, gambar hero, gambar kendaraan
│   └── src/
│       ├── api/                 # Axios clients dan service API
│       ├── components/          # Komponen bersama dan UI
│       ├── context/             # Auth, cart, toast state
│       └── pages/               # Halaman customer dan admin
├── docker-compose.yml
└── README.md
```

## Pengujian dan Build

Jalankan test backend:

```bash
cd backend
php artisan test
```

Build frontend untuk produksi:

```bash
cd frontend
npm run build
```

Hasil build ada di `frontend/dist/`. Cek lint frontend dengan `npm run lint` dari folder `frontend/`. Deployment produksi perlu konfigurasi hosting untuk frontend, backend, database, storage publik, email/queue, URL API, dan OAuth bila digunakan; repositori ini tidak menetapkan live demo.

## Kontribusi

1. Buat branch fitur atau perbaikan, misalnya `feat/vehicle-filter` atau `fix/checkout-validation`.
2. Buat perubahan dan jalankan test/build yang relevan.
3. Buka Pull Request ke branch `main` dengan ringkasan dan hasil verifikasi.

Jangan commit `.env`, token, password, atau credential layanan. Perbarui dokumentasi API/README saat konfigurasi atau perilaku aplikasi berubah.

---

<p align="center">
  <a href="https://github.com/idabagusweda">GitHub: idabagusweda</a>
</p>
