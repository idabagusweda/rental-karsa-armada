<?php

namespace App\Http\Requests\Admin;

use App\Models\Addon;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AddonRequest extends FormRequest
{
    public function authorize(): bool
    {
        // Otorisasi ditangani middleware auth:sanctum dan is_admin pada route.
        return true;
    }

    public function rules(): array
    {
        $addon = $this->route('addon');
        $addonId = $addon instanceof Addon ? $addon->id : $addon;

        $uniqueName = Rule::unique('addons', 'name');
        if ($addonId) {
            $uniqueName->ignore($addonId);
        }

        return [
            'name' => ['required', 'string', 'max:255', $uniqueName],
            'description' => ['nullable', 'string', 'max:2000'],
            'price' => ['required', 'numeric', 'min:0', 'max:99999999.99'],
            'price_type' => ['required', Rule::in(['per_day', 'one_time'])],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
