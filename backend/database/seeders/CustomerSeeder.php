<?php

namespace Database\Seeders;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

/**
 * Sample customers for local development and the test suite only.
 *
 * IDs 2-6 are fixed because the demo rental/review/payment seeders reference
 * them. Never loaded in production (see DatabaseSeeder).
 */
class CustomerSeeder extends Seeder
{
    public function run(): void
    {
        $now = Carbon::now();
        $password = 'password123';

        $customers = [
            [2, 'Budi Santoso', 'budi@gmail.com', '081234567890', '3501234567890001'],
            [3, 'Siti Rahmawati', 'siti@gmail.com', '081234567891', '3501234567890002'],
            [4, 'Dewa Pratama', 'dewa@gmail.com', '081234567892', '3501234567890003'],
            [5, 'Kevin Wijaya', 'kevin@gmail.com', '081234567893', '3501234567890004'],
            [6, 'Made Suardana', 'made@gmail.com', '081234567894', '3501234567890005'],
        ];

        foreach ($customers as [$id, $name, $email, $phone, $nik]) {
            User::query()->updateOrCreate(
                ['id' => $id],
                [
                    'name' => $name,
                    'email' => $email,
                    'password' => Hash::make($password),
                    'role' => 'customer',
                    'phone' => $phone,
                    'id_card_number' => $nik,
                    'email_verified_at' => $now,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]
            );
        }
    }
}
