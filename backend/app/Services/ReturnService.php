<?php

namespace App\Services;

use App\Models\RentalItem;
use App\Models\ReturnModel;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReturnService
{
    public function create(User $admin, array $data): ReturnModel
    {
        if ($admin->role !== 'admin') {
            throw ValidationException::withMessages([
                'authorization' => ['Hanya admin yang dapat memproses pengembalian.'],
            ]);
        }

        return DB::transaction(function () use ($data) {
            $rentalItem = RentalItem::query()
                ->with(['rental', 'vehicle'])
                ->lockForUpdate()
                ->findOrFail($data['rental_item_id']);

            if ($rentalItem->status !== 'active') {
                throw ValidationException::withMessages([
                    'rental_item' => [
                        'Unit ini tidak dapat dikembalikan karena statusnya bukan active.',
                    ],
                ]);
            }

            if ($rentalItem->rental->status !== 'active') {
                throw ValidationException::withMessages([
                    'rental' => [
                        'Rental harus berstatus active untuk diproses pengembaliannya.',
                    ],
                ]);
            }

            $returnDate = Carbon::parse($data['return_date'])->startOfDay();
            $startDate = $rentalItem->start_date->copy()->startOfDay();
            $endDate = $rentalItem->end_date->copy()->startOfDay();

            if ($returnDate->lt($startDate)) {
                throw ValidationException::withMessages([
                    'return_date' => [
                        'Tanggal pengembalian tidak boleh sebelum tanggal mulai sewa.',
                    ],
                ]);
            }

            $lateDays = $returnDate->gt($endDate)
                ? (int) $endDate->diffInDays($returnDate)
                : 0;

            $lateFine = $lateDays * (float) $rentalItem->vehicle->daily_rate;
            $damageFine = (float) ($data['damage_fine'] ?? 0);
            $totalFine = $lateFine + $damageFine;

            $return = ReturnModel::create([
                'rental_item_id' => $rentalItem->id,
                'return_date' => $returnDate,
                'late_days' => $lateDays,
                'fine_amount' => $totalFine,
                'damage_notes' => $data['damage_notes'] ?? null,
            ]);

            $rentalItem->update([
                'status' => 'returned',
            ]);

            $rentalItem->vehicle->update([
                'status' => 'available',
            ]);

            $rental = $rentalItem->rental;

            $remainingItems = $rental->items()
                ->where('status', '!=', 'returned')
                ->exists();

            if (! $remainingItems) {
                $rental->update([
                    'status' => 'completed',
                ]);
            }

            return $return->fresh([
                'rentalItem.rental.user',
                'rentalItem.vehicle',
            ]);
        });
    }
}
