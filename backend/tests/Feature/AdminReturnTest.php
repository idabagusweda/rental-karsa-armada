<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminReturnTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    public function test_admin_cannot_process_a_return_in_the_future(): void
    {
        Carbon::setTestNow('2026-10-20 12:00:00');
        $admin = User::factory()->create(['role' => 'admin']);
        $rentalItem = $this->createActiveRentalItem();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/returns', [
                'rental_item_id' => $rentalItem->id,
                'return_date' => '2026-10-21',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('return_date');
    }

    public function test_admin_cannot_process_a_return_before_rental_start_date(): void
    {
        Carbon::setTestNow('2026-10-20 12:00:00');
        $admin = User::factory()->create(['role' => 'admin']);
        $rentalItem = $this->createActiveRentalItem();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/returns', [
                'rental_item_id' => $rentalItem->id,
                'return_date' => '2026-10-09',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('return_date');

        $this->assertDatabaseMissing('returns', [
            'rental_item_id' => $rentalItem->id,
        ]);
    }

    public function test_admin_return_counts_calendar_days_late_for_the_fine(): void
    {
        Carbon::setTestNow('2026-10-20 12:00:00');
        $admin = User::factory()->create(['role' => 'admin']);
        $rentalItem = $this->createActiveRentalItem();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/returns', [
                'rental_item_id' => $rentalItem->id,
                'return_date' => '2026-10-14',
            ])
            ->assertCreated()
            ->assertJsonPath('return.late_days', 2)
            ->assertJsonPath('return.fine_amount', '200000.00');
    }

    public function test_return_records_fine_without_creating_a_payment_row(): void
    {
        Carbon::setTestNow('2026-10-20 12:00:00');
        $admin = User::factory()->create(['role' => 'admin']);
        $rentalItem = $this->createActiveRentalItem();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/returns', [
                'rental_item_id' => $rentalItem->id,
                'return_date' => '2026-10-14',
            ])
            ->assertCreated()
            ->assertJsonPath('return.fine_amount', '200000.00');

        $this->assertDatabaseHas('returns', [
            'rental_item_id' => $rentalItem->id,
            'fine_amount' => 200000,
        ]);
        $this->assertDatabaseCount('payments', 0);
    }

    private function createActiveRentalItem(): RentalItem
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
            'status' => 'rented',
        ]);
        $rental = Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => User::factory()->create()->id,
            'grand_total' => 100000,
            'status' => 'active',
        ]);

        return RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-10-10',
            'end_date' => '2026-10-12',
            'total_days' => 2,
            'subtotal' => 100000,
            'status' => 'active',
        ]);
    }
}
