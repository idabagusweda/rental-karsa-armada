<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminVehicleTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_cannot_create_a_vehicle_with_rented_status(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = $this->createCategory();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/admin/vehicles', [
                'category_id' => $category->id,
                'name' => 'New vehicle',
                'license_plate' => 'B 2222 TEST',
                'daily_rate' => 100000,
                'status' => 'rented',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');
    }

    public function test_admin_can_update_vehicle_with_a_photo_using_post(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create(['role' => 'admin']);
        $category = $this->createCategory();
        $vehicle = Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Old name',
            'license_plate' => 'B 1234 TEST',
            'daily_rate' => 100000,
            'status' => 'available',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->post("/api/admin/vehicles/{$vehicle->id}", [
                'category_id' => $category->id,
                'name' => 'Updated name',
                'license_plate' => 'B 1234 TEST',
                'daily_rate' => 150000,
                'status' => 'available',
                'image' => UploadedFile::fake()->image('vehicle.jpg'),
            ], ['Accept' => 'application/json'])
            ->assertOk()
            ->assertJsonPath('vehicle.name', 'Updated name');

        $this->assertDatabaseHas('vehicles', [
            'id' => $vehicle->id,
            'name' => 'Updated name',
        ]);
        $this->assertNotNull($vehicle->fresh()->image_url);
        Storage::disk('public')->assertExists($vehicle->fresh()->image_url);
    }

    public function test_admin_cannot_change_vehicle_status_to_rented(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = $this->createCategory();
        $vehicle = $this->createVehicle($category, 'available');

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/vehicles/{$vehicle->id}", [
                'category_id' => $category->id,
                'name' => $vehicle->name,
                'license_plate' => $vehicle->license_plate,
                'daily_rate' => $vehicle->daily_rate,
                'status' => 'rented',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->assertDatabaseHas('vehicles', [
            'id' => $vehicle->id,
            'status' => 'available',
        ]);
    }

    public function test_admin_cannot_change_vehicle_status_from_rented(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = $this->createCategory();
        $vehicle = $this->createVehicle($category, 'rented');

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/vehicles/{$vehicle->id}", [
                'category_id' => $category->id,
                'name' => $vehicle->name,
                'license_plate' => $vehicle->license_plate,
                'daily_rate' => $vehicle->daily_rate,
                'status' => 'available',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('status');

        $this->assertDatabaseHas('vehicles', [
            'id' => $vehicle->id,
            'status' => 'rented',
        ]);
    }

    public function test_admin_can_save_an_unchanged_rented_status(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $category = $this->createCategory();
        $vehicle = $this->createVehicle($category, 'rented');

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/vehicles/{$vehicle->id}", [
                'category_id' => $category->id,
                'name' => 'Renamed vehicle',
                'license_plate' => $vehicle->license_plate,
                'daily_rate' => $vehicle->daily_rate,
                'status' => 'rented',
            ])
            ->assertOk()
            ->assertJsonPath('vehicle.status', 'rented');
    }

    private function createCategory(): Category
    {
        return Category::create([
            'name' => 'SUV',
            'slug' => fake()->unique()->slug(),
        ]);
    }

    private function createVehicle(Category $category, string $status): Vehicle
    {
        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Test vehicle',
            'license_plate' => 'B '.fake()->unique()->numberBetween(1000, 9999).' TEST',
            'daily_rate' => 100000,
            'status' => $status,
        ]);
    }
}
