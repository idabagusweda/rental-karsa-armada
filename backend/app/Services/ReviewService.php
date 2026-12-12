<?php

namespace App\Services;

use App\Models\RentalItem;
use App\Models\Review;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class ReviewService
{
    public function create(User $user, array $data): Review
    {
        $rentalItem = RentalItem::query()
            ->with(['rental', 'vehicle'])
            ->where('id', $data['rental_item_id'])
            ->whereHas('rental', function ($query) use ($user) {
                $query->where('user_id', $user->id);
            })
            ->first();

        if (! $rentalItem) {
            throw ValidationException::withMessages([
                'rental_item_id' => [
                    'Data rental tidak ditemukan atau bukan milik user yang sedang login.',
                ],
            ]);
        }

        if ($rentalItem->status !== 'returned') {
            throw ValidationException::withMessages([
                'rental_item_id' => [
                    'Review hanya dapat dibuat setelah kendaraan dikembalikan.',
                ],
            ]);
        }

        $alreadyReviewed = Review::query()
            ->where('rental_item_id', $rentalItem->id)
            ->exists();

        if ($alreadyReviewed) {
            throw ValidationException::withMessages([
                'rental_item_id' => [
                    'Rental item ini sudah memiliki review.',
                ],
            ]);
        }

        $review = Review::create([
            'rental_item_id' => $rentalItem->id,
            'user_id' => $user->id,
            'vehicle_id' => $rentalItem->vehicle_id,
            'rating' => $data['rating'],
            'comment' => $data['comment'] ?? null,
        ]);

        return $review->load([
            'user',
            'vehicle',
            'rentalItem',
        ]);
    }
}
