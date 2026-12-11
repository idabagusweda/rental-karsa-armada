<?php

namespace App\Http\Requests\Payment;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StorePaymentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'rental_id' => [
                'required',
                'integer',
                'exists:rentals,id',
            ],

            'payment_type' => [
                'required',
                Rule::in(['dp', 'settlement', 'fine']),
            ],

            'payment_method' => [
                'required',
                Rule::in(['transfer', 'qris', 'cash']),
            ],

            'amount' => [
                'required',
                'numeric',
                'min:0.01',
            ],

            'payment_proof' => [
                'required_unless:payment_method,cash',
                'nullable',
                'file',
                'mimes:jpg,jpeg,png,pdf',
                'max:5120',
            ],
        ];
    }
}
