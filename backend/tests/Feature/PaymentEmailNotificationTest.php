<?php

namespace Tests\Feature;

use App\Mail\PaymentStatusMail;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentEmailNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_payment_submission_and_admin_verification_email_the_rental_owner(): void
    {
        Mail::fake();

        $customer = User::factory()->create([
            'name' => 'Customer Test',
            'email' => 'customer.real@example.net',
        ]);
        $rental = $this->createRental($customer);

        Sanctum::actingAs($customer);
        $this->postJson('/api/payments', [
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'cash',
            'amount' => 30000,
        ])->assertCreated();

        Mail::assertQueued(PaymentStatusMail::class, function (PaymentStatusMail $mail) use ($customer, $rental): bool {
            return $mail->hasTo($customer->email)
                && $mail->bookingCode === $rental->booking_code
                && $mail->statusLabel === 'Pembayaran diterima, menunggu verifikasi'
                && $mail->formattedAmount === '30.000';
        });

        $payment = Payment::query()->where('rental_id', $rental->id)->firstOrFail();
        $admin = User::factory()->create(['role' => 'admin']);

        Sanctum::actingAs($admin);
        $this->putJson("/api/admin/payments/{$payment->id}/verify")
            ->assertOk();

        Mail::assertQueuedCount(2);
        Mail::assertQueued(PaymentStatusMail::class, function (PaymentStatusMail $mail) use ($customer, $rental): bool {
            return $mail->hasTo($customer->email)
                && $mail->bookingCode === $rental->booking_code
                && $mail->statusLabel === 'Pembayaran berhasil diverifikasi';
        });
    }

    public function test_rejected_payment_email_contains_the_admin_reason(): void
    {
        Mail::fake();

        $customer = User::factory()->create(['email' => 'another.customer@example.org']);
        $rental = $this->createRental($customer);
        $payment = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 30000,
            'payment_proof' => null,
            'status' => 'pending',
        ]);
        $admin = User::factory()->create(['role' => 'admin']);

        Sanctum::actingAs($admin);
        $this->putJson("/api/admin/payments/{$payment->id}/reject", [
            'rejection_reason' => 'Bukti pembayaran tidak terbaca.',
        ])->assertOk();

        Mail::assertQueued(PaymentStatusMail::class, function (PaymentStatusMail $mail) use ($customer): bool {
            return $mail->hasTo($customer->email)
                && $mail->statusLabel === 'Pembayaran belum dapat diverifikasi'
                && $mail->rejectionReason === 'Bukti pembayaran tidak terbaca.';
        });
    }

    private function createRental(User $user): Rental
    {
        return Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => $user->id,
            'grand_total' => 100000,
            'status' => 'pending',
        ]);
    }
}
