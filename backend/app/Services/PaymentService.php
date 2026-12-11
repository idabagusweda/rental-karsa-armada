<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\Rental;
use App\Models\ReturnModel;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PaymentService
{
    public function create(User $user, array $data): Payment
    {
        return DB::transaction(function () use ($user, $data) {
            $rental = Rental::query()
                ->where('id', $data['rental_id'])
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->first();

            if (! $rental) {
                $this->fail(
                    'rental_id',
                    'Rental tidak ditemukan atau bukan milik user yang sedang login.'
                );
            }

            if ($rental->status === 'cancelled') {
                $this->fail(
                    'rental_id',
                    'Rental yang sudah dibatalkan tidak dapat dibayar.'
                );
            }

            $amount = round((float) $data['amount'], 2);
            $this->assertPaymentAllowed($rental, $data['payment_type'], $amount);

            $payment = Payment::create([
                'rental_id' => $rental->id,
                'payment_type' => $data['payment_type'],
                'payment_method' => $data['payment_method'],
                'amount' => $amount,
                'payment_proof' => isset($data['payment_proof'])
                    ? $data['payment_proof']->store('payment-proofs', 'public')
                    : null,
                'status' => 'pending',
            ]);

            return $payment->load('rental');
        });
    }

    private function assertPaymentAllowed(Rental $rental, string $type, float $amount): void
    {
        $eps = 1.0;
        $active = $rental->payments()
            ->whereIn('status', ['pending', 'verified'])
            ->get();
        $rp = fn (float $number): string => 'Rp '.number_format($number, 0, ',', '.');

        if ($type === 'fine') {
            $totalFine = (float) ReturnModel::whereHas(
                'rentalItem',
                fn ($query) => $query->where('rental_id', $rental->id)
            )->sum('fine_amount');

            if ($totalFine <= 0) {
                $this->fail('payment_type', 'Rental ini tidak memiliki denda.');
            }

            $remaining = $totalFine
                - (float) $active->where('payment_type', 'fine')->sum('amount');

            if ($amount > $remaining + $eps) {
                $this->fail(
                    'amount',
                    'Nominal melebihi sisa denda ('.$rp($remaining).').'
                );
            }

            return;
        }

        $rentPayments = $active->whereIn('payment_type', ['dp', 'settlement']);
        $grandTotal = (float) $rental->grand_total;
        $remaining = $grandTotal - (float) $rentPayments->sum('amount');

        if ($amount > $remaining + $eps) {
            $this->fail(
                'amount',
                'Nominal melebihi sisa tagihan ('.$rp(max(0, $remaining)).').'
            );
        }

        if ($type === 'dp') {
            if ($rentPayments->where('payment_type', 'dp')->isNotEmpty()) {
                $this->fail('payment_type', 'DP sudah pernah diajukan untuk rental ini.');
            }

            $minimum = $grandTotal * config('rental.dp_min_percent', 30) / 100;

            if ($amount + $eps < $minimum) {
                $this->fail('amount', 'DP minimal '.$rp($minimum).'.');
            }
        }

        if ($type === 'settlement') {
            if ($active->where('payment_type', 'dp')->where('status', 'verified')->isEmpty()) {
                $this->fail(
                    'payment_type',
                    'Pelunasan hanya dapat dilakukan setelah DP terverifikasi.'
                );
            }

            if ($active->where('payment_type', 'settlement')->where('status', 'pending')->isNotEmpty()) {
                $this->fail(
                    'payment_type',
                    'Masih ada pelunasan yang menunggu verifikasi.'
                );
            }
        }
    }

    private function fail(string $field, string $message): never
    {
        throw ValidationException::withMessages([$field => [$message]]);
    }

    public function verify(User $admin, Payment $payment, array $data): Payment
    {
        if ($admin->role !== 'admin') {
            throw ValidationException::withMessages([
                'authorization' => ['Hanya admin yang dapat memverifikasi pembayaran.'],
            ]);
        }

        return DB::transaction(function () use ($admin, $payment, $data) {
            $rental = Rental::query()
                ->lockForUpdate()
                ->findOrFail($payment->rental_id);
            $payment = Payment::query()
                ->lockForUpdate()
                ->findOrFail($payment->id);

            if ($rental->status === 'cancelled') {
                throw ValidationException::withMessages([
                    'payment' => ['Pembayaran dari rental yang dibatalkan tidak dapat diproses.'],
                ]);
            }

            if ($payment->status !== 'pending') {
                throw ValidationException::withMessages([
                    'payment' => ['Pembayaran ini sudah diproses sebelumnya.'],
                ]);
            }

            $payment->update([
                'status' => $data['status'],
                'rejection_reason' => $data['rejection_reason'] ?? null,
                'verified_by' => $admin->id,
            ]);

            // Hanya DP yang memindahkan rental ke approved. Pelunasan dan denda
            // hanya mengubah status pembayaran; lifecycle berikutnya adalah handover.
            if ($data['status'] === 'verified' && $payment->payment_type === 'dp') {
                $rental->update([
                    'status' => 'approved',
                ]);
            }

            // A pending rental is reserved only while its initial payment is
            // being reviewed. Once an admin rejects that payment, release its
            // booking immediately so another customer can rent the vehicle.
            // This intentionally does not affect settlement or fine payments:
            // those belong to rentals that have already progressed past pending.
            if ($data['status'] === 'rejected' && $rental->status === 'pending') {
                $rental->update([
                    'status' => 'cancelled',
                ]);

                $rental->payments()
                    ->where('status', 'pending')
                    ->update([
                        'status' => 'rejected',
                        'rejection_reason' => 'Rental dibatalkan otomatis karena pembayaran ditolak.',
                    ]);
            }

            return $payment->fresh(['rental', 'verifier']);
        });
    }
}
