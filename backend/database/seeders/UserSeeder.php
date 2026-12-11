<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Carbon\Carbon;

class UserSeeder extends Seeder
{
    public function run(): void
    {
        DB::table('users')->insert([
            [
                'id' => 1,
                'name' => 'Administrator',
                'email' => 'admin@rental.com',
                'password' => Hash::make('password123'),
                'role' => 'admin',
                'phone' => '080000000000',
                'id_card_number' => '1234567890123456',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 2,
                'name' => 'Budi Santoso',
                'email' => 'budi@gmail.com',
                'password' => Hash::make('password123'),
                'role' => 'customer',
                'phone' => '081234567890',
                'id_card_number' => '3501234567890001',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 3,
                'name' => 'Siti Rahmawati',
                'email' => 'siti@gmail.com',
                'password' => Hash::make('password123'),
                'role' => 'customer',
                'phone' => '081234567891',
                'id_card_number' => '3501234567890002',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 4,
                'name' => 'Dewa Pratama',
                'email' => 'dewa@gmail.com',
                'password' => Hash::make('password123'),
                'role' => 'customer',
                'phone' => '081234567892',
                'id_card_number' => '3501234567890003',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 5,
                'name' => 'Kevin Wijaya',
                'email' => 'kevin@gmail.com',
                'password' => Hash::make('password123'),
                'role' => 'customer',
                'phone' => '081234567893',
                'id_card_number' => '3501234567890004',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ],
            [
                'id' => 6,
                'name' => 'Made Suardana',
                'email' => 'made@gmail.com',
                'password' => Hash::make('password123'),
                'role' => 'customer',
                'phone' => '081234567894',
                'id_card_number' => '3501234567890005',
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ]
        ]);
    }
}