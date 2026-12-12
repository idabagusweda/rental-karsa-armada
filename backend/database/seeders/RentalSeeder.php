<?php

namespace Database\Seeders;

use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class RentalSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('rentals')->insert([
            [
                'id' => 1,
                'booking_code' => 'INV-202610-001',
                'user_id' => 2, // Budi Santoso
                'grand_total' => 1590000.00,
                'status' => 'completed',
                'notes' => 'Sewa liburan keluarga',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 2,
                'booking_code' => 'INV-202610-002',
                'user_id' => 3, // Siti Rahmawati
                'grand_total' => 840000.00,
                'status' => 'completed',
                'notes' => 'Sewa keliling kota',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 3,
                'booking_code' => 'INV-202610-003',
                'user_id' => 4, // Dewa Pratama
                'grand_total' => 2400000.00,
                'status' => 'completed',
                'notes' => 'Sewa perjalanan luar kota',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 4,
                'booking_code' => 'INV-202610-004',
                'user_id' => 5, // Kevin Wijaya
                'grand_total' => 1500000.00,
                'status' => 'completed',
                'notes' => 'Sewa mudik singkat',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 5,
                'booking_code' => 'INV-202610-005',
                'user_id' => 6, // Made Suardana
                'grand_total' => 600000.00,
                'status' => 'completed',
                'notes' => 'Sewa operasional bisnis',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
        ]);
    }
}
