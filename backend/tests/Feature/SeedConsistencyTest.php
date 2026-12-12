<?php

namespace Tests\Feature;

use App\Models\Rental;
use App\Models\ReturnModel;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeedConsistencyTest extends TestCase
{
    use RefreshDatabase;

    public function test_seeded_rentals_match_vehicle_rates_addons_and_payments(): void
    {
        $this->seed();

        $rentals = Rental::with(['items.vehicle', 'items.addons', 'payments'])->get();

        $this->assertNotEmpty($rentals);

        foreach ($rentals as $rental) {
            $itemsTotal = 0.0;

            foreach ($rental->items as $item) {
                $addonsTotal = (float) $item->addons->sum('price');
                $expectedSubtotal = (float) $item->vehicle->daily_rate * $item->total_days + $addonsTotal;

                $this->assertEqualsWithDelta(
                    $expectedSubtotal,
                    (float) $item->subtotal,
                    0.01,
                    "Subtotal item {$item->id} tidak cocok dengan tarif kendaraan + add-on."
                );

                $itemsTotal += (float) $item->subtotal;
            }

            $this->assertEqualsWithDelta(
                $itemsTotal,
                (float) $rental->grand_total,
                0.01,
                "Grand total rental {$rental->id} tidak sama dengan jumlah subtotal item."
            );

            $basePaid = (float) $rental->payments
                ->where('status', 'verified')
                ->whereIn('payment_type', ['dp', 'settlement'])
                ->sum('amount');

            $this->assertLessThanOrEqual(
                (float) $rental->grand_total + 0.01,
                $basePaid,
                "Pembayaran dasar rental {$rental->id} melebihi grand total."
            );

            $totalFine = (float) $rental->items->flatMap->returns->sum('fine_amount');
            $finePaid = (float) $rental->payments
                ->where('status', 'verified')
                ->where('payment_type', 'fine')
                ->sum('amount');

            $this->assertLessThanOrEqual(
                $totalFine + 0.01,
                $finePaid,
                "Pembayaran denda rental {$rental->id} melebihi total denda."
            );
        }
    }

    public function test_seeded_return_fines_follow_late_days_and_daily_rate(): void
    {
        $this->seed();

        $returns = ReturnModel::with('rentalItem.vehicle')->get();

        $this->assertNotEmpty($returns);

        foreach ($returns as $return) {
            $expectedFine = $return->late_days * (float) $return->rentalItem->vehicle->daily_rate;

            $this->assertEqualsWithDelta(
                $expectedFine,
                (float) $return->fine_amount,
                0.01,
                "Denda return {$return->id} tidak cocok dengan jumlah hari telat x tarif harian."
            );
        }
    }
}
