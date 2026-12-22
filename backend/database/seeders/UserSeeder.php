<?php

namespace Database\Seeders;

use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use RuntimeException;

class UserSeeder extends Seeder
{
    /**
     * Create the initial administrator from environment variables.
     *
     * No default credentials and no sample customers: a production deploy
     * must never ship a known admin password, and demo accounts would be
     * valid logins. In local/testing the seeder falls back to a random
     * password that is printed once so a developer can still log in.
     */
    public function run(): void
    {
        $email = trim((string) env('ADMIN_EMAIL', ''));
        $password = (string) env('ADMIN_PASSWORD', '');

        if ($email === '' || $password === '') {
            if (! app()->environment('local', 'testing')) {
                $this->warn('UserSeeder dilewati: ADMIN_EMAIL/ADMIN_PASSWORD belum diisi. Tidak ada akun default yang dibuat.');

                return;
            }

            $email = $email ?: 'admin@rental.local';
            $password = $password ?: Str::password(20, symbols: false);

            $this->info("Akun admin lokal dibuat: {$email} / {$password} (ganti segera, hanya untuk lokal).");
        }

        if (User::query()->whereRaw('LOWER(email) = ?', [mb_strtolower($email)])->exists()) {
            $this->warn("UserSeeder: akun {$email} sudah ada, dilewati.");

            return;
        }

        if (strlen($password) < 12 && ! app()->environment('testing')) {
            throw new RuntimeException('ADMIN_PASSWORD minimal 12 karakter.');
        }

        User::create([
            'name' => 'Administrator',
            'email' => $email,
            'password' => Hash::make($password),
            'role' => 'admin',
            'email_verified_at' => Carbon::now(),
        ]);
    }

    private function warn(string $message): void
    {
        $this->command?->warn($message);
    }

    private function info(string $message): void
    {
        $this->command?->info($message);
    }
}
