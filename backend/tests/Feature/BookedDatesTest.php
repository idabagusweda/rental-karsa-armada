<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BookedDatesTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_returns_only_active_booked_date_ranges(): void
    {
        $vehicle = $this->createVehicle();

        $this->createRentalItem($vehicle, 'pending', 'pending', '2026-10-20', '2026-10-22');
        $this->createRentalItem($vehicle, 'active', 'active', '2026-10-10', '2026-10-12');
        $this->createRentalItem($vehicle, 'cancelled', 'active', '2026-10-14', '2026-10-16');
        $this->createRentalItem($vehicle, 'completed', 'returned', '2026-10-05', '2026-10-08');

        $this->getJson("/api/vehicles/{$vehicle->id}/booked-dates")
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    [
                        'start_date' => '2026-10-10',
                        'end_date' => '2026-10-12',
                    ],
                    [
                        'start_date' => '2026-10-20',
                        'end_date' => '2026-10-22',
                    ],
                ],
            ]);
    }

    public function test_it_returns_an_empty_array_when_the_vehicle_has_no_active_bookings(): void
    {
        $vehicle = $this->createVehicle();

        $this->getJson("/api/vehicles/{$vehicle->id}/booked-dates")
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }

    public function test_it_returns_not_found_when_the_vehicle_does_not_exist(): void
    {
        $this->getJson('/api/vehicles/999999/booked-dates')
            ->assertNotFound();
    }

    private function createVehicle(): Vehicle
    {
        $category = Category::create([
            'name' => 'Test Category',
            'slug' => 'test-category',
        ]);

        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Test Vehicle',
            'license_plate' => 'DK 1234 TEST',
            'daily_rate' => 100000,
            'status' => 'available',
        ]);
    }

    private function createRentalItem(
        Vehicle $vehicle,
        string $rentalStatus,
        string $itemStatus,
        string $startDate,
        string $endDate,
    ): RentalItem {
        $user = User::create([
            'name' => 'Test Customer',
            'email' => 'customer-'.uniqid().'@example.test',
            'password' => 'password',
            'role' => 'customer',
        ]);

        $rental = Rental::create([
            'booking_code' => 'RNT-'.uniqid(),
            'user_id' => $user->id,
            'grand_total' => 200000,
            'status' => $rentalStatus,
        ]);

        return RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => $startDate,
            'end_date' => $endDate,
            'total_days' => 2,
            'subtotal' => 200000,
            'status' => $itemStatus,
        ]);
    }
}
