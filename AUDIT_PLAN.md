# Rencana Audit Go-Public: Rental Karsa

## Context

Aplikasi rental kendaraan (React 19 + Vite, Laravel 13 + Sanctum, MySQL 8, Docker Compose) akan di-audit menyeluruh sebelum go-public. Fokus: celah keamanan, bug API, mismatch logika frontend/backend, dan kesiapan produksi. Tahap ini hanya menyusun rencana. Setelah disetujui, audit dieksekusi dan hasilnya dilaporkan berperingkat Critical/High/Medium/Low.

## 1. Tools & Skills (sudah diverifikasi)

| Tool | Status | Pemakaian |
| --- | --- | --- |
| Claude Code (read/grep/edit) | Ada | Code review statis menyeluruh |
| Bash + git | Ada | Scan file, git history, diff |
| Docker + Compose v5.8.1 | Ada | Container backend/db/frontend sudah jalan 10 jam |
| Node 22 + npm | Ada | `npm audit`, `npm run build` |
| Context7 MCP | Ada | Verifikasi praktik Laravel 13/Sanctum/React terkini |
| WebFetch/WebSearch | Ada (deferred) | Cek CVE dependency |
| PHP/Composer di host | Tidak ada | Semua perintah PHP lewat container `backend` |
| Playwright / browser automation | Tidak ada | Diganti uji HTTP nyata + PHPUnit |
| Scanner komersial (Burp, Snyk, Semgrep) | Tidak ada | Diganti `composer audit` + `npm audit` + grep manual |

Skill terkait: `security-review`, `code-review`, Context7 untuk dok Laravel/Sanctum.

**Batasan yang perlu Anda ketahui:**
1. Tanpa browser automation: pengujian di level API (request HTTP nyata ke `localhost:8000`) dan test suite PHPUnit, bukan klik UI.
2. Tanpa akses server produksi/domain/SSL: rekomendasi deployment hanya berupa checklist.
3. `backend/.env` lokal masih `APP_DEBUG=true` dan `MAIL_MAILER=log`; akan ditandai sebagai temuan, tidak diubah saat audit.

## 2. Arsitektur Terpetakan

- `frontend/`: React 19, Vite 6, Tailwind 4, React Router 7, Axios. Token Sanctum di localStorage. Rute publik (Home, Catalog, VehicleDetail), protected (Cart, Checkout, OrderHistory), admin (Dashboard, Vehicles, Payments, Handover, Returns, Addons).
- `backend/`: Laravel 13 API, Sanctum bearer token, middleware `is_admin` untuk `/api/admin/*`, Google OAuth via Socialite dengan one-time code exchange (token tidak di URL), invoice PDF dompdf, notifikasi database + email.
- `docker-compose.yml`: MySQL 8, backend `artisan serve` (4 worker), frontend Vite dev server. Semua masih profil development.
- Domain data: Category, Vehicle, Rental, RentalItem, RentalAddon, Payment, Return, Review, Addon, Notification.
- Respons API tidak seragam: `{data}`, `{rentals}`, `{user, token}`. Ini titik rawan mismatch dengan frontend.

## 3. Checklist Audit

### Pilar 1 Keamanan
- Secrets: hardcoded key/password, `.env` tidak ter-track, seeder `admin@rental.com / password123`, password MySQL `secret` di compose.
- AuthN: user enumeration, kompleksitas password, Google OAuth (state, `email_verified`, account linking), lifecycle token (hapus semua token tiap login), logout.
- AuthZ/IDOR: `rentals.show`, `invoice`, `notifications/{id}`, scoping `user_id`, admin middleware, endpoint update vs store.
- Input: XSS pada `notes`, `comment`, `damage_notes`, `rejection_reason`; SQL injection (`whereRaw`, `DB::raw`); upload `payment_proof` (MIME vs ekstensi, size, path traversal, public disk).
- CORS: `config/cors.php` tidak ada, memakai default framework. Verifikasi untuk SPA cross-origin.
- Rate limit: hanya `/auth/google/exchange` di-throttle. Login, register, reviews tanpa throttle.
- Headers keamanan: HSTS, X-Frame-Options, CSP, X-Content-Type-Options.
- Dependency: `composer audit`, `npm audit`, cek versi Laravel 13/Vite 6.
- Session/cookie: `SESSION_ENCRYPT=false`, `SESSION_DOMAIN=null`, `SANCTUM_STATEFUL_DOMAINS`.

### Pilar 2 Bug API & Integrasi
- Mismatch envelope respons: petakan tiap `client.*` di frontend (adminService, vehicleService, addonService, notificationService) ke route + Resource backend.
- Tipe data: `daily_rate` integer vs `grand_total` decimal, `reviews_avg_rating` null, amount float vs format rupiah.
- Null handling: `vehicle?->name`, relasi `user`, `addonCatalog` kosong.
- Error handling: 401 interceptor, 403, 422 `parseCheckoutErrors` mapping index ke cart, 500 generik, absennya axios timeout di `client.js`.
- Kebocoran stack trace: `APP_DEBUG=true` dan default exception renderer.
- Multipart upload: nama field, override `Content-Type` di adminService.

### Pilar 3 Mismatch Logika & Edge Case
- Harga: frontend `Math.ceil(grandTotal * 0.3)` vs backend `dp_min_percent` 30% dengan toleransi `eps=1.0`. Cek pembulatan.
- Durasi: `diffInDays` frontend vs `Carbon::diffInDays` backend, aturan same-day = 1 hari.
- Race/double submit: `submitGuardRef` (ref, cek perilaku StrictMode), cek overlap booking dengan `lockForUpdate`, `generateBookingCode` check-then-insert bisa duplikat, verify payment, handover.
- Stale state: `pending_payment`, `token`, `rental_karsa_cart_errors` di localStorage, recovery setelah refresh.
- Memory leak: `setInterval` NotificationDropdown 30 detik dan AuthLayout slideshow, cleanup, revoke object URL.
- Edge case: cart kosong, start=end, tanggal mundur, add-on dinonaktifkan admin saat barang di keranjang, kendaraan dihapus/maintenance, bukti >5MB atau tipe salah, review ganda, cancel rental yang sudah dibayar, `damage_fine` nol/negatif.
- Karakter spesial: nama/kutip/emoji di PDF invoice, newline di `notes`.

### Pilar 4 Production Readiness
- Debug remnants: 20 pemakaian `console.*` di frontend, `VITE_USE_MOCK` tak terpakai.
- Dead code: `AuthService` duplikat logika AuthController, `generate_svgs.js` di root, seeder user palsu.
- Env: `APP_DEBUG`, `APP_ENV`, `MAIL_MAILER`, `FRONTEND_URL`, `GOOGLE_*`, `SANCTUM_STATEFUL_DOMAINS`, `VITE_API_URL`, plus contoh `.env.production`.
- Performa: pagination absen di `admin/payments`, `admin/rentals`, `rentals` index; index DB untuk `rental_items(vehicle_id,status,start_date,end_date)` dan `payments(rental_id,status)`; ukuran bundle frontend.
- Deployment: `artisan serve` + Vite dev server + port MySQL terbuka + password `secret`. Butuh profil produksi (nginx/octane, static build, backup volume).
- SEO: `index.html` hanya `<title>`, tanpa meta description, OG tags, robots.txt, sitemap. SPA tanpa SSR dicatat sebagai batasan.
- Error page: frontend 404 ada, backend JSON error untuk `api/*` sudah diset via `shouldRenderJsonWhen`.
- Test suite: jalankan `php artisan test` sebagai baseline.
- Logging: `LOG_LEVEL=debug`, single channel tanpa rotasi.

## 4. Format Laporan

```
[SEVERITY] Judul
- Lokasi: file:line
- Bukti: cuplikan kode atau langkah reproduksi
- Dampak: risiko keamanan/bisnis
- Rekomendasi: perbaikan konkret
```

Severity: **Critical** (exploitable langsung: IDOR, auth bypass, secret bocor), **High** (kelemahan serius atau kerugian transaksi: DP salah, double booking, pembayaran terlewati), **Medium** (defense-in-depth, UX mismatch), **Low** (kebersihan kode, dead code, SEO).

Output akhir: `AUDIT_REPORT.md` di root, diurutkan severity, dengan ringkasan eksekutif dan hitungan per tingkat.

## 5. Verifikasi E2E

1. Baseline test: `docker compose exec backend php artisan test`.
2. Dependency: `docker compose exec backend composer audit`, `npm audit` di `frontend/`.
3. Uji API nyata ke `localhost:8000`: register, login, checkout, payment, cancel, plus skenario IDOR (akses rental milik user lain) dan admin guard (customer menembak endpoint admin).
4. `npm run build` di `frontend/`, catat keberhasilan dan ukuran bundle.
5. Setiap temuan diverifikasi silang ke kedua sisi kode sebelum masuk laporan. Temuan yang tidak terbukti dibuang.

## 6. Batasan Tahap

- Tanpa perubahan kode saat audit, hanya laporan.
- Keputusan bisnis (policy password, threshold rate limit, payment gateway) dilaporkan sebagai rekomendasi.
- Cakupan: black-box API + white-box statis, bukan pentest menyeluruh.
