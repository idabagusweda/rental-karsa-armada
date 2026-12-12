<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\ReturnModel;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationBusinessFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    public function test_registration_and_checkout_create_account_and_transaction_notifications(): void
    {
        $this->postJson('/api/auth/register', [
            'name' => 'Customer Test',
            'email' => 'customer@example.test',
            'password' => 'password',
            'password_confirmation' => 'password',
        ])->assertCreated();

        $customer = User::where('email', 'customer@example.test')->firstOrFail();
        $this->assertSame('account', $customer->notifications()->firstOrFail()->data['category']);

        $vehicle = $this->createVehicle('available');
        $this->actingAs($customer, 'sanctum')
            ->postJson('/api/rentals/checkout', [
                'items' => [[
                    'vehicle_id' => $vehicle->id,
                    'start_date' => now()->addDays(10)->toDateString(),
                    'end_date' => now()->addDays(11)->toDateString(),
                ]],
            ])
            ->assertCreated();

        $this->assertTrue($customer->fresh()->notifications()
            ->where('data->category', 'transaction')
            ->exists());
    }

    public function test_payment_verification_notifies_customer_and_marks_dp_rental_approved(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create();
        $rental = $this->createRental($customer, 'pending');
        $payment = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'cash',
            'amount' => 50000,
            'status' => 'pending',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/payments/{$payment->id}/verify")
            ->assertOk();

        $this->assertSame('approved', $rental->fresh()->status);
        $notification = $customer->fresh()->notifications()
            ->where('data->category', 'payment')
            ->firstOrFail();
        $this->assertSame('payment', $notification->data['category']);
        $this->assertSame('Pembayaran Diverifikasi', $notification->data['title']);
        $this->assertSame('verified', $notification->data['metadata']['status']);
    }

    public function test_rejected_fine_payment_notifies_customer_without_changing_rental_status(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create();
        $rental = $this->createRental($customer, 'completed', 'returned');
        ReturnModel::create([
            'rental_item_id' => $rental->items()->firstOrFail()->id,
            'return_date' => '2026-10-12',
            'late_days' => 1,
            'fine_amount' => 100000,
        ]);
        $payment = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'fine',
            'payment_method' => 'cash',
            'amount' => 100000,
            'status' => 'pending',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/payments/{$payment->id}/reject", [
                'rejection_reason' => 'Bukti pembayaran tidak terbaca.',
            ])
            ->assertOk();

        $this->assertSame('completed', $rental->fresh()->status);
        $notification = $customer->fresh()->notifications()
            ->where('data->category', 'payment')
            ->firstOrFail();
        $this->assertSame('Pembayaran Denda Ditolak', $notification->data['title']);
        $this->assertStringContainsString('Bukti pembayaran tidak terbaca.', $notification->data['message']);
    }

    public function test_handover_and_return_notify_the_customer(): void
    {
        Carbon::setTestNow('2026-10-20 12:00:00');
        $admin = User::factory()->create(['role' => 'admin']);
        $customer = User::factory()->create();
        $rental = $this->createRental($customer, 'approved');

        // Handover is only allowed once the rental is paid in full.
        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'cash',
            'amount' => 100000,
            'status' => 'verified',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/rentals/{$rental->id}/handover")
            ->assertOk();

        $this->assertTrue($customer->fresh()->notifications()
            ->where('data->title', 'Kendaraan Telah Diserahkan')
            ->exists());

        $item = $rental->items()->firstOrFail();
        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/returns', [
                'rental_item_id' => $item->id,
                'return_date' => '2026-10-14',
            ])
            ->assertCreated();

        $notification = $customer->fresh()->notifications()
            ->where('data->category', 'return')
            ->firstOrFail();
        $this->assertSame('return', $notification->data['category']);
        $this->assertSame('Pengembalian Diproses dengan Denda', $notification->data['title']);
        $this->assertSame(2, $notification->data['metadata']['late_days']);
    }

    private function createRental(User $user, string $status, ?string $itemStatus = null): Rental
    {
        $vehicle = $this->createVehicle('available');
        $rental = Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => $user->id,
            'grand_total' => 100000,
            'status' => $status,
        ]);

        RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-10-10',
            'end_date' => '2026-10-12',
            'total_days' => 2,
            'subtotal' => 100000,
            'status' => $itemStatus ?? ($status === 'active' ? 'active' : 'pending'),
        ]);

        return $rental;
    }

    private function createVehicle(string $status): Vehicle
    {
        $category = Category::create([
            'name' => 'Category '.fake()->unique()->word(),
            'slug' => fake()->unique()->slug(),
        ]);

        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Vehicle '.fake()->unique()->word(),
            'license_plate' => 'DK '.fake()->unique()->numberBetween(1000, 9999).' TEST',
            'daily_rate' => 100000,
            'status' => $status,
        ]);
    }
}
