<?php

namespace Tests;

use App\Models\Category;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** User dengan role customer. */
    protected function customer(): User
    {
        return User::factory()->create(['role' => 'customer']);
    }

    /** User dengan role admin. */
    protected function admin(): User
    {
        return User::factory()->create(['role' => 'admin']);
    }

    /** Kendaraan tersedia dengan tarif harian tertentu. */
    protected function vehicle(int $dailyRate = 100000, string $status = 'available'): Vehicle
    {
        $category = Category::create([
            'name' => 'Kategori '.fake()->unique()->word(),
            'slug' => fake()->unique()->slug(),
        ]);

        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Kendaraan '.fake()->unique()->word(),
            'license_plate' => 'DK '.fake()->unique()->numberBetween(1000, 9999).' TST',
            'daily_rate' => $dailyRate,
            'status' => $status,
        ]);
    }

    /** Rental beserta satu item, dengan status rental dan item tertentu. */
    protected function rentalWithItem(
        User $user,
        Vehicle $vehicle,
        string $status = 'pending',
        string $itemStatus = 'pending',
    ): Rental {
        $rental = Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => $user->id,
            'grand_total' => $vehicle->daily_rate * 2,
            'status' => $status,
        ]);

        RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-10-10',
            'end_date' => '2026-10-12',
            'total_days' => 2,
            'subtotal' => $vehicle->daily_rate * 2,
            'status' => $itemStatus,
        ]);

        return $rental->fresh(['items.vehicle']);
    }
}
