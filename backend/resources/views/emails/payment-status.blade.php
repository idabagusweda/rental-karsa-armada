<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $subjectLine }}</title>
</head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
        <div style="padding:24px 28px;background:#18181b;color:#ffffff;">
            <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#d4d4d8;">Rental Karsa</p>
            <h1 style="margin:10px 0 0;font-size:22px;">{{ $statusLabel }}</h1>
        </div>
        <div style="padding:28px;">
            <p style="margin:0 0 16px;">Halo {{ $customerName }},</p>
            <p style="margin:0 0 22px;line-height:1.6;">{{ $statusMessage }}</p>

            <h2 style="margin:0 0 12px;font-size:16px;">Rincian pembayaran</h2>
            <table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px;">
                <tr><td style="padding:9px 0;color:#71717a;">Kode booking</td><td style="padding:9px 0;text-align:right;font-weight:bold;">{{ $bookingCode }}</td></tr>
                <tr><td style="padding:9px 0;color:#71717a;">ID pembayaran</td><td style="padding:9px 0;text-align:right;">#{{ $paymentId }}</td></tr>
                <tr><td style="padding:9px 0;color:#71717a;">Jenis pembayaran</td><td style="padding:9px 0;text-align:right;">{{ $paymentTypeLabel }}</td></tr>
                <tr><td style="padding:9px 0;color:#71717a;">Metode</td><td style="padding:9px 0;text-align:right;">{{ $paymentMethodLabel }}</td></tr>
                <tr><td style="padding:9px 0;color:#71717a;">Nominal</td><td style="padding:9px 0;text-align:right;font-weight:bold;">Rp {{ $formattedAmount }}</td></tr>
                @if ($paymentDate)
                    <tr><td style="padding:9px 0;color:#71717a;">Waktu pengajuan</td><td style="padding:9px 0;text-align:right;">{{ $paymentDate }}</td></tr>
                @endif
            </table>

            @if ($rejectionReason)
                <div style="margin-top:20px;padding:14px;border-radius:10px;background:#fafafa;border:1px solid #e4e4e7;">
                    <strong>Alasan penolakan</strong>
                    <p style="margin:7px 0 0;line-height:1.5;">{{ $rejectionReason }}</p>
                </div>
            @endif

            <p style="margin:24px 0 0;line-height:1.6;color:#52525b;font-size:13px;">Simpan email ini sebagai bukti pemberitahuan. Kamu juga dapat memeriksa perkembangan pesanan melalui menu Riwayat Rental setelah masuk ke akun Rental Karsa.</p>
        </div>
        <div style="padding:18px 28px;background:#fafafa;border-top:1px solid #e4e4e7;color:#71717a;font-size:12px;">Email ini dikirim secara otomatis. Mohon tidak membalas email ini.</div>
    </div>
</body>
</html>
