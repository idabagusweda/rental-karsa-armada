<?php

namespace App\Services;

use App\Mail\PaymentStatusMail;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\ReturnModel;
use App\Models\User;
use App\Notifications\RentalNotification;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class NotificationService
{
    /**
     * Membuat notifikasi untuk satu pengguna.
     */
    public function send(
        User $user,
        string $category,
        string $title,
        string $message,
        ?string $actionUrl = null,
        array $metadata = [],
    ): void {
        try {
            $user->notify(new RentalNotification(
                category: $category,
                title: $title,
                message: $message,
                actionUrl: $actionUrl,
                metadata: $metadata,
            ));
        } catch (Throwable $e) {
            Log::warning('Gagal mengirim notifikasi: '.$e->getMessage(), [
                'user_id' => $user->id,
                'category' => $category,
                'title' => $title,
            ]);
        }
    }

    public function rentalCreated(Rental $rental): void
    {
        $rental->loadMissing('user');

        $this->send(
            user: $rental->user,
            category: 'transaction',
            title: 'Rental Berhasil Dibuat',
            message: 'Pesanan rental kamu berhasil dibuat. Silakan lanjutkan ke pembayaran.',
            actionUrl: '/rentals?rental='.$rental->id,
            metadata: $this->rentalMetadata($rental),
        );
    }

    public function paymentSubmitted(Payment $payment): void
    {
        $payment->loadMissing('rental.user');
        $isFine = $payment->payment_type === 'fine';

        $this->send(
            user: $payment->rental->user,
            category: 'payment',
            title: $isFine ? 'Pembayaran Denda Diajukan' : 'Pembayaran Diajukan',
            message: $isFine
                ? 'Data pembayaran denda kamu berhasil dikirim dan sedang menunggu verifikasi.'
                : 'Data pembayaran kamu berhasil dikirim dan sedang menunggu verifikasi.',
            actionUrl: '/rentals?rental='.$payment->rental_id,
            metadata: $this->paymentMetadata($payment),
        );

        $this->sendPaymentEmail($payment);
    }

    public function paymentProcessed(Payment $payment): void
    {
        $payment->loadMissing('rental.user');
        $isFine = $payment->payment_type === 'fine';
        $isVerified = $payment->status === 'verified';
        $type = match ($payment->payment_type) {
            'dp' => 'DP',
            'settlement' => 'pelunasan',
            'fine' => 'denda',
        };

        $metadata = $this->paymentMetadata($payment);
        if (! $isVerified && filled($payment->rejection_reason)) {
            // The reason is relevant to the owner, but is deliberately not
            // copied into metadata where clients often retain it indefinitely.
            $message = "Pembayaran {$type} ditolak. Alasan: {$payment->rejection_reason}";
        } elseif ($isVerified) {
            $message = $isFine
                ? 'Pembayaran denda kamu telah diverifikasi.'
                : "Pembayaran {$type} kamu telah diverifikasi.";
        } else {
            $message = "Pembayaran {$type} kamu ditolak.";
        }

        $this->send(
            user: $payment->rental->user,
            category: 'payment',
            title: $isVerified
                ? ($isFine ? 'Pembayaran Denda Diverifikasi' : 'Pembayaran Diverifikasi')
                : ($isFine ? 'Pembayaran Denda Ditolak' : 'Pembayaran Ditolak'),
            message: $message,
            actionUrl: '/rentals?rental='.$payment->rental_id,
            metadata: $metadata,
        );

        $this->sendPaymentEmail($payment);
    }

    public function vehicleHandedOver(Rental $rental): void
    {
        $rental->loadMissing('user');

        $this->send(
            user: $rental->user,
            category: 'transaction',
            title: 'Kendaraan Telah Diserahkan',
            message: 'Kendaraan rental kamu telah diserahkan. Selamat berkendara.',
            actionUrl: '/rentals?rental='.$rental->id,
            metadata: $this->rentalMetadata($rental),
        );
    }

    public function vehicleReturned(ReturnModel $return): void
    {
        $return->loadMissing('rentalItem.rental.user');
        $rental = $return->rentalItem->rental;
        $hasFine = (float) $return->fine_amount > 0;

        $message = $hasFine
            ? 'Pengembalian kendaraan telah diproses. Terdapat denda yang perlu diperiksa.'
            : 'Pengembalian kendaraan telah diproses.';

        $this->send(
            user: $rental->user,
            category: 'return',
            title: $hasFine ? 'Pengembalian Diproses dengan Denda' : 'Pengembalian Kendaraan Diproses',
            message: $message,
            actionUrl: '/rentals?rental='.$rental->id,
            metadata: [
                'rental_id' => $rental->id,
                'return_id' => $return->id,
                'late_days' => $return->late_days,
                'fine_amount' => $return->fine_amount,
            ],
        );
    }

    public function accountRegistered(User $user): void
    {
        $this->send(
            user: $user,
            category: 'account',
            title: 'Selamat Datang di Rental Karsa',
            message: 'Akun kamu berhasil dibuat dan siap digunakan untuk melakukan rental.',
            actionUrl: '/rentals',
        );
    }

    /**
     * Send a payment-specific email without allowing mail transport failures
     * to roll back a successfully stored payment or verification decision.
     */
    private function sendPaymentEmail(Payment $payment): void
    {
        try {
            $payment->loadMissing('rental.user');
            $user = $payment->rental?->user;

            if (! $user || ! filter_var($user->email, FILTER_VALIDATE_EMAIL)) {
                Log::warning('Email pembayaran dilewati karena alamat email pengguna tidak valid.', [
                    'payment_id' => $payment->id,
                    'user_id' => $user?->id,
                ]);

                return;
            }

            $typeLabel = match ($payment->payment_type) {
                'dp' => 'Down Payment (DP)',
                'settlement' => 'Pelunasan',
                'fine' => 'Pembayaran denda',
                default => ucfirst((string) $payment->payment_type),
            };

            $methodLabel = match ($payment->payment_method) {
                'transfer' => 'Transfer bank',
                'qris' => 'QRIS',
                'cash' => 'Tunai',
                default => ucfirst((string) $payment->payment_method),
            };

            if ($payment->status === 'pending') {
                $statusLabel = 'Pembayaran diterima, menunggu verifikasi';
                $statusMessage = 'Data pembayaran kamu sudah kami terima. Pembayaran ini belum dinyatakan lunas dan sedang menunggu pemeriksaan admin.';
                $subject = 'Pembayaran diterima - '.$payment->rental->booking_code;
            } elseif ($payment->status === 'verified') {
                $statusLabel = 'Pembayaran berhasil diverifikasi';
                $statusMessage = 'Pembayaran kamu telah diperiksa dan dinyatakan valid oleh admin Rental Karsa.';
                $subject = 'Pembayaran terverifikasi - '.$payment->rental->booking_code;
            } else {
                $statusLabel = 'Pembayaran belum dapat diverifikasi';
                $statusMessage = 'Pembayaran kamu belum dapat kami terima. Silakan periksa alasan penolakan dan lakukan tindak lanjut melalui akun Rental Karsa.';
                $subject = 'Pembaruan pembayaran - '.$payment->rental->booking_code;
            }

            Mail::to($user->email)->queue(new PaymentStatusMail(
                customerName: $user->name,
                bookingCode: $payment->rental->booking_code,
                paymentId: (int) $payment->id,
                paymentTypeLabel: $typeLabel,
                paymentMethodLabel: $methodLabel,
                formattedAmount: number_format((float) $payment->amount, 0, ',', '.'),
                statusLabel: $statusLabel,
                statusMessage: $statusMessage,
                rejectionReason: $payment->status === 'rejected' ? $payment->rejection_reason : null,
                paymentDate: $payment->created_at?->timezone(config('app.timezone'))->format('d/m/Y H:i'),
                subjectLine: $subject,
            ));
        } catch (Throwable $e) {
            Log::error('Gagal mengirim email status pembayaran.', [
                'payment_id' => $payment->id,
                'user_id' => $payment->rental?->user?->id,
                'status' => $payment->status,
                'error' => $e->getMessage(),
            ]);
        }
    }

    private function rentalMetadata(Rental $rental): array
    {
        return [
            'rental_id' => $rental->id,
            'booking_code' => $rental->booking_code,
        ];
    }

    private function paymentMetadata(Payment $payment): array
    {
        return [
            'payment_id' => $payment->id,
            'rental_id' => $payment->rental_id,
            'payment_type' => $payment->payment_type,
            'status' => $payment->status,
        ];
    }
}
