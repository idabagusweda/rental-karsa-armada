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

    public function messages(): array
    {
        return [
            'rental_id.required' => 'Rental wajib dipilih.',
            'rental_id.exists' => 'Rental tidak ditemukan.',
            'payment_type.required' => 'Jenis pembayaran wajib dipilih.',
            'payment_type.in' => 'Jenis pembayaran tidak valid.',
            'payment_method.required' => 'Metode pembayaran wajib dipilih.',
            'payment_method.in' => 'Metode pembayaran tidak valid.',
            'amount.required' => 'Nominal pembayaran wajib diisi.',
            'amount.numeric' => 'Nominal pembayaran harus berupa angka.',
            'amount.min' => 'Nominal pembayaran minimal Rp 1.',
            'payment_proof.required_unless' => 'Bukti pembayaran wajib diunggah untuk transfer atau QRIS.',
            'payment_proof.file' => 'Bukti pembayaran gagal diunggah.',
            'payment_proof.mimes' => 'Bukti pembayaran harus JPG, PNG, atau PDF.',
            'payment_proof.max' => 'Ukuran bukti pembayaran maksimal 5 MB.',
            'payment_proof.uploaded' => 'Bukti pembayaran gagal diunggah. Ukuran maksimal 5 MB.',
        ];
    }
}
