<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class PaymentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $proofPath = $this->payment_proof;
        // Jika path dari disk 'public' (mis. payment-proofs/xxx.png), generate URL absolut.
        // Di Laravel dengan storage:link, URL-nya adalah /storage/{path} relatif ke APP_URL.
        // Di Docker/backend, gunakan request() untuk dapat base URL yang benar.
        $proofUrl = null;
        if ($proofPath) {
            // URL absolut ke file di public disk
            $proofUrl = url('storage/' . $proofPath);
        }

        return [
            'id' => $this->id,
            'rental_id' => $this->rental_id,
            'rental' => new RentalResource($this->whenLoaded('rental')),
            'payment_type' => $this->payment_type,
            'payment_method' => $this->payment_method,
            'amount' => $this->amount,
            'payment_proof' => $proofPath,         // path relatif (raw DB)
            'proof_url' => $proofUrl,              // URL absolut siap pakai frontend
            'rejection_reason' => $this->rejection_reason,
            'status' => $this->status,
            'verified_by' => $this->verified_by,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
