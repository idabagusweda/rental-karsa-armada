<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Payment;
use App\Models\Rental;
use App\Models\RentalAddon;
use App\Models\RentalItem;
use App\Models\ReturnModel;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\InvoiceData;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RentalInvoiceTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_download_invoice_as_pdf(): void
    {
        $user = User::factory()->create();
        $rental = $this->createRental($user);

        Sanctum::actingAs($user);
        $response = $this->get("/api/rentals/{$rental->id}/invoice");

        $response->assertOk()
            ->assertHeader('content-type', 'application/pdf')
            ->assertHeader('content-disposition', 'attachment; filename="Invoice_'.$rental->booking_code.'.pdf"');

        $this->assertStringStartsWith('%PDF', $response->getContent());
    }

    public function test_other_customer_cannot_download_invoice(): void
    {
        $rental = $this->createRental(User::factory()->create());

        Sanctum::actingAs(User::factory()->create());
        $this->getJson("/api/rentals/{$rental->id}/invoice")
            ->assertForbidden();
    }

    public function test_guest_cannot_download_invoice(): void
    {
        $rental = $this->createRental(User::factory()->create());

        $this->getJson("/api/rentals/{$rental->id}/invoice")
            ->assertUnauthorized();
    }

    public function test_admin_can_download_any_invoice(): void
    {
        $rental = $this->createRental(User::factory()->create());

        Sanctum::actingAs(User::factory()->create(['role' => 'admin']));
        $this->get("/api/rentals/{$rental->id}/invoice")
            ->assertOk()
            ->assertHeader('content-type', 'application/pdf');
    }

    public function test_missing_rental_returns_not_found(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->getJson('/api/rentals/999999/invoice')
            ->assertNotFound();
    }

    public function test_invoice_totals_match_rental_endpoint(): void
    {
        $user = User::factory()->create();
        $rental = $this->createRental($user);

        Sanctum::actingAs($user);
        $apiRental = $this->getJson('/api/rentals')->json('data.0');

        $verified = collect($apiRental['payments'])->where('status', 'verified');
        $verifiedBase = $verified
            ->whereIn('payment_type', ['dp', 'settlement'])
            ->sum(fn ($payment) => (float) $payment['amount']);
        $verifiedFine = $verified
            ->where('payment_type', 'fine')
            ->sum(fn ($payment) => (float) $payment['amount']);
        $totalFine = collect($apiRental['items'])
            ->flatMap(fn ($item) => $item['returns'] ?? [])
            ->sum(fn ($return) => (float) $return['fine_amount']);

        $expectedOutstanding = max(0, (float) $apiRental['grand_total'] - $verifiedBase)
            + max(0, $totalFine - $verifiedFine);
        $expectedTotal = (float) $apiRental['grand_total'] + max(0, $totalFine - $verifiedFine);

        $invoice = app(InvoiceData::class)->for($rental);

        $this->assertSame('Rp'.number_format($expectedOutstanding, 0, ',', '.'), $invoice['totals']['outstanding']);
        $this->assertSame('Rp'.number_format($expectedTotal, 0, ',', '.'), $invoice['totals']['grand_total']);
    }

    private function createRental(User $user): Rental
    {
        $category = Category::create([
            'name' => 'Kategori Invoice',
            'slug' => 'kategori-invoice',
        ]);
        $vehicle = Vehicle::create([
            'category_id' => $category->id,
            'name' => 'Toyota Avanza',
            'license_plate' => 'DK 1420 AB',
            'daily_rate' => 200000,
            'status' => 'available',
        ]);
        $rental = Rental::create([
            'booking_code' => 'RNT-INVOICE-TEST',
            'user_id' => $user->id,
            'grand_total' => 500000,
            'status' => 'active',
            'notes' => 'Sewa keluarga.',
        ]);

        $item = RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-11-21',
            'end_date' => '2026-11-22',
            'total_days' => 1,
            'subtotal' => 300000,
            'status' => 'active',
        ]);
        RentalItem::create([
            'rental_id' => $rental->id,
            'vehicle_id' => $vehicle->id,
            'start_date' => '2026-11-21',
            'end_date' => '2026-11-22',
            'total_days' => 1,
            'subtotal' => 200000,
            'status' => 'active',
        ]);
        RentalAddon::create([
            'rental_item_id' => $item->id,
            'addon_name' => 'Asuransi Perjalanan',
            'price' => 100000,
            'quantity' => 1,
            'unit_price' => 100000,
            'price_type' => 'per_day',
        ]);
        ReturnModel::create([
            'rental_item_id' => $item->id,
            'return_date' => '2026-11-23',
            'late_days' => 1,
            'fine_amount' => 50000,
            'damage_notes' => 'Bersih.',
        ]);

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 150000,
            'status' => 'verified',
        ]);
        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'fine',
            'payment_method' => 'qris',
            'amount' => 20000,
            'status' => 'verified',
        ]);
        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'settlement',
            'payment_method' => 'cash',
            'amount' => 100000,
            'status' => 'pending',
        ]);

        return $rental;
    }
}
