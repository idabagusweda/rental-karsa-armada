<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class RentalItemSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('rental_items')->insert([
            // Item 1: Mobil Avanza untuk Invoice 1 (User: Budi)
            [
                'id' => 1, 'rental_id' => 1, 'vehicle_id' => 1, 
                'start_date' => '2026-10-05', 'end_date' => '2026-10-08', 
                'total_days' => 3, 'subtotal' => 1590000.00, 
                'status' => 'returned',
                'created_at' => Carbon::now(), 'updated_at' => Carbon::now()
            ],
            // Item 2: Mobil MG 5 GT untuk Invoice 2 (User: Siti)
            [
                'id' => 2, 'rental_id' => 2, 'vehicle_id' => 12, 
                'start_date' => '2026-10-05', 'end_date' => '2026-10-08', 
                'total_days' => 3, 'subtotal' => 840000.00, 
                'status' => 'returned',
                'created_at' => Carbon::now(), 'updated_at' => Carbon::now()
            ],
            // Item 3: Mobil Fortuner untuk Invoice 3 (User: Dewa)
            [
                'id' => 3, 'rental_id' => 3, 'vehicle_id' => 5, 
                'start_date' => '2026-10-06', 'end_date' => '2026-10-09', 
                'total_days' => 3, 'subtotal' => 2400000.00, 
                'status' => 'returned',
                'created_at' => Carbon::now(), 'updated_at' => Carbon::now()
            ],
            // Item 4: Mobil Creta untuk Invoice 4 (User: Kevin)
            [
                'id' => 4, 'rental_id' => 4, 'vehicle_id' => 8, 
                'start_date' => '2026-10-06', 'end_date' => '2026-10-09', 
                'total_days' => 3, 'subtotal' => 1500000.00, 
                'status' => 'returned',
                'created_at' => Carbon::now(), 'updated_at' => Carbon::now()
            ],
            // Item 5: Mobil Mazda 3 untuk Invoice 5 (User: Made)
            [
                'id' => 5, 'rental_id' => 5, 'vehicle_id' => 15, 
                'start_date' => '2026-10-05', 'end_date' => '2026-10-08', 
                'total_days' => 3, 'subtotal' => 600000.00, 
                'status' => 'returned',
                'created_at' => Carbon::now(), 'updated_at' => Carbon::now()
            ],
        ]);
    }
}