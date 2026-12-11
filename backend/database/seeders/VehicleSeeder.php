<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class VehicleSeeder extends Seeder
{
    public function run(): void
    {
        $vehicles = [
            // MPV (Kategori 1)
            ['category_id' => 1, 'name' => 'Toyota All New Avanza', 'license_plate' => 'DK 1420 AB', 'daily_rate' => 350000],
            ['category_id' => 1, 'name' => 'Mitsubishi Xpander', 'license_plate' => 'DK 2233 CD', 'daily_rate' => 400000],
            ['category_id' => 1, 'name' => 'Suzuki Ertiga Hybrid', 'license_plate' => 'DK 4455 EF', 'daily_rate' => 350000],
            ['category_id' => 1, 'name' => 'Toyota Innova Reborn', 'license_plate' => 'DK 6677 GH', 'daily_rate' => 550000],
            
            // SUV (Kategori 2)
            ['category_id' => 2, 'name' => 'Toyota Fortuner VRZ', 'license_plate' => 'DK 8899 IJ', 'daily_rate' => 800000],
            ['category_id' => 2, 'name' => 'Mitsubishi Pajero Sport', 'license_plate' => 'DK 1122 KL', 'daily_rate' => 850000],
            ['category_id' => 2, 'name' => 'Honda CR-V Turbo', 'license_plate' => 'DK 3344 MN', 'daily_rate' => 750000],
            ['category_id' => 2, 'name' => 'Hyundai Creta', 'license_plate' => 'DK 5566 OP', 'daily_rate' => 500000],
            
            // Minibus (Kategori 3)
            ['category_id' => 3, 'name' => 'HiAce Commuter', 'license_plate' => 'DK 7788 QR', 'daily_rate' => 250000],
            ['category_id' => 3, 'name' => 'Daihatsu Luxio', 'license_plate' => 'DK 9900 ST', 'daily_rate' => 230000],
            ['category_id' => 3, 'name' => 'Daihatsu Gran Max Mini Bus', 'license_plate' => 'DK 1234 UV', 'daily_rate' => 200000],
            
            // Sedan (Kategori 4)
            ['category_id' => 4, 'name' => 'MG 5 GT', 'license_plate' => 'DK 5678 WX', 'daily_rate' => 100000],
            ['category_id' => 4, 'name' => 'Honda Civic RS', 'license_plate' => 'DK 9012 YZ', 'daily_rate' => 150000],
            ['category_id' => 4, 'name' => 'Toyota All New Vios', 'license_plate' => 'DK 3456 AB', 'daily_rate' => 80000],
            ['category_id' => 4, 'name' => 'Mazda 3 Sedan', 'license_plate' => 'DK 7890 CD', 'daily_rate' => 200000],

            // Luxury Car (Kategori 5)
            ['category_id' => 5, 'name' => 'Mercedes-Benz E-Class', 'license_plate' => 'DK 1122 EF', 'daily_rate' => 1500000],
            ['category_id' => 5, 'name' => 'BMW 5 Series', 'license_plate' => 'DK 3344 GH', 'daily_rate' => 1600000],
            ['category_id' => 5, 'name' => 'Porsche 911', 'license_plate' => 'DK 5566 IJ', 'daily_rate' => 1700000],
            ['category_id' => 5, 'name' => 'Lamborghini Gallardo', 'license_plate' => 'DK 7788 KL', 'daily_rate' => 1800000],

            // Hybrid & EV (Kategori 6)
            ['category_id' => 6, 'name' => 'Toyota Prius', 'license_plate' => 'DK 9900 MN', 'daily_rate' => 600000],
            ['category_id' => 6, 'name' => 'Honda Insight', 'license_plate' => 'DK 1234 OP', 'daily_rate' => 650000],
            ['category_id' => 6, 'name' => 'Nissan Leaf', 'license_plate' => 'DK 5678 QR', 'daily_rate' => 700000],
            ['category_id' => 6, 'name' => 'Hyundai Ioniq Electric', 'license_plate' => 'DK 9012 ST', 'daily_rate' => 750000],
        ];

        foreach ($vehicles as $vehicle) {
            $vehicle['status'] = 'available';
            $vehicle['image_url'] = null;
            $vehicle['created_at'] = Carbon::now();
            $vehicle['updated_at'] = Carbon::now();
            DB::table('vehicles')->insert($vehicle);
        }
    }
}