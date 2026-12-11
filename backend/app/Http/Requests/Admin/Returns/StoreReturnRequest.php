<?php

namespace App\Http\Requests\Admin\Returns;

use Illuminate\Foundation\Http\FormRequest;

class StoreReturnRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        return [
            'rental_item_id' => [
                'required',
                'integer',
                'exists:rental_items,id',
            ],
            'return_date' => [
                'required',
                'date',
                'before_or_equal:today',
            ],
            'damage_notes' => [
                'nullable',
                'string',
            ],
            'damage_fine' => [
                'nullable',
                'numeric',
                'min:0',
            ],
        ];
    }
}
