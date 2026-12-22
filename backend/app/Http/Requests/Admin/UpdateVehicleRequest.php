<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateVehicleRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    public function rules(): array
    {
        $vehicleId = $this->route('vehicle');

        return [
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'name' => ['required', 'string', 'max:255'],
            'license_plate' => [
                'required',
                'string',
                'max:255',
                Rule::unique('vehicles', 'license_plate')->ignore($vehicleId),
            ],
            'daily_rate' => ['required', 'numeric', 'min:0'],
            'status' => [
                'required',
                Rule::in(['available', 'rented', 'maintenance']),
            ],
            'image' => [
                'nullable',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:2048',
            ],
        ];
    }
}
