<?php

namespace Database\Seeders;

use App\Models\Addon;
use App\Models\RentalItem;
use Illuminate\Database\Seeder;

class RentalAddonSeeder extends Seeder
{
    public function run(): void
    {
        $rentalItems = RentalItem::query()
            ->orderBy('id')
            ->limit(2)
            ->get();

        if ($rentalItems->isEmpty()) {
            return;
        }

        $sampleAddons = [
            ['name' => 'Jasa Driver', 'quantity' => 1],
            ['name' => 'Child Seat', 'quantity' => 1],
        ];

        foreach ($rentalItems as $rentalItem) {
            // Seeder transaksi hanya mengisi item contoh yang belum memiliki snapshot add-on.
            if ($rentalItem->addons()->exists()) {
                continue;
            }

            foreach ($sampleAddons as $sample) {
                $masterAddon = Addon::query()
                    ->where('name', $sample['name'])
                    ->where('is_active', true)
                    ->first();

                if (! $masterAddon) {
                    continue;
                }

                $quantity = $sample['quantity'];
                $durationFactor = $masterAddon->price_type === 'per_day'
                    ? max(1, (int) $rentalItem->total_days)
                    : 1;

                $rentalItem->addons()->firstOrCreate(
                    ['addon_name' => $masterAddon->name],
                    [
                        'addon_id' => $masterAddon->id,
                        'price' => (float) $masterAddon->price * $quantity * $durationFactor,
                        'quantity' => $quantity,
                        'unit_price' => $masterAddon->price,
                        'price_type' => $masterAddon->price_type,
                    ]
                );
            }
        }
    }
}
