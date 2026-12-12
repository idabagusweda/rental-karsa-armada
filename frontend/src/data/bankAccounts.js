// Rekening tujuan transfer. Semua nilai berasal dari environment variable
// sehingga bisa diganti tanpa rebuild frontend.
//
// Salin ke frontend/.env dan isi dengan data rekening perusahaan yang benar:
//   VITE_BANK_1_BANK=Bank BCA
//   VITE_BANK_1_NUMBER=1234567890
//   VITE_BANK_1_HOLDER=PT Rental Karsa Indonesia
//
// Bila tidak ada rekening yang dikonfigurasi, daftar kosong dan halaman
// checkout akan menampilkan peringatan alih-alih nomor rekening palsu.
// QRIS memakai gambar (VITE_QRIS_IMAGE_URL); opsi QRIS disembunyikan bila
// tidak dikonfigurasi.

function readBank(index) {
  const bank = import.meta.env[`VITE_BANK_${index}_BANK`]?.trim();
  const accountNumber = import.meta.env[`VITE_BANK_${index}_NUMBER`]?.trim();
  const accountName = import.meta.env[`VITE_BANK_${index}_HOLDER`]?.trim();

  if (!bank || !accountNumber || !accountName) return null;

  return {
    id: bank.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
    bank,
    accountNumber,
    accountName,
  };
}

export const BANK_ACCOUNTS = [1, 2, 3, 4].map(readBank).filter(Boolean);

export const QRIS_IMAGE_URL = import.meta.env.VITE_QRIS_IMAGE_URL?.trim() || '';

export const HAS_PAYMENT_CHANNELS = BANK_ACCOUNTS.length > 0 || Boolean(QRIS_IMAGE_URL);
