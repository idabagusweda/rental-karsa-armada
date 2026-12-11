<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class PaymentSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('payments')->insert([
            // DP 30% dari grand total Invoice 1 (1.590.000)
            [
                'id' => 1, 'rental_id' => 1, 'payment_type' => 'dp', 
                'payment_method' => 'transfer', 'amount' => 477000.00, 
                'payment_proof' => 'bukti_dp_001.jpg', 'status' => 'verified', 
                'verified_by' => 1, // ID Admin
                'created_at' => Carbon::now(), 'updated_at' => Carbon::now()
            ],
            // Pelunasan untuk Invoice 1
            [
                'id' => 2, 'rental_id' => 1, 'payment_type' => 'settlement', 
                'payment_method' => 'qris', 'amount' => 1113000.00, 
                'payment_proof' => 'bukti_lunas_001.jpg', 'status' => 'verified', 
                'verified_by' => 1,
                'created_at' => Carbon::now(), 'updated_at' => Carbon::now()
            ]
        ]);
    }
}