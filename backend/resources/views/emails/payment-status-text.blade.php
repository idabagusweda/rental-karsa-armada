RENTAL KARSA - {{ $statusLabel }}

Halo {{ $customerName }},

{{ $statusMessage }}

RINCIAN PEMBAYARAN
Kode booking: {{ $bookingCode }}
ID pembayaran: #{{ $paymentId }}
Jenis pembayaran: {{ $paymentTypeLabel }}
Metode: {{ $paymentMethodLabel }}
Nominal: Rp {{ $formattedAmount }}
@if ($paymentDate)
Waktu pengajuan: {{ $paymentDate }}
@endif
@if ($rejectionReason)
Alasan penolakan: {{ $rejectionReason }}
@endif

Periksa perkembangan pesanan melalui menu Riwayat Rental di akun Rental Karsa.
Email ini dikirim secara otomatis. Mohon tidak membalas email ini.
