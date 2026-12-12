<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Covers the go-public hardening: rate limiting, private proof storage,
 * past-date rejection, full-payment handover, PII masking, CORS and headers.
 */
class GoPublicHardeningTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_is_rate_limited_after_five_failed_attempts(): void
    {
        $email = 'rate.limit@example.test';
        User::factory()->create(['email' => $email, 'password' => 'CorrectPass123!']);

        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/login', [
                'email' => $email,
                'password' => 'wrong',
            ])->assertUnprocessable();
        }

        $this->postJson('/api/auth/login', [
            'email' => $email,
            'password' => 'CorrectPass123!',
        ])->assertStatus(429);
    }

    public function test_register_is_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/api/auth/register', [
                'name' => "Flood {$i}",
                'email' => "flood{$i}@example.test",
                'password' => 'StrongPass123!',
                'password_confirmation' => 'StrongPass123!',
            ])->assertCreated();
        }

        $this->postJson('/api/auth/register', [
            'name' => 'Flood Overflow',
            'email' => 'flood-overflow@example.test',
            'password' => 'StrongPass123!',
            'password_confirmation' => 'StrongPass123!',
        ])->assertStatus(429);
    }

    public function test_checkout_rejects_a_start_date_in_the_past(): void
    {
        $user = User::factory()->create();
        $vehicle = $this->createVehicle();
        Sanctum::actingAs($user);

        $this->postJson('/api/rentals/checkout', [
            'items' => [[
                'vehicle_id' => $vehicle->id,
                'start_date' => now()->subDay()->toDateString(),
                'end_date' => now()->addDay()->toDateString(),
            ]],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors('items.0.start_date');
    }

    public function test_payment_proof_is_stored_privately_and_requires_authorisation(): void
    {
        Storage::fake('local');
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $rental = $this->createRental($owner, 100000);
        Sanctum::actingAs($owner);

        $response = $this->post('/api/payments', [
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 30000,
            'payment_proof' => UploadedFile::fake()->image('proof.jpg'),
        ], ['Accept' => 'application/json'])->assertCreated();

        $paymentId = $response->json('payment.id');
        $proofPath = $response->json('payment.payment_proof');

        // Stored on the private disk, never on the public disk.
        Storage::disk('local')->assertExists($proofPath);
        Storage::disk('public')->assertMissing($proofPath);

        // No public URL is exposed.
        $this->assertNull($response->json('payment.proof_url'));

        // Owner can read it.
        $this->get("/api/payments/{$paymentId}/proof", ['Accept' => 'application/json'])
            ->assertOk();

        // Another customer cannot.
        Sanctum::actingAs($other);
        $this->get("/api/payments/{$paymentId}/proof", ['Accept' => 'application/json'])
            ->assertForbidden();

        // Admin can.
        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->get("/api/payments/{$paymentId}/proof", ['Accept' => 'application/json'])
            ->assertOk();
    }

    public function test_handover_is_rejected_until_the_rental_is_paid_in_full(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $rental = $this->createRental(User::factory()->create(), 100000);
        $rental->update(['status' => 'approved']);

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'cash',
            'amount' => 30000,
            'status' => 'verified',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/rentals/{$rental->id}/handover")
            ->assertUnprocessable()
            ->assertJsonValidationErrors('payment');

        $this->assertDatabaseHas('rentals', ['id' => $rental->id, 'status' => 'approved']);

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'settlement',
            'payment_method' => 'cash',
            'amount' => 70000,
            'status' => 'verified',
        ]);

        $this->actingAs($admin, 'sanctum')
            ->putJson("/api/admin/rentals/{$rental->id}/handover")
            ->assertOk();

        $this->assertDatabaseHas('rentals', ['id' => $rental->id, 'status' => 'active']);
    }

    public function test_auth_responses_do_not_expose_the_national_id_number(): void
    {
        $user = User::factory()->create([
            'email' => 'pii@example.test',
            'password' => 'StrongPass123!',
            'id_card_number' => '3501234567890001',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => 'pii@example.test',
            'password' => 'StrongPass123!',
        ])
            ->assertOk()
            ->assertJsonMissingPath('user.id_card_number')
            ->assertJsonMissingPath('user.google_id');

        Sanctum::actingAs($user);
        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonMissingPath('user.id_card_number');
    }

    public function test_login_is_case_insensitive_on_the_email(): void
    {
        User::factory()->create([
            'email' => 'MixedCase@Example.test',
            'password' => 'StrongPass123!',
        ]);

        $this->postJson('/api/auth/login', [
            'email' => 'mixedcase@example.test',
            'password' => 'StrongPass123!',
        ])->assertOk()->assertJsonStructure(['token', 'user']);
    }

    public function test_security_headers_are_present(): void
    {
        $response = $this->getJson('/api/vehicles');

        $response->assertHeader('X-Content-Type-Options', 'nosniff');
        $response->assertHeader('X-Frame-Options', 'DENY');
        $this->assertFalse($response->headers->has('X-Powered-By'));
    }

    public function test_validation_errors_are_returned_as_json_without_a_stack_trace(): void
    {
        $response = $this->postJson('/api/auth/login', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);

        $this->assertArrayNotHasKey('trace', $response->json());
        $this->assertArrayNotHasKey('file', $response->json());
    }

    private function createRental(User $user, int $grandTotal): Rental
    {
        $vehicle = $this->createVehicle();

        $rental = Rental::create([
            'booking_code' => 'RNT-'.fake()->unique()->bothify('######'),
            'user_id' => $user->id,
            'grand_total' => $grandTotal,
            'status' => 'pending',
        ]);

        RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => now()->addDays(5)->toDateString(),
            'end_date' => now()->addDays(6)->toDateString(),
            'total_days' => 1,
            'subtotal' => $grandTotal,
            'status' => 'pending',
        ]);

        return $rental;
    }

    private function createVehicle(): Vehicle
    {
        $category = Category::create([
            'name' => 'Category '.fake()->unique()->word(),
            'slug' => fake()->unique()->slug(),
        ]);

        return Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Vehicle '.fake()->unique()->word(),
            'license_plate' => 'DK '.fake()->unique()->numberBetween(1000, 9999).' TEST',
            'daily_rate' => 100000,
            'status' => 'available',
        ]);
    }
}
