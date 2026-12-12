<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'rental_id' => $this->rental_id,
            'rental' => new RentalResource($this->whenLoaded('rental')),
            'payment_type' => $this->payment_type,
            'payment_method' => $this->payment_method,
            'amount' => $this->amount,
            // Path internal on the private disk. Never expose a directly
            // fetchable URL: proof of payment is financial data and must be
            // read through GET /api/payments/{id}/proof after authorisation.
            'payment_proof' => $this->payment_proof,
            'has_proof' => (bool) $this->payment_proof,
            'rejection_reason' => $this->rejection_reason,
            'status' => $this->status,
            'verified_by' => $this->verified_by,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
