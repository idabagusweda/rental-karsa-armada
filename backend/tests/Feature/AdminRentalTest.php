<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminRentalTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_list_rentals_with_status_filter_and_relations(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $user = User::factory()->create();
        $rental = $this->createRental($user, 'approved');
        $this->createRental(User::factory()->create(), 'pending');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/admin/rentals?status=approved,active')
            ->assertOk()
            ->assertJsonCount(1, 'rentals')
            ->assertJsonPath('rentals.0.id', $rental->id)
            ->assertJsonPath('rentals.0.user.id', $user->id)
            ->assertJsonMissingPath('rentals.0.user.id_card_number')
            ->assertJsonPath('rentals.0.items.0.vehicle.id', $rental->items[0]->vehicle_id)
            ->assertJsonPath('rentals.0.payments.0.status', 'pending');
    }

    public function test_admin_can_view_a_rental_with_its_relations(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $rental = $this->createRental(User::factory()->create(), 'active');

        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/admin/rentals/{$rental->id}")
            ->assertOk()
            ->assertJsonPath('rental.id', $rental->id)
            ->assertJsonPath('rental.user.id', $rental->user_id)
            ->assertJsonPath('rental.items.0.vehicle.id', $rental->items[0]->vehicle_id)
            ->assertJsonPath('rental.payments.0.id', $rental->payments[0]->id);
    }

    private function createRental(User $user, string $status): Rental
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
        $rental = Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => $user->id,
            'grand_total' => 100000,
            'status' => $status,
        ]);

        RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-10-20',
            'end_date' => '2026-10-21',
            'total_days' => 1,
            'subtotal' => 100000,
            'status' => $status === 'active' ? 'active' : 'pending',
        ]);
        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 50000,
            'status' => 'pending',
        ]);

        return $rental->load('items');
    }
}
