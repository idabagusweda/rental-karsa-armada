<?php

namespace Database\Seeders;

use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class ReviewSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('reviews')->insert([
            [
                'id' => 1,
                'rental_item_id' => 1,
                'user_id' => 2,
                'vehicle_id' => 1,
                'rating' => 5,
                'comment' => 'Mobil bersih, AC dingin, driver sangat ramah!',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 2,
                'rental_item_id' => 2,
                'user_id' => 3,
                'vehicle_id' => 12,
                'rating' => 4,
                'comment' => 'Mobilnya irit banget buat keliling kota.',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 3,
                'rental_item_id' => 3,
                'user_id' => 4,
                'vehicle_id' => 5,
                'rating' => 5,
                'comment' => 'Perjalanan nyaman dan menyenangkan, recommended!',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 4,
                'rental_item_id' => 4,
                'user_id' => 5,
                'vehicle_id' => 8,
                'rating' => 3,
                'comment' => 'Mobilnya oke, tapi agak bising di jalan tol.',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 5,
                'rental_item_id' => 5,
                'user_id' => 6,
                'vehicle_id' => 15,
                'rating' => 5,
                'comment' => 'Mobilnya keren kualitasnya elegan.',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
        ]);
    }
}
