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
                // Proof of payment is private financial data: store it on the
                // private disk and serve it only through an authorised route.
                'payment_proof' => isset($data['payment_proof'])
                    ? $data['payment_proof']->store('payment-proofs', 'local')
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

            // Settlement must clear the remaining base bill exactly. A partial
            // settlement would let a rental look paid off while a balance
            // remains, and handover would then proceed on an unpaid rental.
            if (abs($amount - max(0, $remaining)) > $eps) {
                $this->fail(
                    'amount',
                    'Pelunasan harus sebesar sisa tagihan ('.$rp(max(0, $remaining)).').'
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

            // A rejected initial payment must not destroy the booking. Keep
            // the rental pending so the customer can upload a corrected proof;
            // only the customer's own cancellation or an expiry sweep should
            // cancel a rental.
            if ($data['status'] === 'rejected' && $rental->status === 'pending') {
                $rental->payments()
                    ->where('status', 'pending')
                    ->where('id', '!=', $payment->id)
                    ->update([
                        'status' => 'rejected',
                        'rejection_reason' => 'Pembayaran lain ditolak bersamaan.',
                    ]);
            }

            return $payment->fresh(['rental', 'verifier']);
        });
    }
}
