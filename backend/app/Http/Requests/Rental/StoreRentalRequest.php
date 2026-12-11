<?php

namespace App\Http\Requests\Rental;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreRentalRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    public function rules(): array
    {
        return [
            'items' => ['required', 'array', 'min:1'],
            'items.*.vehicle_id' => [
                'required',
                'integer',
                'distinct',
                'exists:vehicles,id',
            ],
            'items.*.start_date' => ['required', 'date'],
            'items.*.end_date' => ['required', 'date', 'after_or_equal:items.*.start_date'],
            'items.*.addons' => ['sometimes', 'array'],
            // Payload README mengirim addon_name + price; payload aplikasi mengirim
            // addon_id + quantity. Keduanya diterima, harga klien selalu diabaikan.
            'items.*.addons.*.addon_id' => [
                'nullable',
                'integer',
                Rule::exists('addons', 'id'),
            ],
            'items.*.addons.*.addon_name' => ['nullable', 'string', 'max:255'],
            'items.*.addons.*.quantity' => ['nullable', 'integer', 'min:1', 'max:100'],
            'items.*.addons.*.price' => ['nullable', 'numeric'],
            'notes' => ['nullable', 'string'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            foreach ($this->input('items', []) as $itemIndex => $item) {
                $ids = [];
                $names = [];

                foreach ($item['addons'] ?? [] as $addonIndex => $addon) {
                    $id = $addon['addon_id'] ?? null;
                    $name = trim((string) ($addon['addon_name'] ?? ''));

                    if (($id === null || $id === '') && $name === '') {
                        $validator->errors()->add(
                            "items.{$itemIndex}.addons.{$addonIndex}.addon_id",
                            'Setiap add-on harus memiliki addon_id atau addon_name.'
                        );

                        continue;
                    }

                    if ($id !== null && $id !== '') {
                        $ids[] = (string) $id;
                    }

                    if ($name !== '') {
                        $names[] = mb_strtolower($name);
                    }
                }

                if (count($ids) !== count(array_unique($ids)) || count($names) !== count(array_unique($names))) {
                    $validator->errors()->add(
                        "items.{$itemIndex}.addons",
                        'Setiap jenis add-on hanya boleh dikirim satu kali untuk kendaraan yang sama.'
                    );
                }
            }
        });
    }
}
