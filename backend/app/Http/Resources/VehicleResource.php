<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class VehicleResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category_id' => $this->category_id,
            'name' => $this->name,
            'license_plate' => $this->license_plate,
            'daily_rate' => $this->daily_rate,
            'status' => $this->status,

            // URL absolut (http/https atau //) dipakai apa adanya;
            // hanya path relatif yang diberi prefix storage/.
            'image_url' => $this->image_url
                ? (preg_match('#^(https?:)?//#i', $this->image_url)
                    ? $this->image_url
                    : asset('storage/' . $this->image_url))
                : null,

            'reviews_avg_rating' => $this->reviews_avg_rating !== null
                ? round((float) $this->reviews_avg_rating, 2)
                : null,

            'category' => $this->whenLoaded('category'),

            'reviews' => $this->whenLoaded('reviews', function () {
                return $this->reviews->map(function ($review) {
                    return [
                        'id' => $review->id,
                        'user_id' => $review->user_id,
                        'rating' => $review->rating,
                        'comment' => $review->comment,
                        'created_at' => $review->created_at,
                        'user' => $review->relationLoaded('user')
                            ? [
                                'id' => $review->user->id,
                                'name' => $review->user->name,
                            ]
                            : null,
                    ];
                });
            }),
        ];
    }
}
