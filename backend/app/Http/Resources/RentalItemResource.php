<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RentalItemResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'rental_id' => $this->rental_id,
            'vehicle_id' => $this->vehicle_id,
            'start_date' => $this->start_date,
            'end_date' => $this->end_date,
            'total_days' => $this->total_days,
            'subtotal' => $this->subtotal,
            'status' => $this->status,
            'addons' => RentalAddonResource::collection(
                $this->whenLoaded('addons')
            ),
            'vehicle' => new VehicleResource(
                $this->whenLoaded('vehicle')
            ),
            'returns' => $this->whenLoaded('returns'),
            'review' => $this->whenLoaded('review'),
        ];
    }
}
