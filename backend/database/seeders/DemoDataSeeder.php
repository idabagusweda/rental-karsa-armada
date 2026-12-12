<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

/**
 * Local-development and test fixtures only.
 *
 * Creates sample customers and rental history so the SPA has something to
 * render. Activated by DatabaseSeeder only when APP_ENV is local or testing.
 */
class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(CustomerSeeder::class);
        $this->call(CategorySeeder::class);
        $this->call(VehicleSeeder::class);
        $this->call(RentalSeeder::class);
        $this->call(RentalItemSeeder::class);
        $this->call(MasterAddonSeeder::class);
        $this->call(RentalAddonSeeder::class);
        $this->call(PaymentSeeder::class);
        $this->call(ReturnSeeder::class);
        $this->call(ReviewSeeder::class);
        $this->call(NotificationSeeder::class);
    }
}
