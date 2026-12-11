<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class RentalAddonResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'rental_item_id' => $this->rental_item_id,
            'addon_id' => $this->addon_id,
            'addon_name' => $this->addon_name,
            // `price` tetap merupakan total baris transaksi untuk kompatibilitas histori lama.
            'price' => $this->price,
            'quantity' => $this->quantity ?? 1,
            'unit_price' => $this->unit_price,
            'price_type' => $this->price_type,
        ];
    }
}
