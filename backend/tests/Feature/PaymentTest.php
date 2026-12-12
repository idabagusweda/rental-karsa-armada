<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\ReturnModel;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class PaymentTest extends TestCase
{
    use RefreshDatabase;

    public function test_customer_cannot_create_a_payment_for_another_users_rental(): void
    {
        $rental = $this->createRental(User::factory()->create(), 100000);
        Sanctum::actingAs(User::factory()->create());

        Storage::fake('local');
        $this->post('/api/payments', $this->paymentPayload($rental), [
            'Accept' => 'application/json',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('rental_id');

        $this->assertDatabaseCount('payments', 0);
    }

    public function test_dp_cannot_exceed_the_rental_grand_total(): void
    {
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        Sanctum::actingAs($user);

        Storage::fake('local');
        $this->post('/api/payments', $this->paymentPayload($rental, 100002), [
            'Accept' => 'application/json',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        $this->assertDatabaseCount('payments', 0);
    }

    public function test_payment_rejects_an_invalid_proof_file(): void
    {
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        Sanctum::actingAs($user);

        $this->post('/api/payments', array_merge($this->paymentPayload($rental), [
            'payment_proof' => UploadedFile::fake()->create('proof.txt', 10, 'text/plain'),
        ]), ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment_proof');
    }

    public function test_payment_proof_is_required_unless_payment_method_is_cash(): void
    {
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        $payload = $this->paymentPayload($rental);
        unset($payload['payment_proof']);
        Sanctum::actingAs($user);

        $this->post('/api/payments', $payload, ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment_proof');

        $payload['payment_method'] = 'cash';
        $this->post('/api/payments', $payload, ['Accept' => 'application/json'])
            ->assertCreated()
            ->assertJsonPath('payment.payment_proof', null);
    }

    public function test_dp_must_meet_minimum_and_cannot_be_submitted_twice_while_pending(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        Sanctum::actingAs($user);

        $this->post('/api/payments', $this->paymentPayload($rental, 29998), [
            'Accept' => 'application/json',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        $this->post('/api/payments', $this->paymentPayload($rental), [
            'Accept' => 'application/json',
        ])->assertCreated();

        $this->post('/api/payments', $this->paymentPayload($rental), [
            'Accept' => 'application/json',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment_type');
    }

    public function test_settlement_requires_verified_dp_and_only_one_pending_settlement(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        Sanctum::actingAs($user);
        $settlementPayload = $this->paymentPayload($rental, 70000, 'settlement');

        $this->post('/api/payments', $settlementPayload, ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment_type');

        $dp = $this->createPendingPayment($rental);
        $dp->update([
            'amount' => 30000,
            'status' => 'verified',
        ]);

        $this->post('/api/payments', $settlementPayload, ['Accept' => 'application/json'])
            ->assertCreated();

        // A second settlement is refused; with the first one pending the whole
        // base bill is already covered, so the remaining-balance guard reports
        // the amount before the duplicate-settlement guard runs.
        $this->post('/api/payments', $settlementPayload, ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');
    }

    public function test_settlement_must_equal_the_remaining_base_bill(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        Sanctum::actingAs($user);

        $dp = $this->createPendingPayment($rental);
        $dp->update(['amount' => 30000, 'status' => 'verified']);

        // 1 rupiah is no longer accepted as "settlement paid".
        $this->post('/api/payments', $this->paymentPayload($rental, 1, 'settlement'), [
            'Accept' => 'application/json',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');
    }

    public function test_fine_payment_cannot_exceed_remaining_fines_or_exist_without_a_fine(): void
    {
        Storage::fake('local');
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        Sanctum::actingAs($user);
        $finePayload = $this->paymentPayload($rental, 10002, 'fine');

        $this->post('/api/payments', $finePayload, ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment_type');

        $rentalItem = $this->createRentalItem($rental);
        ReturnModel::create([
            'rental_item_id' => $rentalItem->id,
            'return_date' => '2026-10-14',
            'late_days' => 1,
            'fine_amount' => 10000,
        ]);

        $this->post('/api/payments', $finePayload, ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('amount');

        $finePayload['amount'] = 10000;
        $this->post('/api/payments', $finePayload, ['Accept' => 'application/json'])
            ->assertCreated();
    }

    public function test_only_verified_dp_changes_rental_status(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $rental = $this->createRental(User::factory()->create(), 100000);

        $dp = $this->createPendingPayment($rental);
        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/payments/{$dp->id}/verify")
            ->assertOk();
        $this->assertDatabaseHas('rentals', [
            'id' => $rental->id,
            'status' => 'approved',
        ]);

        $settlement = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'settlement',
            'payment_method' => 'transfer',
            'amount' => 50000,
            'status' => 'pending',
        ]);
        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/payments/{$settlement->id}/verify")
            ->assertOk();
        $this->assertDatabaseHas('rentals', [
            'id' => $rental->id,
            'status' => 'approved',
        ]);

        $rentalItem = $this->createRentalItem($rental);
        ReturnModel::create([
            'rental_item_id' => $rentalItem->id,
            'return_date' => '2026-10-14',
            'late_days' => 1,
            'fine_amount' => 10000,
        ]);
        $fine = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'fine',
            'payment_method' => 'cash',
            'amount' => 10000,
            'status' => 'pending',
        ]);
        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/payments/{$fine->id}/verify")
            ->assertOk();
        $this->assertDatabaseHas('rentals', [
            'id' => $rental->id,
            'status' => 'approved',
        ]);
    }

    public function test_rejecting_a_pending_payment_keeps_the_rental_pending_so_the_customer_can_retry(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create();
        $rental = $this->createRental($customer, 100000);
        $payment = $this->createPendingPayment($rental);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/payments/{$payment->id}/reject", [
                'rejection_reason' => 'Bukti pembayaran tidak valid.',
            ])
            ->assertOk();

        $this->assertDatabaseHas('payments', [
            'id' => $payment->id,
            'status' => 'rejected',
            'rejection_reason' => 'Bukti pembayaran tidak valid.',
        ]);
        // A rejected proof must not destroy the booking: the customer needs to
        // be able to upload a corrected proof against the same rental.
        $this->assertDatabaseHas('rentals', [
            'id' => $rental->id,
            'status' => 'pending',
        ]);

        Storage::fake('local');
        $this->actingAs($customer, 'sanctum')
            ->post('/api/payments', $this->paymentPayload($rental, 50000, 'dp'), [
                'Accept' => 'application/json',
            ])
            ->assertCreated();
    }

    public function test_admin_cannot_verify_a_payment_for_a_cancelled_rental(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $rental = $this->createRental(User::factory()->create(), 100000);
        $rental->update(['status' => 'cancelled']);
        $payment = $this->createPendingPayment($rental);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/payments/{$payment->id}/verify")
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment');

        $this->assertDatabaseHas('payments', [
            'id' => $payment->id,
            'status' => 'pending',
        ]);
        $this->assertDatabaseHas('rentals', [
            'id' => $rental->id,
            'status' => 'cancelled',
        ]);
    }

    public function test_cancelling_rental_rejects_its_pending_payments(): void
    {
        $user = User::factory()->create();
        $rental = $this->createRental($user, 100000);
        $payment = $this->createPendingPayment($rental);

        $this->actingAs($user, 'sanctum')
            ->putJson("/api/rentals/{$rental->id}/cancel")
            ->assertOk();

        $this->assertDatabaseHas('payments', [
            'id' => $payment->id,
            'status' => 'rejected',
            'rejection_reason' => 'Rental dibatalkan oleh customer.',
        ]);
    }

    private function createRental(User $user, int $grandTotal): Rental
    {
        return Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => $user->id,
            'grand_total' => $grandTotal,
            'status' => 'pending',
        ]);
    }

    private function createPendingPayment(Rental $rental): Payment
    {
        return Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 50000,
            'status' => 'pending',
        ]);
    }

    private function paymentPayload(
        Rental $rental,
        int $amount = 50000,
        string $type = 'dp'
    ): array {
        return [
            'rental_id' => $rental->id,
            'payment_type' => $type,
            'payment_method' => 'transfer',
            'amount' => $amount,
            'payment_proof' => UploadedFile::fake()->image('proof.jpg'),
        ];
    }

    private function createRentalItem(Rental $rental): RentalItem
    {
        $category = Category::create([
            'name' => 'Category '.fake()->unique()->word(),
            'slug' => fake()->unique()->slug(),
        ]);
        $vehicle = Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Vehicle '.fake()->unique()->word(),
            'license_plate' => 'DK '.fake()->unique()->numberBetween(1000, 9999).' TEST',
            'daily_rate' => 100000,
            'status' => 'available',
        ]);

        return RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-10-10',
            'end_date' => '2026-10-12',
            'total_days' => 2,
            'subtotal' => 100000,
            'status' => 'returned',
        ]);
    }
}
