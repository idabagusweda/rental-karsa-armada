# Dokumentasi API Rental Karsa

Base URL lokal: `http://localhost:8000/api`. Semua respons JSON. Autentikasi memakai Laravel Sanctum: kirim header `Authorization: Bearer <token>` dan `Accept: application/json`.

Koleksi Postman lengkap ada di `docs/Postman_Collection.json` (49 request, seluruh route `/api`). Impor koleksi, set variabel `base_url`, lalu isi `token` dari respons login. Fitur di luar spesifikasi README dijelaskan di `docs/FITUR_TAMBAHAN.md`.

## Alur autentikasi

1. `POST /auth/register` atau `POST /auth/login` mengembalikan `token`.
2. Simpan token, kirim pada setiap endpoint customer/admin.
3. `POST /auth/logout` mencabut token aktif.
4. `POST /auth/password/forgot` mengirim tautan reset ke email; `POST /auth/password/reset` menukar `token` + `email` + password baru. Keduanya menjawab identik untuk email yang tidak terdaftar, dan reset mencabut semua token lama.

Rate limit: login 5/menit per email+IP (20/menit per IP), register 5/menit per IP, forgot/reset 3/menit per email+IP, kirim pembayaran 10/menit, kirim ulasan 5/menit. Melebihi batas mengembalikan `429`.

Token API kedaluwarsa setelah `SANCTUM_EXPIRATION_MINUTES` (default 43200 = 30 hari pada `.env.example`), dan satu akun boleh punya beberapa token (multi-device); logout hanya mencabut token yang dipakai.

## Konvensi respons

- `200`/`201` sukses; `401` token tidak ada/tidak valid; `403` bukan admin; `404` data tidak ditemukan atau bukan milik pengguna; `422` validasi gagal dengan `errors`.
- Validasi memakai FormRequest. Pesan galat berbahasa Indonesia.
- Endpoint customer selalu dibatasi `user_id` pemilik; endpoint admin memakai middleware `is_admin`.

## Payload checkout

`POST /rentals` dan `POST /rentals/checkout` memakai handler yang sama.

```json
{
  "notes": "Sewa keluarga",
  "items": [
    {
      "vehicle_id": 1,
      "start_date": "2026-12-01",
      "end_date": "2026-12-01",
      "addons": [
        { "addon_name": "Jasa Driver", "price": 150000 },
        { "addon_id": 3, "quantity": 1 }
      ]
    }
  ]
}
```

Dua bentuk add-on diterima: `addon_name` + `price` (format README) atau `addon_id` + `quantity` (format frontend). `quantity` default 1 bila tidak dikirim. `price` dari klien selalu diabaikan; server memakai harga master `addons`. Tanggal mulai sama dengan tanggal selesai dihitung satu hari. Setiap kendaraan dan setiap add-on hanya boleh muncul sekali per item.

## Pembayaran dan denda

`POST /payments` menerima `payment_type` `dp`, `settlement`, atau `fine`; `payment_method` `transfer`, `qris`, atau `cash`. Bukti wajib kecuali `cash`.

- DP minimal 30% dari grand total.
- `settlement` hanya boleh setelah DP terverifikasi dan **harus tepat** sebesar sisa tagihan pokok (DP + pelunasan = grand total). Pelunasan parsial ditolak.
- Handover kendaraan hanya diizinkan setelah seluruh tagihan pokok (DP + pelunasan) terverifikasi.
- Bukti pembayaran disimpan di disk privat. Akses lewat `GET /payments/{id}/proof` (pemilik rental atau admin). Respons `PaymentResource` tidak lagi memuat `proof_url`; gunakan `has_proof` lalu ambil berkas via endpoint tersebut.
- DP yang ditolak tidak membatalkan rental; pelanggan dapat mengunggah ulang bukti pada rental yang sama.
- `fine` hanya boleh bila rental punya denda dan tidak melebihi sisa denda.
- Verifikasi DP mengubah status rental menjadi `approved`. Verifikasi `settlement` dan `fine` hanya mengubah status pembayaran; status rental tetap sampai handover.
- Denda dari pengembalian disimpan di `returns.fine_amount`, tidak membuat baris `payments` otomatis. Pelanggan membayar lewat `POST /payments` bertipe `fine` agar bukti dan metode tercatat.
- Tanggal pengembalian tidak boleh di masa depan atau sebelum tanggal mulai sewa; denda keterlambatan dihitung per hari kalender setelah tanggal akhir sewa memakai tarif harian kendaraan saat ini. **Batasan:** tarif harian historis belum disimpan di `rental_items`, sehingga perubahan tarif kendaraan setelah transaksi dapat memengaruhi perhitungan denda.

## Notifikasi

Tujuh endpoint, semuanya `auth:sanctum` dan hanya mengembalikan notifikasi milik pengguna login.

| Method | Endpoint | Keterangan |
| :--- | :--- | :--- |
| `GET` | `/notifications` | Daftar notifikasi, urut terbaru, paginasi 15 per halaman. Filter opsional: `category`, `read`, `per_page` (1–50). |
| `GET` | `/notifications/unread-count` | Jumlah notifikasi belum dibaca: `{ "unread_count": 3 }`. |
| `GET` | `/notifications/{id}` | Detail satu notifikasi. `id` wajib UUID. |
| `PATCH` | `/notifications/{id}/read` | Tandai satu notifikasi sudah dibaca. |
| `PATCH` | `/notifications/read-all` | Tandai semua notifikasi sudah dibaca. |
| `DELETE` | `/notifications/{id}` | Hapus satu notifikasi. |
| `DELETE` | `/notifications` | Hapus seluruh notifikasi pengguna. |

Kategori: `transaction`, `payment`, `return`, `promo`, `offer`, `account`. Bentuk satu notifikasi: `id`, `category`, `title`, `message`, `action_url`, `metadata`, `read_at`, `created_at`.

Pemicu notifikasi in-app: rental dibuat (`transaction`), pembayaran diajukan/diverifikasi/ditolak (`payment`), kendaraan diserahkan (`transaction`), pengembalian diproses dengan/tanpa denda (`return`), dan akun baru terdaftar (`account`). Email pembayaran dikirim lewat queue terpisah (`PaymentStatusMail` implements `ShouldQueue`); jalankan `php artisan queue:work`.

## Tipe data

- `vehicles.daily_rate` adalah integer Rupiah bulat (`350000`).
- Semua nominal uang dikirim sebagai angka; server membulatkan dua desimal.

## Status

- Rental: `pending` → `approved` (DP terverifikasi) → `active` (handover) → `completed` (semua unit kembali); `cancelled` hanya dari `pending`.
- Item: `pending` → `active` → `returned`.
- Kendaraan: `available`, `rented`, `maintenance`.

## Endpoint

Daftar lengkap ada di Postman Collection dan `php artisan route:list`. Kelompok utama: `auth/*` (termasuk `password/forgot`, `password/reset`), katalog publik (`vehicles`, `categories`, `addons`, `reviews`), transaksi customer (`rentals`, `payments`, `payments/{id}/proof`, `reviews`, `notifications`), dan admin (`admin/vehicles`, `admin/categories`, `admin/addons`, `admin/payments`, `admin/rentals`, `admin/returns`).

Paginasi: `GET /rentals` (20/halaman), `GET /admin/payments` (25), `GET /admin/rentals` (25), `GET /admin/returns` (25). Semua menerima `per_page` (maksimum 50–100 sesuai endpoint).

Katalog publik tidak lagi mengembalikan kendaraan berstatus `maintenance`; tanggal sewa lampau ditolak dengan galat validasi pada `items.*.start_date`. Notifikasi menyimpan `action_url` yang cocok dengan route SPA (`/rentals?rental={id}`).
