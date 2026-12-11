<?php

namespace Database\Seeders;

use App\Models\Addon;
use Illuminate\Database\Seeder;

class MasterAddonSeeder extends Seeder
{
    public function run(): void
    {
        $addons = [
            [
                'name' => 'Jasa Driver',
                'description' => 'Layanan pengemudi profesional selama masa sewa.',
                'price' => 150000,
                'price_type' => 'per_day',
            ],
            [
                'name' => 'Asuransi Perjalanan',
                'description' => 'Perlindungan tambahan selama perjalanan.',
                'price' => 50000,
                'price_type' => 'per_day',
            ],
            [
                'name' => 'Child Seat',
                'description' => 'Kursi keselamatan tambahan untuk anak.',
                'price' => 30000,
                'price_type' => 'per_day',
            ],
        ];

        foreach ($addons as $addon) {
            Addon::firstOrCreate(
                ['name' => $addon['name']],
                [
                    'description' => $addon['description'],
                    'price' => $addon['price'],
                    'price_type' => $addon['price_type'],
                    'is_active' => true,
                ]
            );
        }
    }
}
