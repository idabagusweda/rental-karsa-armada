<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCategoryTest extends TestCase
{
    use RefreshDatabase;

    protected $admin;
    protected $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->customer = User::factory()->create(['role' => 'customer']);
    }

    public function test_customer_cannot_access_admin_categories()
    {
        $response = $this->actingAs($this->customer, 'sanctum')->postJson('/api/admin/categories', [
            'name' => 'Test',
            'slug' => 'test'
        ]);

        $response->assertStatus(403);
    }

    public function test_admin_can_create_category()
    {
        $response = $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/categories', [
            'name' => 'Mobil Listrik',
            'slug' => 'mobil-listrik',
            'description' => 'Kategori khusus mobil listrik'
        ]);

        $response->assertStatus(201)
                 ->assertJsonPath('category.name', 'Mobil Listrik');

        $this->assertDatabaseHas('categories', ['slug' => 'mobil-listrik']);
    }

    public function test_validation_error_422_when_missing_required_fields()
    {
        $response = $this->actingAs($this->admin, 'sanctum')->postJson('/api/admin/categories', [
            'name' => '',
            'slug' => ''
        ]);

        $response->assertStatus(422)
                 ->assertJsonValidationErrors(['name', 'slug']);
    }

    public function test_admin_cannot_delete_category_with_vehicles()
    {
        $category = Category::create(['name' => 'SUV', 'slug' => 'suv']);
        Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Pajero',
            'license_plate' => 'B 1234 CD',
            'daily_rate' => 500000,
            'status' => 'available'
        ]);

        $response = $this->actingAs($this->admin, 'sanctum')->deleteJson('/api/admin/categories/' . $category->id);

        $response->assertStatus(422);
    }

    public function test_admin_can_delete_empty_category()
    {
        $category = Category::create(['name' => 'Sedan', 'slug' => 'sedan']);

        $response = $this->actingAs($this->admin, 'sanctum')->deleteJson('/api/admin/categories/' . $category->id);

        $response->assertStatus(200);
        $this->assertDatabaseMissing('categories', ['id' => $category->id]);
    }
}