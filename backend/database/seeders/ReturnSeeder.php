<?php

namespace Database\Seeders;

use App\Models\RentalItem;
use Carbon\Carbon;
use Illuminate\Database\Seeder;

class ReturnSeeder extends Seeder
{
    /**
     * Catatan pengembalian dibuat lewat relasi Eloquent terhadap rental_items
     * yang berstatus 'returned', sehingga FK selalu valid tanpa hardcode ID.
     */
    public function run(): void
    {
        $returns = [
            // Pengembalian Mobil Avanza (Telat 1 hari, lecet)
            [
                'return_date' => '2026-10-09',
                'late_days' => 1,
                'fine_amount' => 350000.00,
                'damage_notes' => 'BBM full, lecet minor bumper kiri',
            ],
            // Pengembalian Mobil (Tepat waktu, aman)
            [
                'return_date' => '2026-10-08',
                'late_days' => 0,
                'fine_amount' => 0.00,
                'damage_notes' => 'Aman, tidak ada kerusakan',
            ],
            [
                'return_date' => '2026-10-10',
                'late_days' => 1,
                'fine_amount' => 800000.00,
                'damage_notes' => 'BBM full, lecet minor pintu kanan',
            ],
            [
                'return_date' => '2026-10-10',
                'late_days' => 1,
                'fine_amount' => 500000.00,
                'damage_notes' => 'BBM full, aman tidak ada kerusakan',
            ],
            [
                'return_date' => '2026-10-08',
                'late_days' => 0,
                'fine_amount' => 0.00,
                'damage_notes' => 'Aman, tidak ada kerusakan',
            ],
        ];

        $items = RentalItem::where('status', 'returned')
            ->orderBy('id')
            ->take(count($returns))
            ->get();

        foreach ($items as $index => $item) {
            // Idempoten: jangan duplikasi return untuk item yang sama
            if ($item->returns()->exists()) {
                continue;
            }

            $item->returns()->create($returns[$index] + [
                'created_at' => Carbon::now(),
                'updated_at' => Carbon::now(),
            ]);
        }
    }
}
