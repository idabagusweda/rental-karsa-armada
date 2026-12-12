<?php

namespace Tests\Feature;

use App\Models\Addon;
use App\Models\Category;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RentalCheckoutTest extends TestCase
{
    use RefreshDatabase;

    public function test_checkout_creates_multi_vehicle_rental_using_master_addons_and_server_prices(): void
    {
        $user = User::factory()->create();
        $firstVehicle = $this->createVehicle(100000);
        $secondVehicle = $this->createVehicle(200000);
        $driver = Addon::create([
            'name' => 'Jasa Driver',
            'price' => 150000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);
        $insurance = Addon::create([
            'name' => 'Asuransi Perjalanan',
            'price' => 50000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/rentals/checkout', [
            'notes' => 'Please prepare both vehicles.',
            'items' => [
                [
                    'vehicle_id' => $firstVehicle->id,
                    'start_date' => $this->date(10),
                    'end_date' => $this->date(12),
                    'addons' => [[
                        'addon_id' => $driver->id,
                        'quantity' => 1,
                        'price' => 1,
                    ]],
                ],
                [
                    'vehicle_id' => $secondVehicle->id,
                    'start_date' => $this->date(20),
                    'end_date' => $this->date(20),
                    'addons' => [[
                        'addon_id' => $insurance->id,
                        'quantity' => 1,
                        'price' => 99999999,
                    ]],
                ],
            ],
        ]);

        $response->assertCreated()
            ->assertJsonPath('rental.status', 'pending')
            ->assertJsonPath('rental.grand_total', '750000.00')
            ->assertJsonCount(2, 'rental.items')
            ->assertJsonPath('rental.items.0.total_days', 2)
            ->assertJsonPath('rental.items.0.subtotal', '500000.00')
            ->assertJsonPath('rental.items.0.addons.0.addon_id', $driver->id)
            ->assertJsonPath('rental.items.0.addons.0.addon_name', 'Jasa Driver')
            ->assertJsonPath('rental.items.0.addons.0.quantity', 1)
            ->assertJsonPath('rental.items.0.addons.0.unit_price', '150000.00')
            ->assertJsonPath('rental.items.0.addons.0.price', '300000.00')
            ->assertJsonPath('rental.items.1.total_days', 1)
            ->assertJsonPath('rental.items.1.subtotal', '250000.00');

        $this->assertDatabaseCount('rentals', 1);
        $this->assertDatabaseCount('rental_items', 2);
        $this->assertDatabaseHas('rental_addons', [
            'rental_item_id' => $response->json('rental.items.0.id'),
            'addon_id' => $driver->id,
            'addon_name' => 'Jasa Driver',
            'quantity' => 1,
            'unit_price' => 150000,
            'price' => 300000,
        ]);
        $this->assertDatabaseHas('rental_addons', [
            'rental_item_id' => $response->json('rental.items.1.id'),
            'addon_id' => $insurance->id,
            'quantity' => 1,
            'price' => 50000,
        ]);
    }

    public function test_checkout_accepts_readme_addon_name_payload_and_ignores_client_price(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle(100000);
        Addon::create([
            'name' => 'Jasa Driver',
            'price' => 150000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(11),
                'addons' => [[
                    'addon_name' => 'Jasa Driver',
                    'price' => 1,
                ]],
            ]],
        ])->assertCreated()
            ->assertJsonPath('rental.items.0.addons.0.addon_name', 'Jasa Driver')
            ->assertJsonPath('rental.items.0.addons.0.quantity', 1)
            ->assertJsonPath('rental.items.0.addons.0.unit_price', '150000.00')
            ->assertJsonPath('rental.items.0.addons.0.price', '150000.00')
            ->assertJsonPath('rental.items.0.subtotal', '250000.00')
            ->assertJsonPath('rental.grand_total', '250000.00');
    }

    public function test_checkout_rejects_unknown_addon_name(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(11),
                'addons' => [['addon_name' => 'Add-on Tidak Ada', 'price' => 1000]],
            ]],
        ])->assertUnprocessable();

        $this->assertDatabaseCount('rentals', 0);
    }

    public function test_checkout_rejects_duplicate_addon_name_in_one_cart(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        Addon::create([
            'name' => 'Jasa Driver',
            'price' => 150000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(11),
                'addons' => [
                    ['addon_name' => 'Jasa Driver', 'quantity' => 1],
                    ['addon_name' => 'jasa driver', 'quantity' => 2],
                ],
            ]],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('items.0.addons');
    }

    public function test_checkout_rejects_same_addon_sent_by_id_and_name(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        $driver = Addon::create([
            'name' => 'Jasa Driver',
            'price' => 150000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(11),
                'addons' => [
                    ['addon_id' => $driver->id, 'quantity' => 1],
                    ['addon_name' => 'Jasa Driver', 'quantity' => 1],
                ],
            ]],
        ])->assertUnprocessable();

        $this->assertDatabaseCount('rentals', 0);
    }

    public function test_checkout_is_also_available_at_rentals_alias_route(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle(100000);
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(10),
            ]],
        ])->assertCreated()
            ->assertJsonPath('rental.items.0.total_days', 1)
            ->assertJsonPath('rental.grand_total', '100000.00');
    }

    public function test_checkout_applies_quantity_and_one_time_price_type(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle(100000);
        $childSeat = Addon::create([
            'name' => 'Child Seat',
            'price' => 30000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);
        $delivery = Addon::create([
            'name' => 'Pengantaran Unit',
            'price' => 75000,
            'price_type' => 'one_time',
            'is_active' => true,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(12),
                'addons' => [
                    ['addon_id' => $childSeat->id, 'quantity' => 2],
                    ['addon_id' => $delivery->id, 'quantity' => 1],
                ],
            ]],
        ])->assertCreated()
            ->assertJsonPath('rental.items.0.addons.0.price', '120000.00')
            ->assertJsonPath('rental.items.0.addons.1.price', '75000.00')
            ->assertJsonPath('rental.items.0.subtotal', '395000.00')
            ->assertJsonPath('rental.grand_total', '395000.00');
    }

    public function test_checkout_rejects_inactive_addon_for_new_rentals(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        $addon = Addon::create([
            'name' => 'Add-on Nonaktif',
            'price' => 10000,
            'price_type' => 'per_day',
            'is_active' => false,
        ]);
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(11),
                'addons' => [['addon_id' => $addon->id, 'quantity' => 1]],
            ]],
        ])->assertUnprocessable();

        $this->assertDatabaseCount('rentals', 0);
    }

    public function test_same_day_rental_is_one_day_and_never_has_a_zero_subtotal(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle(100000);
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(10),
                'end_date' => $this->date(10),
            ]],
        ])->assertCreated()
            ->assertJsonPath('rental.items.0.total_days', 1)
            ->assertJsonPath('rental.items.0.subtotal', '100000.00')
            ->assertJsonPath('rental.grand_total', '100000.00');
    }

    public function test_checkout_rejects_a_date_range_contained_by_an_existing_booking(): void
    {
        $this->assertOverlappingCheckoutIsRejected($this->date(11), $this->date(11));
    }

    public function test_checkout_rejects_a_date_range_that_covers_an_existing_booking(): void
    {
        $this->assertOverlappingCheckoutIsRejected($this->date(9), $this->date(13));
    }

    public function test_checkout_rejects_a_date_range_that_touches_an_existing_booking_edge(): void
    {
        $this->assertOverlappingCheckoutIsRejected($this->date(12), $this->date(14));
    }

    public function test_checkout_allows_a_date_range_after_an_existing_booking(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        $this->createBookedItem($vehicle, $this->date(10), $this->date(12));
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $this->date(13),
                'end_date' => $this->date(15),
            ]],
        ])->assertCreated();
    }

    public function test_checkout_rejects_a_duplicate_vehicle_in_one_cart(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [
                [
                    'vehicle_id' => $vehicle->id,
                    'start_date' => $this->date(10),
                    'end_date' => $this->date(11),
                ],
                [
                    'vehicle_id' => $vehicle->id,
                    'start_date' => $this->date(15),
                    'end_date' => $this->date(16),
                ],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['items.0.vehicle_id', 'items.1.vehicle_id']);
    }

    public function test_checkout_rolls_back_when_any_item_conflicts(): void
    {
        $user = User::factory()->create();
        $availableVehicle = $this->createVehicle();
        $bookedVehicle = $this->createVehicle();
        $this->createBookedItem($bookedVehicle, $this->date(10), $this->date(12));
        $rentalCountBefore = Rental::count();
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [
                [
                    'vehicle_id' => $availableVehicle->id,
                    'start_date' => $this->date(20),
                    'end_date' => $this->date(21),
                ],
                [
                    'vehicle_id' => $bookedVehicle->id,
                    'start_date' => $this->date(11),
                    'end_date' => $this->date(12),
                ],
            ],
        ])->assertUnprocessable();

        $this->assertSame($rentalCountBefore, Rental::count());
        $this->assertDatabaseMissing('rental_items', [
            'vehicle_id' => $availableVehicle->id,
            'start_date' => $this->date(20),
        ]);
    }

    private function assertOverlappingCheckoutIsRejected(string $startDate, string $endDate): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        $this->createBookedItem($vehicle, $this->date(10), $this->date(12));
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => $startDate,
                'end_date' => $endDate,
            ]],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('items');
    }

    /**
     * Fixed calendar dates in the past would now fail the "not in the past"
     * rule, so every fixture is expressed relative to today.
     */
    private function date(int $offsetDays): string
    {
        return now()->addDays($offsetDays)->toDateString();
    }

    private function createVehicle(int $dailyRate = 100000): Vehicle
    {
        $category = Category::create([
            'name' => 'Category '.fake()->unique()->word(),
            'slug' => fake()->unique()->slug(),
        ]);

        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Vehicle '.fake()->unique()->word(),
            'license_plate' => 'DK '.fake()->unique()->numberBetween(1000, 9999).' TEST',
            'daily_rate' => $dailyRate,
            'status' => 'available',
        ]);
    }

    private function createBookedItem(Vehicle $vehicle, string $startDate, string $endDate): RentalItem
    {
        $rental = Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => User::factory()->create()->id,
            'grand_total' => $vehicle->daily_rate,
            'status' => 'pending',
        ]);

        return RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'total_days' => 2,
            'subtotal' => $vehicle->daily_rate * 2,
            'status' => 'pending',
        ]);
    }
}
