<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset password Rental Karsa</title>
</head>
<body style="margin:0;padding:24px;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
        <div style="padding:24px 28px;background:#18181b;color:#ffffff;">
            <p style="margin:0;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#d4d4d8;">Rental Karsa</p>
            <h1 style="margin:10px 0 0;font-size:22px;">Reset password</h1>
        </div>
        <div style="padding:28px;">
            <p style="margin:0 0 16px;">Halo {{ $customerName }},</p>
            <p style="margin:0 0 22px;line-height:1.6;">
                Kami menerima permintaan untuk mereset password akun Rental Karsa kamu.
                Klik tombol di bawah untuk membuat password baru.
            </p>

            <p style="margin:0 0 24px;">
                <a href="{{ $resetUrl }}"
                   style="display:inline-block;padding:12px 22px;border-radius:10px;background:#18181b;color:#ffffff;text-decoration:none;font-weight:bold;">
                    Buat password baru
                </a>
            </p>

            <p style="margin:0 0 16px;line-height:1.6;color:#52525b;font-size:13px;">
                Tautan ini berlaku selama {{ $expiresInMinutes }} menit dan hanya dapat dipakai sekali.
                Bila kamu tidak meminta reset password, abaikan email ini; password lama tetap berlaku.
            </p>

            <p style="margin:0;line-height:1.6;color:#71717a;font-size:12px;word-break:break-all;">
                Bila tombol tidak berfungsi, salin tautan berikut ke browser:<br>
                {{ $resetUrl }}
            </p>
        </div>
        <div style="padding:18px 28px;background:#fafafa;border-top:1px solid #e4e4e7;color:#71717a;font-size:12px;">Email ini dikirim secara otomatis. Mohon tidak membalas email ini.</div>
    </div>
</body>
</html>
