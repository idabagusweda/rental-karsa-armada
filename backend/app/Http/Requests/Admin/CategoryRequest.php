<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class CategoryRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // Autorisasi sudah ditangani oleh middleware is_admin
    }

    public function rules(): array
    {
        // Ambil ID kategori jika sedang melakukan update
        $categoryId = $this->route('category') ? $this->route('category')->id : null;

        return [
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:categories,slug,'.$categoryId,
            'description' => 'nullable|string',
        ];
    }
}
