<?php

namespace App\Services;

use App\Models\Addon;
use App\Models\Rental;
use App\Models\RentalAddon;
use App\Models\RentalItem;
use App\Models\User;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class RentalService
{
    /**
     * Create a rental checkout with multiple vehicles and server-priced add-ons.
     */
    public function create(User $user, array $data): Rental
    {
        return DB::transaction(function () use ($user, $data) {
            $grandTotal = 0;
            $items = [];

            foreach ($data['items'] as $item) {
                $vehicle = Vehicle::query()
                    ->lockForUpdate()
                    ->findOrFail($item['vehicle_id']);

                if ($vehicle->status === 'maintenance') {
                    throw ValidationException::withMessages([
                        'items' => ["Kendaraan {$vehicle->name} sedang dalam maintenance."],
                    ]);
                }

                $startDate = Carbon::parse($item['start_date']);
                $endDate = Carbon::parse($item['end_date']);

                if ($endDate->lt($startDate)) {
                    throw ValidationException::withMessages([
                        'items' => ["Tanggal selesai kendaraan {$vehicle->name} tidak boleh sebelum tanggal mulai."],
                    ]);
                }

                $hasOverlap = RentalItem::query()
                    ->where('vehicle_id', $vehicle->id)
                    ->whereIn('status', ['pending', 'active'])
                    ->where('start_date', '<=', $endDate->toDateString())
                    ->where('end_date', '>=', $startDate->toDateString())
                    ->whereHas('rental', function ($query) {
                        $query->where('status', '!=', 'cancelled');
                    })
                    ->exists();

                if ($hasOverlap) {
                    throw ValidationException::withMessages([
                        'items' => ["Kendaraan {$vehicle->name} tidak tersedia pada rentang tanggal tersebut."],
                    ]);
                }

                // Sewa pada hari yang sama tetap dihitung satu hari.
                $totalDays = max(1, $startDate->diffInDays($endDate));
                $vehicleSubtotal = (float) $vehicle->daily_rate * $totalDays;
                $addons = [];
                $addonTotal = 0;

                $requestedAddons = $item['addons'] ?? [];
                $addonIds = collect($requestedAddons)
                    ->pluck('addon_id')
                    ->filter(fn ($id) => $id !== null && $id !== '')
                    ->map(fn ($id) => (int) $id)
                    ->unique()
                    ->values();
                $addonNames = collect($requestedAddons)
                    ->pluck('addon_name')
                    ->filter(fn ($name) => is_string($name) && trim($name) !== '')
                    ->map(fn ($name) => mb_strtolower(trim($name)))
                    ->unique()
                    ->values();
                $activeAddons = Addon::query()
                    ->where('is_active', true)
                    ->where(function ($query) use ($addonIds, $addonNames) {
                        $query->whereIn('id', $addonIds)
                            ->orWhereIn(DB::raw('LOWER(name)'), $addonNames);
                    })
                    ->lockForUpdate()
                    ->get();
                $addonsById = $activeAddons->keyBy('id');
                $addonsByName = $activeAddons->keyBy(fn (Addon $addon) => mb_strtolower($addon->name));
                $resolvedAddonIds = [];

                foreach ($requestedAddons as $requestedAddon) {
                    $addonId = $requestedAddon['addon_id'] ?? null;
                    $addonName = trim((string) ($requestedAddon['addon_name'] ?? ''));

                    $masterAddon = $addonId !== null && $addonId !== ''
                        ? $addonsById->get((int) $addonId)
                        : $addonsByName->get(mb_strtolower($addonName));

                    if (!$masterAddon) {
                        $identifier = $addonId !== null && $addonId !== ''
                            ? "ID {$addonId}"
                            : "nama \"{$addonName}\"";

                        throw ValidationException::withMessages([
                            'items' => ["Add-on dengan {$identifier} tidak ditemukan atau sudah tidak aktif."],
                        ]);
                    }

                    if (isset($resolvedAddonIds[$masterAddon->id])) {
                        throw ValidationException::withMessages([
                            'items' => ["Add-on {$masterAddon->name} hanya boleh dikirim satu kali untuk kendaraan yang sama."],
                        ]);
                    }

                    $resolvedAddonIds[$masterAddon->id] = true;

                    // Nominal dari klien (termasuk `price` pada payload README) tidak pernah dipakai.
                    $quantity = (int) ($requestedAddon['quantity'] ?? 1);

                    if ($quantity < 1 || $quantity > 100) {
                        throw ValidationException::withMessages([
                            'items' => ["Quantity add-on {$masterAddon->name} harus antara 1 sampai 100."],
                        ]);
                    }

                    $unitPrice = (float) $masterAddon->price;
                    $durationFactor = $masterAddon->price_type === 'per_day' ? $totalDays : 1;
                    $lineTotal = round($unitPrice * $quantity * $durationFactor, 2);

                    $addons[] = [
                        'addon_id' => $masterAddon->id,
                        'addon_name' => $masterAddon->name,
                        'unit_price' => $unitPrice,
                        'price_type' => $masterAddon->price_type,
                        'quantity' => $quantity,
                        // `price` disimpan sebagai total baris agar histori lama tetap kompatibel.
                        'price' => $lineTotal,
                    ];
                    $addonTotal += $lineTotal;
                }

                $subtotal = $vehicleSubtotal + $addonTotal;

                $items[] = [
                    'vehicle' => $vehicle,
                    'start_date' => $startDate,
                    'end_date' => $endDate,
                    'total_days' => $totalDays,
                    'subtotal' => $subtotal,
                    'addons' => $addons,
                ];

                $grandTotal += $subtotal;
            }

            $rental = Rental::create([
                'booking_code' => $this->generateBookingCode(),
                'user_id' => $user->id,
                'grand_total' => $grandTotal,
                'status' => 'pending',
                'notes' => $data['notes'] ?? null,
            ]);

            foreach ($items as $item) {
                $rentalItem = RentalItem::create([
                    'rental_id' => $rental->id,
                    'vehicle_id' => $item['vehicle']->id,
                    'start_date' => $item['start_date'],
                    'end_date' => $item['end_date'],
                    'total_days' => $item['total_days'],
                    'subtotal' => $item['subtotal'],
                    'status' => 'pending',
                ]);

                foreach ($item['addons'] as $addon) {
                    RentalAddon::create([
                        'rental_item_id' => $rentalItem->id,
                        'addon_id' => $addon['addon_id'],
                        'addon_name' => $addon['addon_name'],
                        'price' => $addon['price'],
                        'quantity' => $addon['quantity'],
                        'unit_price' => $addon['unit_price'],
                        'price_type' => $addon['price_type'],
                    ]);
                }
            }

            return $rental->load([
                'user',
                'items.vehicle',
                'items.addons',
            ]);
        });
    }

    public function cancel(User $user, Rental $rental): Rental
    {
        return DB::transaction(function () use ($user, $rental) {
            $rental = Rental::query()
                ->lockForUpdate()
                ->findOrFail($rental->id);

            if ($rental->user_id !== $user->id) {
                throw ValidationException::withMessages([
                    'rental_id' => [
                        'Rental tidak ditemukan atau bukan milik user yang sedang login.'
                    ],
                ]);
            }

            if ($rental->status !== 'pending') {
                throw ValidationException::withMessages([
                    'rental_id' => [
                        'Rental hanya dapat dibatalkan saat status masih pending.'
                    ],
                ]);
            }

            $rental->update([
                'status' => 'cancelled',
            ]);

            $rental->payments()
                ->where('status', 'pending')
                ->update([
                    'status' => 'rejected',
                    'rejection_reason' => 'Rental dibatalkan oleh customer.',
                ]);

            return $rental->load([
                'user',
                'items.vehicle',
                'items.addons',
            ]);
        });
    }
    /**
     * Generate a unique booking code.
     */
    private function generateBookingCode(): string
    {
        do {
            $code = 'RNT-' . now()->format('Ymd') . '-' . strtoupper(Str::random(6));
        } while (Rental::where('booking_code', $code)->exists());

        return $code;
    }

    public function handover(User $admin, Rental $rental): Rental
    {
        if ($admin->role !== 'admin') {
            throw ValidationException::withMessages([
                'authorization' => ['Hanya admin yang dapat melakukan handover.'],
            ]);
        }

        return DB::transaction(function () use ($rental) {
            $rental = Rental::query()
                ->with(['items.vehicle', 'payments'])
                ->lockForUpdate()
                ->findOrFail($rental->id);

            if ($rental->status !== 'approved') {
                throw ValidationException::withMessages([
                    'rental' => ['Rental harus berstatus approved untuk dilakukan handover.'],
                ]);
            }

            // A vehicle may only leave the lot once the rental is paid in
            // full. Without this check a customer could take a car after
            // paying a 30% down payment and never settle the rest.
            // Add-ons are part of grand_total, so verified dp + settlement
            // must cover it before handover.
            $paid = (float) $rental->payments
                ->whereIn('payment_type', ['dp', 'settlement'])
                ->where('status', 'verified')
                ->sum('amount');
            $outstanding = round((float) $rental->grand_total - $paid, 2);

            if ($outstanding > 0.01) {
                throw ValidationException::withMessages([
                    'payment' => [
                        'Sisa tagihan sebesar Rp '.number_format($outstanding, 0, ',', '.')
                        .' harus dilunasi dan diverifikasi sebelum kendaraan diserahkan.',
                    ],
                ]);
            }

            foreach ($rental->items as $item) {
                if ($item->status !== 'pending') {
                    throw ValidationException::withMessages([
                        'rental' => ['Semua item rental harus berstatus pending untuk dilakukan handover.'],
                    ]);
                }

                if ($item->vehicle->status !== 'available') {
                    throw ValidationException::withMessages([
                        'rental' => [
                            "Kendaraan {$item->vehicle->name} tidak tersedia untuk handover.",
                        ],
                    ]);
                }
            }

            $rental->update([
                'status' => 'active',
            ]);

            foreach ($rental->items as $item) {
                $item->update([
                    'status' => 'active',
                ]);

                $item->vehicle->update([
                    'status' => 'rented',
                ]);
            }

            return $rental->fresh(['items.vehicle']);
        });
    }
}
