<?php

namespace App\Http\Resources;

use App\Models\RentalItem;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReturnResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'rental_item_id' => $this->rental_item_id,
            'return_date' => $this->return_date,
            'late_days' => $this->late_days,
            'fine_amount' => $this->fine_amount,
            'damage_notes' => $this->damage_notes,

            'rental_item' => $this->whenLoaded('rentalItem', function (RentalItem $rentalItem) {
                return [
                    'id' => $rentalItem->id,
                    'rental_id' => $rentalItem->rental_id,
                    'vehicle_id' => $rentalItem->vehicle_id,
                    'vehicle' => $rentalItem->relationLoaded('vehicle')
                        ? new VehicleResource($rentalItem->vehicle)
                        : null,
                    'rental' => $rentalItem->relationLoaded('rental')
                        ? new RentalResource($rentalItem->rental)
                        : null,
                ];
            }),

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
