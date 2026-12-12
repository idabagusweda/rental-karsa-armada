<?php

namespace Tests\Feature;

use App\Models\Payment;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class AdminGuardTest extends TestCase
{
    use RefreshDatabase;

    /** Endpoint admin yang wajib dilindungi middleware is_admin. */
    public static function adminEndpoints(): array
    {
        return [
            ['postJson', '/api/admin/vehicles'],
            ['putJson', '/api/admin/vehicles/{vehicle}'],
            ['deleteJson', '/api/admin/vehicles/{vehicle}'],
            ['getJson', '/api/admin/payments'],
            ['putJson', '/api/admin/payments/{payment}/verify'],
            ['putJson', '/api/admin/payments/{payment}/reject'],
            ['getJson', '/api/admin/rentals'],
            ['putJson', '/api/admin/rentals/{rental}/handover'],
            ['getJson', '/api/admin/returns'],
            ['postJson', '/api/admin/returns'],
            ['postJson', '/api/admin/categories'],
            ['postJson', '/api/admin/addons'],
        ];
    }

    /**
     * Ganti placeholder {vehicle}/{payment}/{rental} dengan id nyata supaya
     * route-model binding berhasil dan middleware is_admin yang menjawab.
     */
    private function resolveUrl(string $url): string
    {
        $vehicle = $this->vehicle(100000);
        $rental = $this->rentalWithItem($this->customer(), $vehicle);
        $payment = Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'pending',
        ]);

        return str_replace(
            ['{vehicle}', '{payment}', '{rental}'],
            [$vehicle->id, $payment->id, $rental->id],
            $url,
        );
    }

    #[DataProvider('adminEndpoints')]
    public function test_guest_is_unauthorized_on_admin_endpoints(string $method, string $url): void
    {
        $resolved = $this->resolveUrl($url);

        $this->{$method}($resolved)->assertUnauthorized();
    }

    #[DataProvider('adminEndpoints')]
    public function test_customer_is_forbidden_on_admin_endpoints(string $method, string $url): void
    {
        $resolved = $this->resolveUrl($url);
        Sanctum::actingAs($this->customer());

        $this->{$method}($resolved)->assertForbidden();
    }

    public function test_binding_runs_before_admin_check_so_missing_ids_answer_404(): void
    {
        // Dokumentasi perilaku: id yang tidak ada jatuh ke 404 karena
        // SubstituteBindings berjalan sebelum middleware is_admin.
        // Akses tetap ditolak, tetapi bukan 403.
        Sanctum::actingAs($this->customer());

        $this->putJson('/api/admin/vehicles/999999')->assertNotFound();
    }

    public function test_admin_passes_the_guard(): void
    {
        Sanctum::actingAs($this->admin());

        $this->getJson('/api/admin/payments')->assertOk();
        $this->getJson('/api/admin/rentals')->assertOk();
        $this->getJson('/api/admin/returns')->assertOk();
    }

    public function test_customer_still_accesses_their_own_rentals(): void
    {
        $user = $this->customer();
        $this->rentalWithItem($user, $this->vehicle(100000));
        Sanctum::actingAs($user);

        $this->getJson('/api/rentals')->assertOk();
    }
}
