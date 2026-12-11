<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Vehicle;
use App\Notifications\RentalNotification;
use App\Services\NotificationService;
use Illuminate\Database\Seeder;

class NotificationSeeder extends Seeder
{
    private const OFFER_LIMIT = 3;

    /**
     * Seed offer notifications from existing, rentable fleet records only.
     */
    public function run(): void
    {
        // Vehicle uses SoftDeletes, so the normal query also excludes deleted
        // vehicles. `available` is restored by the return flow, so it is the
        // only status currently suitable for an offer.
        $vehicles = Vehicle::query()
            ->where('status', 'available')
            ->with('category')
            ->orderBy('id')
            ->limit(self::OFFER_LIMIT)
            ->get();

        if ($vehicles->isEmpty()) {
            $this->warn('NotificationSeeder dilewati: tidak ada kendaraan berstatus available.');

            return;
        }

        // Offers are relevant to rental customers, never the admin account.
        $customers = User::query()
            ->where('role', 'customer')
            ->orderBy('id')
            ->get();

        if ($customers->isEmpty()) {
            $this->warn('NotificationSeeder dilewati: tidak ada pengguna customer terdaftar.');

            return;
        }

        $notificationService = app(NotificationService::class);
        $created = 0;

        foreach ($customers as $customer) {
            // Read the user-owned notifications once. Filtering the decoded data
            // in PHP keeps this idempotency check portable for the text JSON
            // column used by Laravel database notifications.
            $offeredVehicleIds = $customer->notifications()
                ->where('type', RentalNotification::class)
                ->get()
                ->filter(fn ($notification) => data_get($notification->data, 'category') === 'offer')
                ->map(fn ($notification) => (int) data_get($notification->data, 'metadata.vehicle_id'))
                ->flip();

            foreach ($vehicles as $vehicle) {
                if ($offeredVehicleIds->has($vehicle->id)) {
                    continue;
                }

                $notificationService->send(
                    user: $customer,
                    category: 'offer',
                    title: 'Penawaran Mobil untuk Kamu',
                    message: sprintf(
                        'Lihat %s yang tersedia dengan harga sewa Rp%s per hari. Pesan sekarang sebelum kehabisan!',
                        $vehicle->name,
                        number_format((float) $vehicle->daily_rate, 0, ',', '.')
                    ),
                    actionUrl: '/vehicles/'.$vehicle->id,
                    metadata: [
                        'vehicle_id' => $vehicle->id,
                        'vehicle_name' => $vehicle->name,
                        'daily_rate' => (int) $vehicle->daily_rate,
                        'category_slug' => $vehicle->category?->slug,
                    ],
                );

                $created++;
            }
        }

        $this->info("NotificationSeeder selesai: {$created} notifikasi penawaran dibuat.");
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
