# Status Perbaikan (Remediation Log) — 12 Desember 2026

Seluruh temuan F01–F24 sudah diperbaiki. Dokumen ini mencatat apa yang diubah, bukti verifikasi, dan hal yang tetap menjadi keputusan bisnis.

## Ringkasan

| ID | Status | Perubahan utama |
| :--- | :--- | :--- |
| F01 | Selesai | Bukti bayar pindah ke disk privat + endpoint `GET /api/payments/{id}/proof` ber-otorisasi |
| F02 | Selesai | Error API selalu disanitasi; `expose_php=Off`; validasi `notes` max 2000 |
| F03 | Selesai | Rate limiter `login`, `register`, `password-reset`, `payment-submit`, `review-submit` |
| F04 | Selesai | Handover menolak bila sisa tagihan > Rp 1 |
| F05 | Selesai | Service `queue` + `scheduler` di docker-compose |
| F06 | Selesai | Seeder admin dari env, tanpa akun demo di produksi, port MySQL ke loopback, kredensial dev dirotasi |
| F07 | Selesai | `start_date` wajib `after_or_equal:today` |
| F08 | Selesai | Rekening/QRIS dari env; metode tanpa kanal disembunyikan |
| F09 | Selesai | Bcrypt dummy selalu dijalankan + pesan identik |
| F10 | Selesai | `config/cors.php` origin-spesifik + middleware `SecurityHeaders` |
| F11 | Selesai | `UserResource`; `id_card_number` masuk `$hidden` |
| F12 | Selesai | Settlement harus tepat sebesar sisa tagihan pokok |
| F13 | Selesai | DP ditolak tidak membatalkan rental; unggah ulang bisa |
| F14 | Selesai | `APP_TIMEZONE=Asia/Makassar`; invoice membaca `config('app.timezone')` |
| F15 | Selesai | `action_url` → `/rentals?rental={id}` + deep link & highlight di SPA |
| F16 | Selesai | Pagination 4 endpoint + migration index komposit |
| F17 | Selesai | Reset password end-to-end (API + 2 halaman SPA) |
| F18 | Selesai | Multi-device token; revoke semua hanya saat reset password |
| F18b | Selesai | `SANCTUM_EXPIRATION_MINUTES` + prune token kedaluwarsa |
| F19 | Selesai | Favicon benar, meta description/OG/Twitter, robots.txt, sitemap.xml |
| F20 | Selesai | `composer update` + `npm audit fix`: 0 advisory |
| F21 | Selesai | Route-level lazy loading + manualChunks; entry 823 kB → 351 kB |
| F22 | Selesai | `AuthService` & `generate_svgs.js` dihapus, log console dirapikan, migrate saat entrypoint |
| F23 | Selesai | Path kanonik didokumentasikan, alias ditandai deprecated |
| F24 | Selesai | Container berjalan sebagai non-root (`USER app` / `user:` compose) |

## Bukti Verifikasi

**Test suite backend** (termasuk 13 test baru):
```
94 passed (429 assertions)
```
File baru: `GoPublicHardeningTest.php` (rate limit, bukti privat, tanggal lampau, handover penuh, PII, header, error JSON) dan `PasswordResetTest.php`.

**Runtime (curl ke localhost:8000):**

| Uji | Hasil |
| :--- | :--- |
| 8x login salah | `422 422 422 422 422 429 429 429` |
| 8x register | `201 x5` lalu `429` |
| Checkout tanggal 2020 | `422 "Tanggal mulai sewa tidak boleh di masa lalu."` |
| `/api/does-not-exist` | `{"message":"Data yang diminta tidak ditemukan."}` (tanpa trace/path) |
| `/storage/payment-proofs/...` | `403` (file tidak ada di disk publik) |
| `GET /api/payments/7/proof` tanpa token | `401` |
| idem sebagai user lain | `403` |
| idem sebagai pemilik | `200 image/png` |
| Handover dengan DP 165rb dari 550rb | `422 "Sisa tagihan Rp 385.000..."` |
| Settlement 1.000 dari sisa 385.000 | `422 "Pelunasan harus sebesar sisa tagihan"` |
| Handover setelah lunas | `200 status active` |
| Login admin password lama | `422` (ditolak) |
| Login admin password baru | `200` |
| Forgot password email tak terdaftar | pesan identik dengan email terdaftar |
| Reset password | `200`, password lama ditolak, token lama mati |
| Header respons | `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; `X-Powered-By` hilang |
| CORS preflight `evil.example` | `Access-Control-Allow-Origin: http://localhost:5173` (bukan `*`) |
| Container | `uid=501` (bukan root) |
| Queue worker | memproses `PaymentStatusMail` yang mengendap |

**Dependency:** `composer audit` → *No security vulnerability advisories found*; `npm audit` → *0 vulnerabilities*.

**Static analysis:** `./scripts/semgrep-audit.sh` → *Findings: 0* (sebelumnya 3: Dockerfile root).

**Build frontend:** entry `351.23 kB` (gzip 109.65 kB), halaman admin terpisah sebagai chunk sendiri.

## Yang Masih Butuh Keputusan/Data Anda

1. **Rekening & QRIS asli** (F08): isi `frontend/.env` `VITE_BANK_1_BANK/NUMBER/HOLDER` dan `VITE_QRIS_IMAGE_URL`. Tanpa itu, opsi transfer/QRIS disembunyikan dan checkout hanya menampilkan Tunai.
2. **Kontak issuer invoice** (`backend/app/Services/InvoiceData.php`): masih `info@rentalkarsa.com` dan `+62 812 3456 7890`; ganti dengan kontak resmi.
3. **Kebijakan pelunasan**: saat ini handover **wajib lunas**. Bila bisnis ingin mengizinkan DP-only dengan pelunasan saat kembali, ubah guard di `RentalService::handover`.
4. **Transport email produksi**: set `MAIL_MAILER=smtp` + kredensial. Saat ini `log`, sehingga email hanya tercatat.
5. **Verifikasi email** (opsional, bagian F17): reset password sudah ada; verifikasi email pendaftaran manual belum diaktifkan karena mengubah alur onboarding.
6. **Database dev** masih berisi akun demo (`*.gmail.com`) dan data uji audit bertanda `AUDIT-`/`audit_*`. Produksi tidak akan membuatnya.

## Catatan Teknis

- `docker-compose.yml` menyediakan `user: "${LOCAL_UID:-501}:${LOCAL_GID:-20}"` untuk service yang memakai bind mount, karena image non-root tidak bisa menulis ke file milik host.
- Entrypoint menjalankan `php artisan migrate --force` (bisa dimatikan dengan `RUN_MIGRATIONS=false`).
- `vendor/` dimiliki uid host setelah upgrade; composer dijalankan sebagai root hanya saat update dependency, lalu kepemilikan dikembalikan.

## Bug yang Ditemukan Saat Verifikasi Sendiri

1. **`window.open` setelah `await`** (`frontend/src/utils/proof.js`): tab baru diblokir popup blocker. Diperbaiki dengan membuka tab sinkron lebih dulu, lalu mengisi blob; tab ditutup bila fetch gagal.
2. **`ValidationException` dianggap 500** (`backend/bootstrap/app.php`): error handler awal hanya mengenali `HttpExceptionInterface`, sehingga 422 menjadi 500. Diperbaiki dengan cabang eksplisit untuk `ValidationException`, `AuthenticationException`, `AuthorizationException`, dan `ModelNotFoundException`.
3. **Stack trace masih muncul dengan `APP_DEBUG=true`**: handler awal melewati sanitasi di luar produksi. Diperbaiki: API selalu disanitasi; halaman web memakai error page framework.
4. **`X-Powered-By` tetap ada**: ditambahkan oleh PHP di lapisan SAPI. Diperbaiki dengan `expose_php = Off` di `backend/php.ini`.
5. **Semgrep menandai Dockerfile sebagai root**: direktif `USER` berada setelah `ENTRYPOINT`. Diperbaiki dengan menaruh `USER app` sebelum `ENTRYPOINT`.
6. **Semgrep menandai literal bcrypt**: dummy hash konstan diganti dengan hash yang di-generate saat runtime (`self::$dummyHash ??= Hash::make(...)`).
7. **Pesan validasi berbahasa Inggris**: ditambahkan pesan Indonesia untuk reset password dan upload pembayaran.
8. **Vendor dimiliki root** setelah rebuild image (menghalangi `composer update` sebagai non-root): dijalankan sebagai root sekali, lalu `chown` dikembalikan ke uid host.

## Review Paralel

Review adversarial 4 dimensi (auth-security, payment-logic, frontend-integration, infra-seed) dijalankan sebagai workflow terpisah setelah perbaikan. Workflow ini tidak konvergen dalam batas waktu dan dihentikan; seluruh verifikasi pada dokumen ini berasal dari test suite, uji HTTP nyata, Semgrep, dan pembacaan kode manual — bukan dari workflow tersebut.
