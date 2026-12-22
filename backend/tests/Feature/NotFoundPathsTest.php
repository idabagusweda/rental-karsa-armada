<?php

namespace Tests\Feature;

use App\Notifications\RentalNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class NotFoundPathsTest extends TestCase
{
    use RefreshDatabase;

    public function test_vehicle_detail_for_missing_id_returns_404(): void
    {
        $this->getJson('/api/vehicles/999999')->assertNotFound();
    }

    public function test_booked_dates_for_missing_vehicle_returns_404(): void
    {
        $this->getJson('/api/vehicles/999999/booked-dates')->assertNotFound();
    }

    public function test_another_users_rental_is_not_exposed(): void
    {
        $owner = $this->customer();
        $rental = $this->rentalWithItem($owner, $this->vehicle(100000));

        Sanctum::actingAs($this->customer());
        $this->getJson("/api/rentals/{$rental->id}")->assertNotFound();
    }

    public function test_invoice_for_another_users_rental_is_forbidden(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000));

        Sanctum::actingAs($this->customer());
        $this->getJson("/api/rentals/{$rental->id}/invoice")->assertForbidden();
    }

    public function test_verify_missing_payment_returns_404(): void
    {
        Sanctum::actingAs($this->admin());

        $this->putJson('/api/admin/payments/999999/verify')->assertNotFound();
    }

    public function test_notification_of_another_user_returns_404(): void
    {
        $owner = $this->customer();
        $owner->notify(new RentalNotification(
            category: 'offer',
            title: 'Test',
            message: 'Test',
        ));
        $notification = $owner->notifications()->first();

        Sanctum::actingAs($this->customer());
        $this->getJson("/api/notifications/{$notification->id}")->assertNotFound();
    }

    public function test_unknown_api_route_returns_404_json(): void
    {
        $this->getJson('/api/nope-tidak-ada')->assertNotFound();
    }

    public function test_protected_customer_routes_require_authentication(): void
    {
        $this->getJson('/api/rentals')->assertUnauthorized();
        $this->postJson('/api/rentals/checkout')->assertUnauthorized();
        $this->postJson('/api/payments')->assertUnauthorized();
        $this->getJson('/api/notifications')->assertUnauthorized();
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }
}
