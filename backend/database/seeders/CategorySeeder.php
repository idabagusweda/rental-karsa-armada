<?php

namespace Database\Seeders;

use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        DB::table('categories')->insert([
            ['id' => 1, 'name' => 'Multi-Purpose Vehicle (MPV)', 'slug' => 'mpv', 'description' => 'Mobil keluarga, muat banyak.', 'created_at' => Carbon::now(), 'updated_at' => Carbon::now()],
            ['id' => 2, 'name' => 'Sport Utility Vehicle (SUV)', 'slug' => 'suv', 'description' => 'Mobil tangguh untuk segala medan.', 'created_at' => Carbon::now(), 'updated_at' => Carbon::now()],
            ['id' => 3, 'name' => 'Minibus', 'slug' => 'minibus', 'description' => 'Nyaman dan Memiliki Fasilitas Lengkap.', 'created_at' => Carbon::now(), 'updated_at' => Carbon::now()],
            ['id' => 4, 'name' => 'Sedan', 'slug' => 'sedan', 'description' => 'Elegan dan fleksibel untuk kebutuhan sehari-hari.', 'created_at' => Carbon::now(), 'updated_at' => Carbon::now()],
            ['id' => 5, 'name' => 'Luxury Car', 'slug' => 'luxury-car', 'description' => 'Mobil mewah dengan fitur canggih, buat harimu terasa semakin modis.', 'created_at' => Carbon::now(), 'updated_at' => Carbon::now()],
            ['id' => 6, 'name' => 'Hybrid & EV', 'slug' => 'hybrid-ev', 'description' => 'Ramah Emisi, cocok buat keluarga dan kebutuhan sehari-hari.', 'created_at' => Carbon::now(), 'updated_at' => Carbon::now()],
        ]);
    }
}
