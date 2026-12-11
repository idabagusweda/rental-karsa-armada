<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReviewResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'rental_item_id' => $this->rental_item_id,
            'user_id' => $this->user_id,
            'vehicle_id' => $this->vehicle_id,
            'rating' => $this->rating,
            'comment' => $this->comment,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            'user' => $this->whenLoaded('user', fn () => [
                'id'   => $this->user->id,
                'name' => $this->user->name,
            ]),
            'vehicle' => $this->whenLoaded('vehicle', fn () => [
                'id'            => $this->vehicle->id,
                'name'          => $this->vehicle->name,
                'category_name' => $this->vehicle->relationLoaded('category') && $this->vehicle->category
                    ? $this->vehicle->category->name
                    : null,
            ]),
        ];
    }
}
