<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            UserSeeder::class,
            CategorySeeder::class,
            VehicleSeeder::class,
            RentalSeeder::class,
            RentalItemSeeder::class,
            MasterAddonSeeder::class,
            RentalAddonSeeder::class,
            PaymentSeeder::class,
            ReturnSeeder::class,
            ReviewSeeder::class,
            NotificationSeeder::class,
        ]);
    }
}
