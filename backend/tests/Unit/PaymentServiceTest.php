<?php

namespace Tests\Unit;

use App\Models\Payment;
use App\Services\PaymentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class PaymentServiceTest extends TestCase
{
    use RefreshDatabase;

    private PaymentService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(PaymentService::class);
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'payment_method' => 'transfer',
            'payment_type' => 'dp',
        ], $overrides);
    }

    private function assertValidation(string $field, callable $callback): void
    {
        try {
            $callback();
            $this->fail('Expected ValidationException was not thrown.');
        } catch (ValidationException $e) {
            $this->assertArrayHasKey($field, $e->errors());
        }
    }

    public function test_dp_below_thirty_percent_is_rejected(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000)); // grand total 200.000

        $this->assertValidation('amount', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 50000,
        ])));

        $this->assertDatabaseCount('payments', 0);
    }

    public function test_dp_at_exactly_thirty_percent_is_accepted(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $payment = $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 60000,
        ]));

        $this->assertSame('pending', $payment->status);
        $this->assertSame('dp', $payment->payment_type);
    }

    public function test_second_dp_is_rejected(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $this->service->create($user, $this->payload(['rental_id' => $rental->id, 'amount' => 60000]));

        $this->assertValidation('payment_type', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 60000,
        ])));
    }

    public function test_dp_above_remaining_balance_is_rejected(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $this->assertValidation('amount', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 250000,
        ])));
    }

    public function test_settlement_requires_verified_dp(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $this->assertValidation('payment_type', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 140000,
            'payment_type' => 'settlement',
        ])));
    }

    public function test_partial_settlement_is_rejected(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'approved');

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'verified',
        ]);

        // Sisa tagihan 140.000; pelunasan 100.000 harus ditolak.
        $this->assertValidation('amount', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 100000,
            'payment_type' => 'settlement',
        ])));
    }

    public function test_settlement_exactly_clearing_balance_is_accepted(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'approved');

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'verified',
        ]);

        $payment = $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 140000,
            'payment_type' => 'settlement',
        ]));

        $this->assertSame('settlement', $payment->payment_type);
    }

    public function test_fine_payment_requires_an_existing_fine(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'completed', 'returned');

        $this->assertValidation('payment_type', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 10000,
            'payment_type' => 'fine',
        ])));
    }

    public function test_fine_payment_cannot_exceed_remaining_fine(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'completed', 'returned');
        $rental->items->first()->returns()->create([
            'return_date' => '2026-10-13',
            'late_days' => 1,
            'fine_amount' => 100000,
        ]);

        $this->assertValidation('amount', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 150000,
            'payment_type' => 'fine',
        ])));
    }

    public function test_payment_for_another_users_rental_is_rejected(): void
    {
        $owner = $this->customer();
        $intruder = $this->customer();
        $rental = $this->rentalWithItem($owner, $this->vehicle(100000));

        $this->assertValidation('rental_id', fn () => $this->service->create($intruder, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 60000,
        ])));
    }

    public function test_cancelled_rental_cannot_be_paid(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'cancelled');

        $this->assertValidation('rental_id', fn () => $this->service->create($user, $this->payload([
            'rental_id' => $rental->id,
            'amount' => 60000,
        ])));
    }

    public function test_verify_moves_rental_to_approved_only_for_dp(): void
    {
        $admin = $this->admin();
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $dp = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'pending',
        ]);

        $this->service->verify($admin, $dp, ['status' => 'verified']);

        $this->assertSame('approved', $rental->fresh()->status);
    }

    public function test_non_admin_cannot_verify_payment(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $dp = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'pending',
        ]);

        $this->assertValidation('authorization', fn () => $this->service->verify($user, $dp, ['status' => 'verified']));
    }

    public function test_payment_can_only_be_processed_once(): void
    {
        $admin = $this->admin();
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $dp = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'verified',
        ]);

        $this->assertValidation('payment', fn () => $this->service->verify($admin, $dp, ['status' => 'verified']));
    }

    public function test_rejecting_dp_keeps_rental_pending(): void
    {
        $admin = $this->admin();
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $dp = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'pending',
        ]);

        $this->service->verify($admin, $dp, ['status' => 'rejected', 'rejection_reason' => 'Bukti buram.']);

        $this->assertSame('pending', $rental->fresh()->status);
        $this->assertSame('Bukti buram.', $dp->fresh()->rejection_reason);
    }
}
