<?php

namespace Tests\Feature;

use App\Models\Addon;
use App\Models\Category;
use App\Models\Rental;
use App\Models\RentalAddon;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class AdminAddonTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $customer;

    protected function setUp(): void
    {
        parent::setUp();
        $this->admin = User::factory()->create(['role' => 'admin']);
        $this->customer = User::factory()->create(['role' => 'customer']);
    }

    public function test_customer_can_only_read_active_addons(): void
    {
        Addon::create(['name' => 'Aktif', 'price' => 10000, 'price_type' => 'per_day', 'is_active' => true]);
        Addon::create(['name' => 'Nonaktif', 'price' => 20000, 'price_type' => 'one_time', 'is_active' => false]);

        Sanctum::actingAs($this->customer);
        $this->getJson('/api/addons')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Aktif');
    }

    public function test_customer_cannot_manage_master_addons(): void
    {
        Sanctum::actingAs($this->customer);
        $this->postJson('/api/admin/addons', [
            'name' => 'Ditolak',
            'price' => 10000,
            'price_type' => 'per_day',
        ])->assertForbidden();
    }

    public function test_admin_can_create_update_and_toggle_master_addon(): void
    {
        Sanctum::actingAs($this->admin);

        $this->postJson('/api/admin/addons', [
            'name' => 'Jasa Driver',
            'description' => 'Pengemudi profesional',
            'price' => 150000,
            'price_type' => 'per_day',
        ])->assertCreated()
            ->assertJsonPath('addon.name', 'Jasa Driver')
            ->assertJsonPath('addon.is_active', true);

        $addon = Addon::where('name', 'Jasa Driver')->firstOrFail();

        $this->putJson("/api/admin/addons/{$addon->id}", [
            'name' => 'Jasa Driver Premium',
            'description' => 'Pengemudi profesional premium',
            'price' => 200000,
            'price_type' => 'one_time',
            'is_active' => true,
        ])->assertOk()
            ->assertJsonPath('addon.name', 'Jasa Driver Premium')
            ->assertJsonPath('addon.price_type', 'one_time');

        $this->patchJson("/api/admin/addons/{$addon->id}/status", [
            'is_active' => false,
        ])->assertOk()
            ->assertJsonPath('addon.is_active', false);

        $this->assertDatabaseHas('addons', [
            'id' => $addon->id,
            'name' => 'Jasa Driver Premium',
            'price' => 200000,
            'is_active' => false,
        ]);
    }

    public function test_delete_deactivates_addon_and_preserves_existing_transaction_snapshot(): void
    {
        $addon = Addon::create([
            'name' => 'Asuransi',
            'price' => 50000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);
        $category = Category::create(['name' => 'MPV', 'slug' => 'mpv']);
        $vehicle = Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Avanza',
            'license_plate' => 'DK 1234 AA',
            'daily_rate' => 300000,
            'status' => 'available',
        ]);
        $rental = Rental::create([
            'booking_code' => 'RNT-ADDON-001',
            'user_id' => $this->customer->id,
            'grand_total' => 400000,
            'status' => 'pending',
        ]);
        $item = RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-11-10',
            'end_date' => '2026-11-11',
            'total_days' => 1,
            'subtotal' => 350000,
            'status' => 'pending',
        ]);
        $snapshot = RentalAddon::create([
            'rental_item_id' => $item->id,
            'addon_id' => $addon->id,
            'addon_name' => 'Asuransi saat transaksi',
            'price' => 50000,
            'quantity' => 1,
            'unit_price' => 50000,
            'price_type' => 'per_day',
        ]);

        Sanctum::actingAs($this->admin);
        $this->deleteJson("/api/admin/addons/{$addon->id}")->assertOk();

        $this->assertDatabaseHas('addons', ['id' => $addon->id, 'is_active' => false]);
        $this->assertDatabaseHas('rental_addons', [
            'id' => $snapshot->id,
            'addon_id' => $addon->id,
            'addon_name' => 'Asuransi saat transaksi',
            'price' => 50000,
        ]);
    }

    public function test_admin_addon_validation_rejects_unknown_price_type(): void
    {
        Sanctum::actingAs($this->admin);
        $this->postJson('/api/admin/addons', [
            'name' => 'Invalid',
            'price' => 10000,
            'price_type' => 'per_km',
        ])->assertUnprocessable()->assertJsonValidationErrors('price_type');
    }
}
