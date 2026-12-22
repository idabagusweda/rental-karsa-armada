<?php

namespace Tests\Unit;

use App\Models\Payment;
use App\Services\InvoiceData;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class InvoiceDataTest extends TestCase
{
    use RefreshDatabase;

    private InvoiceData $invoice;

    protected function setUp(): void
    {
        parent::setUp();
        $this->invoice = app(InvoiceData::class);
    }

    public function test_invoice_uses_branded_issuer_and_footer(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000));

        $data = $this->invoice->for($rental);

        $this->assertSame('Rental Karsa Indonesia', $data['issuer']['name']);
        $this->assertSame('info@rentalkarsa.com', $data['issuer']['email']);
        $this->assertStringContainsString('Rental Karsa', $data['footer']['note']);
        $this->assertStringContainsString('Rental Karsa', $data['footer']['contact']);
    }

    public function test_invoice_translates_payment_type_method_and_status(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'approved');

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'qris',
            'amount' => 60000,
            'status' => 'verified',
        ]);

        $data = $this->invoice->for($rental->fresh());

        $this->assertSame('DP', $data['payments'][0]['type']);
        $this->assertSame('QRIS', $data['payments'][0]['method']);
        $this->assertSame('Terverifikasi', $data['payments'][0]['status']);
    }

    public function test_approved_rental_is_marked_unpaid_while_outstanding(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'approved');

        $data = $this->invoice->for($rental);

        // Grand total 200.000, belum ada pembayaran.
        $this->assertSame(200000.0, $data['totals']['outstanding_raw']);
        $this->assertSame('Belum lunas', $data['invoice']['status']);
        $this->assertNotNull($data['payment_instruction']);
        $this->assertStringContainsString($rental->booking_code, $data['payment_instruction']);
    }

    public function test_fully_paid_rental_has_no_outstanding_or_instruction(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'active');

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 60000,
            'status' => 'verified',
        ]);
        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'settlement',
            'payment_method' => 'transfer',
            'amount' => 140000,
            'status' => 'verified',
        ]);

        $data = $this->invoice->for($rental->fresh());

        $this->assertSame(0.0, (float) $data['totals']['outstanding_raw']);
        $this->assertSame('Lunas', $data['invoice']['status']);
        $this->assertNull($data['payment_instruction']);
    }

    public function test_unpaid_fine_is_included_in_outstanding(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'completed', 'returned');

        $rental->items->first()->returns()->create([
            'return_date' => '2026-10-13',
            'late_days' => 1,
            'fine_amount' => 100000,
        ]);

        Payment::create([
            'rental_id' => $rental->id,
            'payment_type' => 'dp',
            'payment_method' => 'transfer',
            'amount' => 200000,
            'status' => 'verified',
        ]);

        $data = $this->invoice->for($rental->fresh());

        $this->assertSame(100000.0, $data['totals']['fine_raw']);
        $this->assertSame(100000.0, $data['totals']['outstanding_raw']);
    }

    public function test_cancelled_rental_never_shows_payment_instruction(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'cancelled');

        $data = $this->invoice->for($rental);

        $this->assertSame('Dibatalkan', $data['invoice']['status']);
        $this->assertNull($data['payment_instruction']);
    }

    public function test_pending_rental_status_label_matches_dictionary(): void
    {
        $rental = $this->rentalWithItem($this->customer(), $this->vehicle(100000), 'pending');

        $data = $this->invoice->for($rental);

        $this->assertSame('Menunggu persetujuan', $data['order']['status']);
    }

    public function test_item_rows_contain_vehicle_days_and_formatted_totals(): void
    {
        $vehicle = $this->vehicle(100000);
        $rental = $this->rentalWithItem($this->customer(), $vehicle);

        $data = $this->invoice->for($rental);

        $row = $data['items'][0];
        $this->assertSame($vehicle->name, $row['vehicle']);
        $this->assertSame(2, $row['days']);
        $this->assertSame('Rp200.000', $row['subtotal']);
    }
}
