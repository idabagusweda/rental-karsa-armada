<?php

namespace Tests\Unit;

use App\Models\Payment;
use App\Services\RentalService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Validation\ValidationException;
use Tests\TestCase;

class RentalLifecycleTest extends TestCase
{
    use RefreshDatabase;

    private RentalService $service;

    protected function setUp(): void
    {
        parent::setUp();
        $this->service = app(RentalService::class);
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

    public function test_customer_can_cancel_pending_rental(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));

        $this->service->cancel($user, $rental);

        $this->assertSame('cancelled', $rental->fresh()->status);
    }

    public function test_cancel_rejects_rental_that_is_not_pending(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'approved');

        $this->assertValidation('rental_id', fn () => $this->service->cancel($user, $rental));
        $this->assertSame('approved', $rental->fresh()->status);
    }

    public function test_cancel_rejects_another_users_rental(): void
    {
        $owner = $this->customer();
        $intruder = $this->customer();
        $rental = $this->rentalWithItem($owner, $this->vehicle(100000));

        $this->assertValidation('rental_id', fn () => $this->service->cancel($intruder, $rental));
        $this->assertSame('pending', $rental->fresh()->status);
    }

    public function test_cancel_rejects_pending_payments(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000));
        $payment = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'pending',
        ]);

        $this->service->cancel($user, $rental);

        $this->assertSame('rejected', $payment->fresh()->status);
        $this->assertSame('Rental dibatalkan oleh customer.', $payment->fresh()->rejection_reason);
    }

    public function test_handover_requires_admin_role(): void
    {
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'approved');

        $this->assertValidation('authorization', fn () => $this->service->handover($user, $rental));
    }

    public function test_handover_requires_fully_paid_rental(): void
    {
        $admin = $this->admin();
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'approved');

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'verified',
        ]);

        $this->assertValidation('payment', fn () => $this->service->handover($admin, $rental));
    }

    public function test_handover_requires_approved_status(): void
    {
        $admin = $this->admin();
        $user = $this->customer();
        $rental = $this->rentalWithItem($user, $this->vehicle(100000), 'pending');

        $this->assertValidation('rental', fn () => $this->service->handover($admin, $rental));
    }

    public function test_successful_handover_activates_items_and_marks_vehicles_rented(): void
    {
        $admin = $this->admin();
        $user = $this->customer();
        $vehicle = $this->vehicle(100000);
        $rental = $this->rentalWithItem($user, $vehicle, 'approved');

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'verified',
        ]);
        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'settlement',
            'payment_method' => 'transfer',
            'amount' => 140000,
            'status' => 'verified',
        ]);

        $this->service->handover($admin, $rental);

        $this->assertSame('active', $rental->fresh()->status);
        $this->assertSame('active', $rental->items()->first()->status);
        $this->assertSame('rented', $vehicle->fresh()->status);
    }
}
