<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use App\Models\Vehicle;
use Database\Seeders\NotificationSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NotificationSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_seeds_idempotent_offers_only_for_available_vehicles_and_customers(): void
    {
        $category = Category::create([
            'name' => 'Sport Utility Vehicle',
            'slug' => 'suv',
        ]);
        $availableVehicle = $this->createVehicle($category, 'Toyota Fortuner VRZ', 'available', 800000);
        $this->createVehicle($category, 'Toyota Rush', 'rented', 450000);
        $this->createVehicle($category, 'Vehicle Maintenance', 'maintenance', 300000);
        $deletedVehicle = $this->createVehicle($category, 'Deleted Vehicle', 'available', 250000);
        $deletedVehicle->delete();

        $customer = User::factory()->create(['role' => 'customer']);
        $admin = User::factory()->create(['role' => 'admin']);

        $this->seed(NotificationSeeder::class);
        $this->seed(NotificationSeeder::class);

        $this->assertSame(1, $customer->notifications()->count());
        $this->assertSame(0, $admin->notifications()->count());

        $notification = $customer->notifications()->firstOrFail();
        $this->assertSame('offer', $notification->data['category']);
        $this->assertSame('Penawaran Mobil untuk Kamu', $notification->data['title']);
        $this->assertSame('/vehicles/'.$availableVehicle->id, $notification->data['action_url']);
        $this->assertSame($availableVehicle->id, $notification->data['metadata']['vehicle_id']);
        $this->assertSame('Toyota Fortuner VRZ', $notification->data['metadata']['vehicle_name']);
        $this->assertSame(800000, $notification->data['metadata']['daily_rate']);
        $this->assertSame('suv', $notification->data['metadata']['category_slug']);

        $this->actingAs($customer, 'sanctum')
            ->getJson('/api/notifications?category=offer')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.metadata.vehicle_id', $availableVehicle->id)
            ->assertJsonPath('data.0.action_url', '/vehicles/'.$availableVehicle->id);
    }

    public function test_it_exits_without_creating_notifications_when_fleet_or_customers_are_empty(): void
    {
        $this->seed(NotificationSeeder::class);
        $this->assertDatabaseCount('notifications', 0);

        $category = Category::create([
            'name' => 'MPV',
            'slug' => 'mpv',
        ]);
        $this->createVehicle($category, 'Toyota Avanza', 'available', 350000);

        $this->seed(NotificationSeeder::class);
        $this->assertDatabaseCount('notifications', 0);
    }

    private function createVehicle(Category $category, string $name, string $status, int $dailyRate): Vehicle
    {
        return Vehicle::create([
            'category_id' => $category->id,
            'name' => $name,
            'license_plate' => 'DK '.fake()->unique()->numberBetween(1000, 9999).' TEST',
            'daily_rate' => $dailyRate,
            'status' => $status,
        ]);
    }
}
