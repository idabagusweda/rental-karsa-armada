# Audit Keamanan & Kesiapan Go-Public: Rental Karsa

**Tanggal audit:** 12 Desember 2026
**Lingkup:** Backend Laravel 13.43.0 (PHP 8.4.28), frontend React 19 + Vite 6.4.3, MySQL 8.0, Docker Compose
**Metode:** Review kode statis (6 dimensi) + pengujian HTTP nyata ke `localhost:8000` + test suite + dependency audit
**Auditor:** Lucif (Principal Security Engineer / Lead Architect / QA Auditor)

---

## Ringkasan Eksekutif

Arsitektur keamanan inti proyek ini **lebih baik dari yang saya perkirakan**: semua endpoint milik user sudah di-scope dengan benar (IDOR rental, invoice, notifikasi, review, payment terbukti tertutup), middleware admin tidak bisa dilewati, upload bukti bayar tervalidasi, kalkulasi harga sepenuhnya server-side, dan race condition booking/pembayaran tertangani oleh `lockForUpdate`. Test suite 80 test lulus.

Yang membuat proyek ini **belum siap go-public** bukan celah kode yang rumit, tetapi **konfigurasi deployment dan alur bisnis yang belum ditutup**:

1. **Bukti transfer customer bisa dibaca siapa pun yang tahu URL** tanpa login.
2. **`APP_DEBUG=true`** membocorkan path server dan SQL mentah ke publik.
3. **Tidak ada rate limiting** di login/register (30 percobaan login beruntun, 15 registrasi massal, semua lolos).
4. **Kendaraan bisa diserahkan (handover) walau baru DP 30%**, pelunasan tidak pernah menjadi syarat.
5. **Email pembayaran tidak pernah terkirim** karena tidak ada queue worker.
6. **Kredensial admin default `admin@rental.com / password123`** masih aktif dan lolos login.
7. **Nomor rekening di halaman pembayaran masih dummy** ("1234 5678 90"), QRIS hanya kotak placeholder.
8. **Tanggal sewa di masa lalu (2020) diterima** dan membuat booking.

Jumlah temuan: **2 Critical, 6 High, 12 Medium, 5 Low** (total 25; lihat tabel di bawah).

### Tabel Temuan

| ID | Severity | Temuan |
| --- | --- | --- |
| F01 | Critical | Bukti transfer dapat diakses publik tanpa autentikasi |
| F02 | Critical | `APP_DEBUG=true` membocorkan stack trace dan SQL lengkap |
| F03 | High | Tidak ada rate limiting pada login dan register |
| F04 | High | Pelunasan tidak disyaratkan sebelum handover |
| F05 | High | Queue worker tidak ada, email pembayaran tidak terkirim |
| F06 | High | Kredensial admin default dan MySQL password lemah |
| F07 | High | Tanggal sewa di masa lalu diterima |
| F08 | High | Rekening bank dan QRIS masih placeholder palsu |
| F09 | Medium | Enumerasi user via timing attack pada login |
| F10 | Medium | CORS wildcard dan security header tidak ada |
| F11 | Medium | NIK KTP dikembalikan mentah di respons auth |
| F12 | Medium | Settlement parsial diterima, rental bisa aktif tanpa lunas |
| F13 | Medium | DP ditolak membuat rental cancelled, customer tidak bisa unggah ulang |
| F14 | Medium | Timezone bisnis tidak konsisten antara validasi dan invoice |
| F15 | Medium | Notifikasi `action_url` menunjuk route frontend yang tidak ada |
| F16 | Medium | List tanpa pagination dan index DB tidak mendukung |
| F17 | Medium | Tidak ada reset password dan verifikasi email |
| F18 | Medium | Single-session token mematikan sesi lain tanpa peringatan |
| F18b | Medium | Token API tidak pernah kedaluwarsa |
| F19 | Low | Favicon rusak, referensi aset hilang, SEO minim |
| F20 | Low | Dependency rentan: 29 advisory backend (4 high), 5 high frontend |
| F21 | Low | Bundle frontend satu chunk 823 kB tanpa code splitting |
| F22 | Low | Dead code dan sisa konfigurasi development |
| F23 | Low | Permukaan API ganda (alias route checkout/cancel) |
| F24 | Medium | Container backend dan frontend berjalan sebagai root |

---

## Detail Temuan

### F01: Bukti transfer dapat diakses publik tanpa autentikasi
**Severity: Critical**

**Lokasi:** [backend/app/Services/PaymentService.php:44](backend/app/Services/PaymentService.php#L44), [backend/app/Http/Resources/PaymentResource.php:19](backend/app/Http/Resources/PaymentResource.php#L19), [backend/config/filesystems.php:41](backend/config/filesystems.php#L41)

**Bukti:** Upload bukti bayar valid menghasilkan `proof_url: http://localhost:8000/storage/payment-proofs/SD8VLLyMDH3F2SrGibGeUa6yM6NuWv8eUttfwvpa.png`. Request tanpa header Authorization:

```
curl -o /dev/null -w "%{http_code} %{content_type}" <proof_url>
→ 200 image/png
```

Juga terbuka untuk user lain (token B mendapat 200).

**Dampak:** Bukti transfer berisi nama pemilik rekening, nomor rekening, nominal, dan kadang nama bank. Siapa pun yang mendapat atau menebak URL (terkirim lewat notifikasi, email, atau log proxy) dapat membacanya. Ini kebocoran data pribadi dan keuangan customer.

**Rekomendasi:** Pindahkan ke disk `local` (privat) dan sajikan lewat endpoint ber-autoritas, mis. `GET /api/payments/{id}/proof` yang memeriksa `rental.user_id === auth()->id()` atau role admin. Jangan pernah membangun URL publik langsung dari path storage. Sebagai langkah instan, pindahkan direktori `payment-proofs` keluar dari `public/storage`.

---

### F02: `APP_DEBUG=true` membocorkan stack trace dan SQL lengkap
**Severity: Critical**

**Lokasi:** [backend/.env.example:6](backend/.env.example#L6), [docker-compose.yml:33](docker-compose.yml#L33), [backend/bootstrap/app.php:20](backend/bootstrap/app.php#L20)

**Bukti:** `GET /api/does-not-exist` mengembalikan:

```json
{
  "message": "The route api/does-not-exist could not be found.",
  "exception": "Symfony\\Component\\HttpKernel\\Exception\\NotFoundHttpException",
  "file": "/var/www/html/vendor/laravel/framework/src/Illuminate/Routing/AbstractRouteCollection.php",
  "line": 44,
  "trace": [ ... ]
}
```

`POST /api/rentals/checkout` dengan `notes` 100.000 karakter mengembalikan:

```
SQLSTATE[22001]: ... (Connection: mysql, Host: database, Port: 3306, Database: rental_karsa_db, SQL: insert into `rentals` (...) values (...))
```

**Dampak:** Penyerang mendapat peta internal: path server, versi framework dari stack, nama host/port/database, bahkan potongan data. Mempermudah eksploitasi lanjutan. Tidak ada sanitasi error di level aplikasi.

**Rekomendasi:** Set `APP_DEBUG=false` di semua environment non-lokal (docker-compose produksi, `.env.production.example`), `APP_ENV=production`, `LOG_LEVEL=warning`. Tambahkan `withExceptions` yang merender pesan generik untuk produksi. Tambahkan validasi `notes` `max:2000` agar input besar tidak memicu 500 (lihat F16).

---

### F03: Tidak ada rate limiting pada login dan register
**Severity: High**

**Lokasi:** [backend/routes/api.php:22-31](backend/routes/api.php#L22-L31)

**Bukti:** Route `login` dan `register` hanya memakai middleware `api` (dikonfirmasi `php artisan route:list`/`getRoutes()`). 30 percobaan login dengan password salah semuanya `422`, tanpa `429`. 15 registrasi bebas berturut-turut semuanya `201`, dan 15 baris user benar-benar tercipta di database.

**Dampak:** Brute-force kredensial tidak dibatasi. Registrasi massal bisa membanjiri database, mengirim notifikasi "selamat datang", dan menyalahgunakan kuota email.

**Rekomendasi:** Tambahkan `throttle:login` dan `throttle:register` dengan named limiter di `AppServiceProvider`, mis. 5 percobaan/menit per email+IP untuk login, 10/menit per IP untuk register. Tambahkan juga throttle pada `POST /api/reviews` dan `POST /api/payments`.

---

### F04: Pelunasan tidak disyaratkan sebelum handover
**Severity: High**

**Lokasi:** [backend/app/Services/RentalService.php:250-300](backend/app/Services/RentalService.php#L250-L300)

**Bukti:** Rental dibuat dengan `grand_total` 1.000.000. DP 300.000 diverifikasi admin. Handover dipanggil:

```
PUT /api/admin/rentals/6/handover
→ {"message":"Kendaraan berhasil diserahkan kepada customer.","rental":{"status":"active"}}
```

Tidak ada pengecekan sisa tagihan atau status settlement.

**Dampak:** Kendaraan keluar dari garasi dengan hanya 30% dibayar. Sisa 70% menjadi piutang tanpa jaminan; sistem tidak memblokir handover. Untuk bisnis rental, ini kerugian langsung.

**Rekomendasi:** Di `handover`, hitung `grand_total - sum(verified dp + verified settlement)`. Tolak handover bila `> 0`, kecuali ada flag kebijakan eksplisit (mis. "boleh handover dengan DP, settlement saat kembali"). Bila kebijakan bisnis mengizinkan DP-only, dokumentasikan dan tampilkan sisa tagihan di UI admin sebagai peringatan wajib.

---

### F05: Queue worker tidak ada, email pembayaran tidak terkirim
**Severity: High**

**Lokasi:** [backend/app/Mail/PaymentStatusMail.php:14](backend/app/Mail/PaymentStatusMail.php#L14), [docker-compose.yml](docker-compose.yml), [backend/routes/console.php](backend/routes/console.php)

**Bukti:** `PaymentStatusMail implements ShouldQueue`; `config('queue.default')` = `database`; `config('mail.default')` = `log`. `docker-compose.yml` tidak punya service `queue:work`. `routes/console.php` hanya berisi `inspire`. Tabel `jobs` berisi 2 job `App\\Mail\\PaymentStatusMail` yang mengendap, `failed_jobs` 0.

**Dampak:** Customer tidak pernah menerima email status pembayaran. Tabel `jobs` tumbuh tanpa batas. Notifikasi database tetap masuk, tapi janji "email bukti pemberitahuan" di template tidak terpenuhi.

**Rekomendasi:** Tambahkan service worker di compose: `command: php artisan queue:work --tries=3 --timeout=90`, plus scheduler `php artisan schedule:work` bila ada task terjadwal. Set `MAIL_MAILER=smtp` (atau provider transaksional) di produksi. Tambahkan monitoring jumlah job tertunda.

---

### F06: Kredensial admin default dan MySQL password lemah
**Severity: High**

**Lokasi:** [backend/database/seeders/UserSeeder.php:16](backend/database/seeders/UserSeeder.php#L16), [docker-compose.yml:11-15](docker-compose.yml#L11-L15)

**Bukti:** `admin@rental.com` / `password123` lolos login dan mengembalikan token admin. Lima customer juga memakai `password123`. Compose memakai `MYSQL_ROOT_PASSWORD: secret`, `MYSQL_PASSWORD: secret`, dan mempublikasikan `3306:3306` ke host.

**Dampak:** Siapa pun yang tahu kredensial default mendapat akses admin penuh (verifikasi pembayaran, handover, hapus kendaraan). Database terbuka di port 3306 bisa diakses langsung dari jaringan host.

**Rekomendasi:** Seeder produksi harus membuat admin dengan password acak yang dicetak sekali atau dibaca dari env (`ADMIN_EMAIL`, `ADMIN_PASSWORD`), dan tidak pernah membuat customer contoh. Hapus pemetaan port 3306 di compose produksi. Gunakan secrets Docker/`env_file` untuk password DB.

---

### F07: Tanggal sewa di masa lalu diterima
**Severity: High**

**Lokasi:** [backend/app/Http/Requests/Rental/StoreRentalRequest.php:20-30](backend/app/Http/Requests/Rental/StoreRentalRequest.php#L20-L30)

**Bukti:**

```
POST /api/rentals/checkout {"items":[{"vehicle_id":3,"start_date":"2020-01-01","end_date":"2020-01-03"}]}
→ 201 {"status":"pending","grand_total":700000.00}
```

Tidak ada aturan `after_or_equal:today`.

**Dampak:** Booking mundur mengotori laporan, memblokir ketersediaan historis, dan bisa dipakai untuk menyusun data palsu. Customer juga bisa tidak sengaja membuat pesanan tidak valid.

**Rekomendasi:** Tambahkan `'start_date' => ['required','date','after_or_equal:today']`. Beri pesan galat berbahasa Indonesia. Pastikan perbandingan memakai timezone bisnis (lihat F14).

---

### F08: Rekening bank dan QRIS masih placeholder palsu
**Severity: High**

**Lokasi:** [frontend/src/data/bankAccounts.js](frontend/src/data/bankAccounts.js), [frontend/src/pages/Checkout.jsx:509-535](frontend/src/pages/Checkout.jsx#L509-L535), [backend/app/Services/InvoiceData.php:21](backend/app/Services/InvoiceData.php#L21)

**Bukti:** `BANK_ACCOUNTS` berisi `1234 5678 90`, `098 765 4321`, `1122 3344 55` atas nama "PT Rental Karsa Indonesia". Blok QRIS hanya empat kotak `div` putih dengan opacity 25%, tidak ada gambar QR. `InvoiceData` memakai email `info@rentalkarsa.com` dan telepon `+62 812 3456 7890` yang belum tentu aktif.

**Dampak:** Customer yang memilih transfer akan mentransfer uang ke nomor rekening yang salah, atau mengira QRIS berfungsi padahal tidak ada. Ini kerugian finansial langsung dan kehilangan kepercayaan pada hari pertama go-live.

**Rekomendasi:** Ini blocker rilis, bukan sekadar temuan kode. Isi `BANK_ACCOUNTS` dengan rekening perusahaan yang benar, sediakan file QRIS asli (atau sembunyikan opsi QRIS sampai siap), dan verifikasi kontak issuer di `InvoiceData`. Idealnya rekening dikelola lewat admin panel/env, bukan hardcode di frontend supaya tidak perlu rebuild untuk mengubahnya.

---

### F09: Enumerasi user via timing attack pada login
**Severity: Medium**

**Lokasi:** [backend/app/Http/Controllers/Api/AuthController.php:45-53](backend/app/Http/Controllers/Api/AuthController.php#L45-L53)

**Bukti:** Pesan galat identik untuk email yang ada dan tidak ada, tetapi waktu respons berbeda:

```
email ada,          password salah → 0.249s
email tidak ada,    password salah → 0.009s
```

Selisih berasal dari `Hash::check` yang hanya berjalan bila user ditemukan.

**Dampak:** Penyerang dapat menyusun daftar email terdaftar, lalu memfokuskannya untuk credential stuffing. Dikombinasikan dengan F03 (tanpa rate limit), enumerasi menjadi murah.

**Rekomendasi:** Selalu jalankan `Hash::check` terhadap dummy hash saat user tidak ditemukan, atau gunakan `Auth::attempt` yang menormalkan waktu. Tambahkan rate limit (F03) sebagai lapisan kedua.

---

### F10: CORS wildcard dan security header tidak ada
**Severity: Medium**

**Lokasi:** `backend/config/` (tidak ada `cors.php`), [backend/bootstrap/app.php](backend/bootstrap/app.php)

**Bukti:** Config efektif `cors.allowed_origins = ["*"]` (vendor default karena tidak ada override). Preflight dari `Origin: https://evil.example` mengembalikan `Access-Control-Allow-Origin: *`. Tidak ada `Strict-Transport-Security`, `X-Frame-Options`, `X-Content-Type-Options`, atau `Content-Security-Policy` pada respons. `X-Powered-By: PHP/8.4.28` terekspos.

**Dampak:** Situs lain bisa memanggil API dari browser korban. Karena auth memakai Bearer token (bukan cookie), dampak CORS wildcard lebih terbatas daripada berbasis cookie, tetapi tetap membuka permukaan untuk eksploitasi berbasis browser. Header yang hilang memperbesar risiko clickjacking dan MIME sniffing.

**Rekomendasi:** Buat `config/cors.php` dengan `allowed_origins` berisi domain produksi saja, `allowed_methods` minimal, dan `supports_credentials=false`. Tambahkan middleware header keamanan (HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, CSP dasar). Matikan `expose_php` di PHP-FPM/produksi.

---

### F11: NIK KTP dikembalikan mentah di respons auth
**Severity: Medium**

**Lokasi:** [backend/app/Http/Controllers/Api/AuthController.php:100-107](backend/app/Http/Controllers/Api/AuthController.php#L100-L107), [backend/app/Models/User.php:18-26](backend/app/Models/User.php#L18-L26)

**Bukti:** Login `budi@gmail.com` mengembalikan:

```json
{"id":2,"name":"Budi Santoso","email":"budi@gmail.com","role":"customer","phone":"081234567890","id_card_number":"3501234567890001"}
```

`id_card_number` tidak ada di `$hidden`, dan `login`/`register`/`me` mengembalikan model User apa adanya.

**Dampak:** NIK dan nomor telepon dikirim ke client pada setiap login dan bisa terekspos lewat log proxy, cache, atau ekstensi browser. Untuk data pribadi sensitif, ini tidak perlu dan berisiko.

**Rekomendasi:** Buat `UserResource` eksplisit dan hanya kirim field yang dibutuhkan UI. Mask NIK (`3501********0001`) bila memang perlu ditampilkan. Bila NIK tidak dipakai sama sekali di UI, jangan kirim.

---

### F12: Settlement parsial diterima, rental bisa aktif tanpa lunas
**Severity: Medium**

**Lokasi:** [backend/app/Services/PaymentService.php:80-120](backend/app/Services/PaymentService.php#L80-L120)

**Bukti:** Rental dengan sisa tagihan 700.000 menerima settlement 1.000:

```
POST /api/payments {"rental_id":6,"payment_type":"settlement","amount":1000}
→ 201 {"status":"pending","amount":"1000.00"}
```

Aturan hanya memeriksa DP sudah terverifikasi dan tidak ada settlement pending; tidak mensyaratkan `amount === sisa`.

**Dampak:** Customer dapat melunasi 1.000 rupiah dan (jika admin memverifikasi) terlihat "sudah ada pelunasan". Dikombinasikan dengan F04, sistem tidak pernah memaksa pelunasan penuh.

**Rekomendasi:** Untuk `settlement`, wajibkan `amount === sisa tagihan` (dengan toleransi 0 atau ±1 untuk pembulatan). Bila ingin mendukung cicilan, ubah model data agar menyimpan status lunas per komponen, bukan mengandalkan tipe pembayaran.

---

### F13: DP ditolak membuat rental cancelled, customer tidak bisa unggah ulang
**Severity: Medium**

**Lokasi:** [backend/app/Services/PaymentService.php:150-175](backend/app/Services/PaymentService.php#L150-L175), [frontend/src/pages/OrderHistory.jsx:139](frontend/src/pages/OrderHistory.jsx#L139)

**Bukti:** Admin menolak DP rental 12 →

```
{"message":"Pembayaran berhasil ditolak.","payment_status":"rejected","rental_status":"cancelled"}
```

Customer mencoba mengirim ulang:

```
POST /api/payments → 422 "Rental yang sudah dibatalkan tidak dapat dibayar."
```

`getPrimaryAction` mengembalikan `null` untuk rental `cancelled`, jadi tombol unggah ulang tidak muncul.

**Dampak:** Satu kesalahan kecil pada bukti transfer (foto buram) memaksa customer membuat pesanan baru dari awal, dan slot kendaraan langsung diambil orang lain. Ini friksi besar dan kehilangan konversi.

**Rekomendasi:** Jangan batalkan rental saat DP ditolak. Biarkan rental `pending` dan izinkan customer mengunggah ulang DP (sudah ada logika "DP sudah pernah diajukan" untuk pending, jadi perlu pengecualian saat DP sebelumnya rejected). Batalkan hanya bila customer sendiri membatalkan atau lewat job kedaluwarsa (mis. 24 jam) yang eksplisit.

---

### F14: Timezone bisnis tidak konsisten antara validasi dan invoice
**Severity: Medium**

**Lokasi:** [backend/config/app.php:68](backend/config/app.php#L68), [backend/app/Http/Requests/Admin/Returns/StoreReturnRequest.php:22](backend/app/Http/Requests/Admin/Returns/StoreReturnRequest.php#L22), [backend/app/Services/InvoiceData.php:17](backend/app/Services/InvoiceData.php#L17)

**Bukti:** `config('app.timezone')` = `UTC`, tetapi invoice memakai `Asia/Makassar` dan mencetak "WITA". `before_or_equal:today` dievaluasi di UTC. Pada 00:30 WITA (16:30 UTC hari sebelumnya), "hari ini" menurut server masih kemarin.

**Dampak:** Pengembalian yang sah bisa ditolak, atau tercatat pada tanggal yang salah. Invoice dan email bisa menampilkan tanggal berbeda dari yang dilihat admin. Untuk bisnis yang beroperasi di WITA, ini bug operasional yang membingungkan.

**Rekomendasi:** Ubah `config/app.php` baris 68 menjadi `'timezone' => env('APP_TIMEZONE', 'Asia/Makassar')`, set `APP_TIMEZONE=Asia/Makassar` di env produksi, lalu bandingkan tanggal di timezone itu. Ganti konstanta `TIMEZONE` di `InvoiceData` agar membaca `config('app.timezone')`. Tambahkan test untuk pengembalian dini hari WITA (mis. 00:30 WITA).

---

### F15: Notifikasi `action_url` menunjuk route frontend yang tidak ada
**Severity: Medium**

**Lokasi:** [backend/app/Services/NotificationService.php:46-60](backend/app/Services/NotificationService.php#L46-L60), [frontend/src/App.jsx:31-56](frontend/src/App.jsx#L31-L56)

**Bukti:** Notifikasi menyimpan `action_url` `/profile` dan `/rentals/{id}`. Router frontend hanya punya `/`, `/vehicles`, `/vehicles/:id`, `/cart`, `/checkout`, `/rentals` (tanpa `:id`), `/login`, `/register`, `/auth/google/callback`, dan `/admin/*`. Data `notifications` di DB berisi `"/profile"` dan `"/rentals/6"`.

**Dampak:** Klik notifikasi membawa customer ke halaman 404. Notifikasi menjadi tidak berguna, dan customer mengira sistem rusak.

**Rekomendasi:** Samakan kontrak: tambahkan route `/rentals/:id` (detail rental) dan `/profile`, atau ubah backend agar memakai `/rentals` dan halaman pengaturan yang benar-benar ada. Tambahkan test yang memastikan setiap `action_url` yang dihasilkan backend cocok dengan daftar route frontend.

---

### F16: List tanpa pagination dan index DB tidak mendukung
**Severity: Medium**

**Lokasi:** [backend/app/Http/Controllers/Api/RentalController.php:20-32](backend/app/Http/Controllers/Api/RentalController.php#L20-L32), [backend/app/Http/Controllers/Api/Admin/PaymentController.php:24-32](backend/app/Http/Controllers/Api/Admin/PaymentController.php#L24-L32), [backend/database/migrations/2026_09_29_161746_create_rental_items_table.php](backend/database/migrations/2026_09_29_161746_create_rental_items_table.php)

**Bukti:** `GET /api/admin/payments` mengembalikan seluruh tabel dengan `has_links: false`. `GET /api/admin/rentals` juga tanpa pagination. Index `rental_items` hanya `rental_id` dan `vehicle_id` terpisah, padahal query ketersediaan memakai `vehicle_id + status + start_date <= ? + end_date >= ?`. `payments` tidak punya index `(rental_id, status)`.

**Dampak:** Setelah ribuan rental, halaman admin lambat dan memori melonjak. Query overlap ketersediaan melakukan scan penuh pada tabel item. Loading awal customer juga berat.

**Rekomendasi:** Gunakan `paginate(20)` pada semua list admin dan customer, kirim meta pagination. Tambahkan index komposit: `rental_items(vehicle_id, status, start_date, end_date)`, `payments(rental_id, status)`, `notifications(notifiable_id, read_at)`. Ukur dengan `EXPLAIN` sebelum dan sesudah.

---

### F17: Tidak ada reset password dan verifikasi email
**Severity: Medium**

**Lokasi:** [backend/routes/api.php](backend/routes/api.php)

**Bukti:** `route:list` tidak punya `forgot-password`, `reset-password`, atau `email/verify`. Registrasi manual menghasilkan `email_verified_at = null` (di DB semua user manual belum terverifikasi). Google OAuth justru mewajibkan email terverifikasi.

**Dampak:** Customer yang lupa password tidak punya jalur pemulihan; harus menghubungi admin manual. Email tidak pernah diverifikasi, sehingga alamat palsu bisa mendaftar dan menerima notifikasi.

**Rekomendasi:** Aktifkan fitur password reset Laravel (`Password::sendResetLink`, route token) dengan mail transport yang benar (lihat F05). Tambahkan verifikasi email (signed URL) untuk registrasi manual. Sebelum itu, minimal dokumentasikan alur pemulihan manual.

---

### F18: Single-session token mematikan sesi lain tanpa peringatan
**Severity: Medium**

**Lokasi:** [backend/app/Http/Controllers/Api/AuthController.php:44](backend/app/Http/Controllers/Api/AuthController.php#L44), [backend/app/Http/Controllers/Api/GoogleAuthController.php:170](backend/app/Http/Controllers/Api/GoogleAuthController.php#L170)

**Bukti:** Login pertama → token 200. Login kedua → token pertama 401, token kedua 200. `$user->tokens()->delete()` dipanggil di kedua jalur login.

**Dampak:** Customer yang login di ponsel lalu di laptop akan ter-logout dari ponsel tanpa penjelasan. Admin yang login ulang di perangkat lain memutus dashboard-nya sendiri. Bagi customer, ini terasa seperti sesi rusak.

**Rekomendasi:** Tentukan kebijakan eksplisit. Untuk kebanyakan aplikasi rental, multi-device lebih baik: biarkan token per perangkat, cabut hanya token saat ini saat logout, dan sediakan "logout dari semua perangkat". Bila tetap single-session, beri pesan di UI ("Anda login di perangkat lain").

---

### F18b: Token API tidak pernah kedaluwarsa
**Severity: Medium**

**Lokasi:** [backend/config/sanctum.php:52](backend/config/sanctum.php#L52)

**Bukti:** `config('sanctum.expiration')` = `NULL`. Di tabel `personal_access_tokens`: 20 token, 20 di antaranya `expires_at IS NULL`. Token yang tertangkap (mis. lewat XSS localStorage, log proxy, atau perangkat hilang) berlaku **selamanya** sampai password login ulang memicu `tokens()->delete()`.

**Dampak:** Tidak ada batas waktu paparan kredensial. Sesi yang dicuri tidak pernah mati sendiri.

**Rekomendasi:** Set `SANCTUM_EXPIRATION` (mis. 1440 menit = 24 jam) atau `config/sanctum.php → 'expiration' => 60 * 24`. Untuk admin, pertimbangkan durasi lebih pendek. Sediakan refresh otomatis di frontend (interceptor 401 sudah menangani logout).

---

### F19: Favicon rusak, referensi aset hilang, SEO minim
**Severity: Low**

**Lokasi:** [frontend/index.html:5](frontend/index.html#L5), [frontend/public/](frontend/public/)

**Bukti:** `index.html` menunjuk `/logo.png`, tetapi file sudah dihapus (`git status: D frontend/public/logo.png`). Request `/logo.png` mengembalikan `200 text/html` (SPA fallback), bukan gambar. Tidak ada `<meta name="description">`, OG tag, atau twitter card. Tidak ada `robots.txt`/`sitemap.xml` di frontend.

**Dampak:** Ikon tab rusak. Hasil pencarian dan pratinjau tautan di WhatsApp/media sosial tampil tanpa deskripsi atau gambar, menurunkan klik dan kepercayaan.

**Rekomendasi:** Perbarui referensi favicon ke `images/logo/rental-karsa-logo.png` (atau `.ico`), tambahkan meta description, OG/Twitter tags, `robots.txt`, dan `sitemap.xml`. Pertimbangkan prerender untuk halaman publik utama karena SPA tanpa SSR sulit terindeks.

---

### F20: Dependency rentan: 29 advisory backend (4 high), 5 high frontend
**Severity: Low**

**Lokasi:** [backend/composer.lock](backend/composer.lock), [frontend/package-lock.json](frontend/package-lock.json)

**Bukti:**
- `composer audit`: 29 advisory, termasuk **4 high** (`laravel/framework` PKSA-7567 numeric validation resource exhaustion, `phpseclib` PKSA-pk8b ChaCha20-Poly1305 tag check, `phpseclib` PKSA-5x6q PBKDF2 DoS, `symfony/http-kernel` PKSA-k1tg forwarded-header URL injection). Paket lain: guzzle, commonmark, carbon, symfony/mailer, symfony/routing (medium).
- `npm audit`: 5 high (`vite <= 6.4.3`, `react-router <= 7.18.4`, `source-map-js`).

**Dampak:** Sebagian advisory hanya relevan bila fitur tertentu dipakai (phpseclib SSH, commonmark Markdown). Namun framework dan Vite yang rentan tetap sebaiknya dipatch sebelum go-public, terutama yang menyangkut DoS dan URL generation.

**Rekomendasi:** Jalankan `composer update` terkontrol (minor/patch) dan `npm audit fix`, lalu rerun test suite. Pin versi yang sudah dipatch. Tambahkan `composer audit`/`npm audit` ke CI agar ada advisory baru tertangkap.

---

### F21: Bundle frontend satu chunk 823 kB tanpa code splitting
**Severity: Low**

**Lokasi:** [frontend/vite.config.js](frontend/vite.config.js), [frontend/src/pages/admin/Dashboard.jsx:561](frontend/src/pages/admin/Dashboard.jsx#L561)

**Bukti:** `npm run build` di container:

```
dist/assets/index-*.js   823.21 kB │ gzip: 243.96 kB
dist/assets/index-*.css   93.20 kB │ gzip:  16.28 kB
```

Vite memperingatkan chunk >500 kB. `vehicleService` diimpor dinamis di Dashboard tetapi juga statis di 6 file lain, sehingga chunk tidak terpecah.

**Dampak:** Halaman pertama di koneksi 3G/4G lambat dimuat. Admin bundle ikut terkirim ke semua pengunjung publik.

**Rekomendasi:** Pisahkan route admin dan halaman publik dengan `React.lazy` + `Suspense`, dan konfigurasi `build.rollupOptions.output.manualChunks` (react, radix, vendor). Target <400 kB awal.

---

### F22: Dead code dan sisa konfigurasi development
**Severity: Low**

**Lokasi:** [backend/app/Services/AuthService.php](backend/app/Services/AuthService.php), [generate_svgs.js](generate_svgs.js), [docker-compose.yml](docker-compose.yml), [backend/docker-entrypoint.sh](backend/docker-entrypoint.sh)

**Bukti:**
- `AuthService` tidak direferensikan siapa pun (duplikat logika `AuthController`).
- `generate_svgs.js` di root tanpa referensi.
- 20 pemakaian `console.*` di `frontend/src`.
- `VITE_USE_MOCK` didefinisikan di `frontend/.env` tapi tidak dibaca kode.
- Compose menjalankan `artisan serve` dan Vite dev server; entrypoint tidak menjalankan `migrate --force`.

**Dampak:** Kode mati membingungkan maintenance, log console membocorkan detail internal di browser konsol customer, dan deploy bisa jalan tanpa migrasi (schema drift).

**Rekomendasi:** Hapus `AuthService` dan `generate_svgs.js`. Bersihkan `console.*` yang bukan jalur error kritikal. Hapus flag mock bila tidak dipakai. Tambahkan `php artisan migrate --force` ke entrypoint/deploy script. Siapkan `Dockerfile.production` (PHP-FPM + nginx, build frontend statis).

---

### F23: Permukaan API ganda (alias route checkout/cancel)
**Severity: Low**

**Lokasi:** [backend/routes/api.php:43-49](backend/routes/api.php#L43-L49)

**Bukti:** `POST /api/rentals/checkout` dan `POST /api/rentals` memakai handler yang sama. Komentar di route menyebut README bagian 5 dan bagian 8. `PUT /api/rentals/{rental}/cancel` dipakai untuk membatalkan (bukan `DELETE` atau `PATCH`).

**Dampak:** Dokumentasi dan test harus menutup dua permukaan; client baru bisa salah pilih path. Bukan risiko keamanan langsung, tapi menambah beban pemeliharaan.

**Rekomendasi:** Pilih satu path kanonik (`POST /api/rentals`), tandai alias sebagai deprecated, lalu hapus setelah semua klien diperbarui. Pertimbangkan `DELETE /api/rentals/{id}` untuk pembatalan.

### F24: Container backend dan frontend berjalan sebagai root
**Severity: Medium**

**Lokasi:** [backend/Dockerfile:34-37](backend/Dockerfile#L34-L37), [frontend/Dockerfile:18](frontend/Dockerfile#L18)

**Bukti:** Ditemukan Semgrep CE (`dockerfile.security.missing-user-entrypoint`, `dockerfile.security.missing-user`). Diverifikasi di container nyata:

```
docker compose exec backend id   → uid=0(root) gid=0(root)
docker compose exec frontend id  → uid=0(root) gid=0(root)
```

Tidak ada direktif `USER` di kedua Dockerfile.

**Dampak:** Bila penyerang mendapat eksekusi kode lewat salah satu celah lain (mis. dependency rentan, upload yang berhasil dieksekusi), ia langsung berjalan sebagai root di container dan bisa menulis ke seluruh filesystem, memasang backdoor, atau memodifikasi aplikasi. Ini memperbesar dampak setiap temuan lain dari Medium menjadi High.

**Rekomendasi:** Tambahkan user non-root di kedua Dockerfile, mis. `RUN adduser -D -u 1000 app && chown -R app:app /var/www/html`, lalu `USER app`. Sesuaikan permission `storage/` dan `bootstrap/cache/`. Verifikasi ulang dengan `docker compose exec backend id`.

---

## Hasil Pemindaian Semgrep Community Edition (tanpa login)

Semgrep 1.189.0 (Homebrew, Community Edition) dijalankan lewat [scripts/semgrep-audit.sh](scripts/semgrep-audit.sh): 10 ruleset (`p/php`, `p/javascript`, `p/react`, `p/owasp-top-ten`, `p/secrets`, `p/command-injection`, `p/xss`, `p/insecure-transport`, `p/jwt`, `p/docker-compose`) terhadap 8 target (backend app/config/routes/seeders, frontend src, 2 Dockerfile, docker-compose).

| Ruleset | Findings |
| --- | --- |
| `p/php` | 0 (23 rule) |
| `p/javascript` + `p/react` | 0 (90 file ter-scan) |
| `p/owasp-top-ten` | 0 (27 rule) |
| `p/secrets` | 0 (36 rule) |
| `p/docker-compose` + `p/command-injection` + `p/xss` + `p/insecure-transport` + `p/jwt` | 0 |
| `dockerfile.security.*` (via `p/docker-compose`) | **3 temuan → F24** |

Satu temuan baru berasal dari pemindaian ini: **F24 container berjalan sebagai root** (3 hit, dua di antaranya duplikat untuk backend).

**Validitas scanner diuji**: file PHP sengaja rentan (SQLi, `eval`, `shell_exec`, XSS) di `/tmp/sg-test` menghasilkan 4 finding, sehingga hasil 0 di kode proyek bukan karena scanner gagal jalan.

**Catatan penting:** ruleset Community Edition untuk PHP dan React sangat tipis. Temuan Critical/High di laporan ini (bukti bayar publik, `APP_DEBUG`, rate limit, handover tanpa pelunasan) **tidak akan terdeteksi** scanner mana pun karena berupa masalah konfigurasi dan kebijakan bisnis. Semgrep CE hanya bisa menemukan pola kode; ia tidak menggantikan pengujian HTTP nyata yang menjadi dasar laporan ini. Ruleset Pro (`p/security-audit` penuh, `semgrep ci`) memerlukan akun berbayar.

---

## Hasil Pengujian Keamanan (Bukti Empiris)

### Yang Aman (diverifikasi, bukan diasumsikan)

| Uji | Hasil |
| --- | --- |
| IDOR `GET /api/rentals/{milik orang lain}` | 404 |
| IDOR `GET /api/rentals/{id}/invoice` | 403 |
| IDOR `PUT /api/rentals/{id}/cancel` | 422 (ditolak) |
| IDOR notifikasi user lain (`GET`/`DELETE`) | 404 |
| IDOR review rental item user lain | 422 (ditolak) |
| Customer menembak `/api/admin/*` (GET/POST/DELETE) | 403 semua |
| Guest menembak `/api/admin/*` | 401 |
| Guest `GET /api/rentals` | 401 |
| Upload `.php` menyamar PNG | Ditolak |
| Upload SVG (stored XSS) | Ditolak |
| Double extension `.png.php` | Ditolak |
| Mass assignment `role=admin` saat register | Diabaikan (role tetap customer) |
| Mass assignment `image_url` saat admin update vehicle | Diabaikan |
| SQL injection `search`, `status`, notification id | 0 hasil / 422, tidak bocor |
| Race booking 5 request paralel tanggal sama | 1 lolos, 4 ditolak |
| Double submit DP paralel | 1 lolos, 1 ditolak |
| Verify/reject payment dua kali | Yang kedua ditolak |
| Handover rental bukan `approved` | Ditolak |
| Return sebelum `start_date` | Ditolak |
| `damage_fine` negatif | Ditolak |
| Akses `.env`, `composer.json` via HTTP | 404 |
| Path traversal `/storage/../.env` | 404 |

**Kesimpulan penting:** Kontrol akses dan integritas data inti sudah solid. Temuan Critical/High di laporan ini hampir semuanya berasal dari **konfigurasi lingkungan dan kebijakan bisnis**, bukan dari logika query yang salah.

### Baseline Test & Build

| Perintah | Hasil |
| --- | --- |
| `php artisan test` | **80 passed, 369 assertions, 1.56s** |
| `composer audit` | 29 advisory (4 high) |
| `npm audit` | 5 high |
| `npm run build` | Sukses, JS 823 kB (244 kB gzip), CSS 93 kB |

**Catatan:** 80 test lulus tidak menangkap temuan di atas karena test suite tidak menguji konfigurasi produksi (debug, queue, rate limit, akses storage) maupun edge case tanggal lampau.

---

## Batasan Audit

1. **Playwright tidak bisa dijalankan**: instance browser MCP sedang dipakai proses lain (`Browser is already in use`). Uji UI dilakukan lewat HTTP + pembacaan kode, bukan interaksi browser nyata.
2. **Workflow audit statis 6-dimensi dihentikan**: subagent tidak konvergen dalam ~50 menit (38-97 tool call masing-masing). Temuan di laporan ini sepenuhnya berasal dari pengujian empiris dan pembacaan kode manual, bukan dari output workflow yang dihentikan.
3. **Semgrep Guardian MCP gagal connect** (timeout) dan ternyata produk berbayar (trial 30 hari). Penggantian: Semgrep Community Edition 1.189.0 tanpa login + `composer audit` + `npm audit` + grep manual. Ruleset Pro tidak tersedia, jadi tidak ada analisis `semgrep ci`/cross-function.
4. **Tidak ada akses ke environment produksi**, domain, SSL, atau akun cloud. Rekomendasi deployment bersifat checklist.
5. **Data uji** dibuat di DB dev dengan penanda `audit_*@example.test` dan `AUDIT-*`. Tidak ada data produksi tersentuh.

---

## Rekomendasi Sebelum Go-Public (Urutan Prioritas)

**Blokir rilis (wajib):**
1. Set `APP_DEBUG=false`, `APP_ENV=production` (F02).
2. Pindahkan bukti bayar ke storage privat + endpoint ber-auth (F01).
3. Tambahkan rate limiting login/register (F03).
4. Ganti kredensial seeder, tutup port MySQL (F06).
5. Isi rekening/QRIS asli atau sembunyikan opsi pembayaran terkait (F08).
6. Tolak tanggal lampau (F07).
7. Putuskan kebijakan handover vs pelunasan, lalu tegakkan di kode (F04).
8. Jalankan queue worker dan SMTP nyata (F05).

**Secepatnya (minggu pertama):**
9. Masking NIK + `UserResource` (F11).
10. CORS domain-spesifik + security headers (F10).
11. Perbaiki alur DP ditolak agar bisa unggah ulang (F13).
12. Samakan timezone ke `Asia/Makassar` (F14).
13. Sinkronkan `action_url` notifikasi dengan route (F15).
14. Pagination + index DB (F16).
15. Jalankan container sebagai non-root (F24).

**Rencana (bulan pertama):**
16. Password reset + verifikasi email (F17).
17. Kebijakan sesi multi-device (F18).
18. Favicon, meta SEO, robots/sitemap (F19).
19. Patch dependency (F20), code splitting (F21), bersihkan dead code (F22), konsolidasi route (F23).

---

*Laporan ini dihasilkan dari audit read-only. Tidak ada kode aplikasi yang diubah.*

**Data uji yang tertinggal di database development** (dibuat dengan izin Anda untuk membuktikan temuan, silakan hapus kapan saja):

| Jenis | Jumlah | Penanda |
| --- | --- | --- |
| User | 18 | `audit_*@example.test`, `flood_*@example.test`, `escalate_*@example.test` |
| Rental | 2+ | `notes` berawalan `AUDIT-` |
| File bukti bayar | 3 | `storage/app/public/payment-proofs/*.png` |

Query pembersihan (opsional, jalankan di DB dev):

```sql
DELETE FROM payments WHERE rental_id IN (SELECT id FROM rentals WHERE notes LIKE 'AUDIT-%');
DELETE FROM rentals WHERE notes LIKE 'AUDIT-%';
DELETE FROM users WHERE email LIKE 'audit\_%' OR email LIKE 'flood\_%' OR email LIKE 'escalate\_%';
```

**Temuan tambahan di luar audit kode (dari uji implementasi):** 80 test PHPUnit lulus tetapi tidak satu pun menguji konfigurasi produksi (debug, queue, rate limit, akses storage) atau validasi tanggal lampau. Pertimbangkan menambah test untuk kelas masalah tersebut agar regresi tertangkap.

