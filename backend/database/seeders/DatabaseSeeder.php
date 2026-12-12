<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // The administrator account comes from ADMIN_EMAIL / ADMIN_PASSWORD.
        $this->call(UserSeeder::class);

        // Demo catalogue, customers, rentals, and payments exist only for
        // local development and the test suite. A production deploy must not
        // contain sample customers or fake transactions.
        if (! app()->environment('local', 'testing')) {
            $this->command?->warn('Data demo dilewati (environment: '.app()->environment().').');
            $this->call(MasterAddonSeeder::class);

            return;
        }

        $this->call(DemoDataSeeder::class);
    }
}
