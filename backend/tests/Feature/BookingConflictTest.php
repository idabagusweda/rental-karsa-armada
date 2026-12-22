<?php

namespace Tests\Feature;

use App\Models\Addon;
use App\Models\Rental;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class BookingConflictTest extends TestCase
{
    use RefreshDatabase;

    private function checkout(int $vehicleId, string $start, string $end): TestResponse
    {
        return $this->postJson('/api/rentals/checkout', [
            'items' => [
                ['vehicle_id' => $vehicleId, 'start_date' => $start, 'end_date' => $end],
            ],
        ]);
    }

    public function test_overlapping_range_for_the_same_vehicle_is_rejected(): void
    {
        $user = $this->customer();
        $vehicle = $this->vehicle(100000);
        Sanctum::actingAs($user);
        $start = Carbon::today()->addDays(10)->toDateString();
        $mid = Carbon::today()->addDays(11)->toDateString();
        $end = Carbon::today()->addDays(12)->toDateString();

        $this->checkout($vehicle->id, $start, $end)->assertCreated();

        Sanctum::actingAs($this->customer());
        $this->checkout($vehicle->id, $mid, Carbon::today()->addDays(13)->toDateString())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('items');
    }

    public function test_range_starting_the_day_after_previous_end_is_allowed(): void
    {
        $vehicle = $this->vehicle(100000);

        Sanctum::actingAs($this->customer());
        $this->checkout($vehicle->id, Carbon::today()->addDays(10)->toDateString(), Carbon::today()->addDays(12)->toDateString())->assertCreated();

        Sanctum::actingAs($this->customer());
        $this->checkout($vehicle->id, Carbon::today()->addDays(13)->toDateString(), Carbon::today()->addDays(15)->toDateString())->assertCreated();
    }

    public function test_cancelled_rental_does_not_block_new_bookings(): void
    {
        $vehicle = $this->vehicle(100000);

        Sanctum::actingAs($this->customer());
        $range = [Carbon::today()->addDays(10)->toDateString(), Carbon::today()->addDays(12)->toDateString()];
        $this->checkout($vehicle->id, $range[0], $range[1])->assertCreated();

        Rental::query()->update(['status' => 'cancelled']);

        Sanctum::actingAs($this->customer());
        $this->checkout($vehicle->id, $range[0], $range[1])->assertCreated();
    }

    public function test_same_vehicle_can_be_booked_by_same_user_in_non_overlapping_range(): void
    {
        $user = $this->customer();
        $vehicle = $this->vehicle(100000);
        Sanctum::actingAs($user);

        $this->checkout($vehicle->id, Carbon::today()->addDays(1)->toDateString(), Carbon::today()->addDays(3)->toDateString())->assertCreated();
        $this->checkout($vehicle->id, Carbon::today()->addDays(4)->toDateString(), Carbon::today()->addDays(6)->toDateString())->assertCreated();

        $this->assertSame(2, Rental::where('user_id', $user->id)->count());
    }

    public function test_maintenance_vehicle_cannot_be_checked_out(): void
    {
        $vehicle = $this->vehicle(100000, 'maintenance');
        Sanctum::actingAs($this->customer());

        $this->checkout($vehicle->id, Carbon::today()->addDays(10)->toDateString(), Carbon::today()->addDays(12)->toDateString())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('items');
    }

    public function test_past_start_date_is_rejected(): void
    {
        $vehicle = $this->vehicle(100000);
        Sanctum::actingAs($this->customer());

        $this->checkout($vehicle->id, Carbon::yesterday()->toDateString(), Carbon::today()->toDateString())
            ->assertUnprocessable()
            ->assertJsonValidationErrors('items.0.start_date');
    }

    public function test_checkout_uses_server_side_addon_price_not_client_value(): void
    {
        $vehicle = $this->vehicle(100000);
        Addon::create([
            'name' => 'Jasa Driver',
            'price' => 150000,
            'price_type' => 'per_day',
            'is_active' => true,
        ]);

        Sanctum::actingAs($this->customer());
        $response = $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => Carbon::today()->addDays(10)->toDateString(),
                'end_date' => Carbon::today()->addDays(12)->toDateString(),
                // Nilai palsu dari klien harus diabaikan.
                'addons' => [['addon_name' => 'Jasa Driver', 'price' => 1]],
            ]],
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('rental_addons', ['price' => 300000]);
        $this->assertDatabaseHas('rentals', ['grand_total' => 500000]);
    }
}
