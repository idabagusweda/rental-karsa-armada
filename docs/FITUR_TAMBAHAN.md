# Fitur di Luar Spesifikasi README

Dokumen ini merangkum fitur tambahan yang berjalan di aplikasi tetapi tidak dirinci di `README.md`. Kontrak endpoint lengkap ada di `docs/API.md` dan `docs/Postman_Collection.json`.

## Master Add-on

Add-on berubah dari katalog statis menjadi dinamis dengan tabel master yang dapat dikelola admin.

- Tabel `addons`: `name` unik, `description`, `price` desimal(10,2), `price_type` (`per_day` atau `one_time`), `is_active`, timestamps.
- `rental_addons` menyimpan `addon_id` (nullable, `nullOnDelete`), `quantity` default 1, `unit_price`, dan `price_type`. `addon_name` dan `price` tetap menjadi snapshot transaksi; `price` adalah total baris.
- Endpoint: `GET /addons` (publik), serta `GET/POST/PUT/PATCH/DELETE /admin/addons` dan `PATCH /admin/addons/{id}/status` (admin). Hapus dari UI berarti menonaktifkan, bukan menghapus master secara fisik.
- Checkout menerima `addon_id` + `quantity` atau `addon_name` + `price` (format README). Harga dari klien diabaikan; server memakai master aktif dan menghitung `per_day` x durasi sewa atau `one_time` x quantity. Satu add-on hanya boleh muncul sekali per item.
- Frontend: halaman Master Add-on untuk CRUD, pilihan add-on per kendaraan dengan quantity, dan Cart menyimpan identitas item agar perubahan satu kendaraan tidak memengaruhi kendaraan lain. Data Cart lama tanpa quantity dinormalisasi menjadi 1.
- Pengujian: `AdminAddonTest`, `RentalCheckoutTest`. Seeder master memakai `firstOrCreate`.

## Notifikasi in-app

- Tersimpan di tabel `notifications` bawaan Laravel; payload memuat `category`, `title`, `message`, `action_url`, dan `metadata`.
- Tujuh endpoint di `docs/API.md` bagian Notifikasi: daftar dengan filter `category`/`read`/`per_page`, hitung belum dibaca, detail, tandai satu/semua dibaca, hapus satu/semua.
- Kategori: `transaction`, `payment`, `return`, `promo`, `offer`, `account`.
- Pemicu: rental dibuat, pembayaran diajukan/diverifikasi/ditolak, handover kendaraan, pengembalian diproses (dengan/tanpa denda), dan pendaftaran akun.
- Kegagalan pengiriman notifikasi tidak membatalkan transaksi utama; `NotificationService` menangkap dan mencatat kegagalan.
- Email pembayaran memakai `PaymentStatusMail` (`ShouldQueue`) dan `Mail::queue`; worker dijalankan dengan `php artisan queue:work`.
- Pengujian: `NotificationTest`, `NotificationBusinessFlowTest`, `NotificationSeederTest`, `PaymentEmailNotificationTest`.

## Login Google

- `GET /auth/google/redirect` memulai OAuth; `GET /auth/google/callback` memproses akun Google dan mengarahkan browser ke frontend dengan kode sekali pakai berumur 2 menit.
- `POST /api/auth/google/exchange` menukar `{ "code": "..." }` menjadi Bearer token Sanctum. Token lama pengguna dicabut agar hanya satu token aktif.
- Hanya email Google terverifikasi yang boleh membuat atau menautkan akun. Akun email/password yang sudah ada ditautkan tanpa mengubah password, role, atau profil.
- Konfigurasi: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, dan `FRONTEND_URL`.
- Pengujian: `GoogleAuthTest`.

## Invoice PDF

- `GET /api/rentals/{id}/invoice` menghasilkan PDF A4 memakai `barryvdh/laravel-dompdf`.
- Hanya pemilik rental atau admin yang boleh mengunduh.
- Isi: data pelanggan, rincian item dan add-on, pembayaran, denda, serta total.
- Pengujian: `RentalInvoiceTest`.
