<?php

namespace App\Services;

use App\Models\Rental;
use Carbon\Carbon;

/**
 * Menyusun seluruh data yang dicetak pada invoice PDF.
 *
 * Aturan total sengaja mengikuti kartu Riwayat Sewa pelanggan:
 * grand total dari rentals, hanya pembayaran verified yang dihitung,
 * denda berasal dari returns dikurangi pembayaran denda verified.
 */
class InvoiceData
{
    private const TIMEZONE = 'Asia/Makassar';

    private const ISSUER = [
        'name' => 'Rental Karsa Indonesia',
        'address' => 'Denpasar, Bali, Indonesia',
        'email' => 'info@rentalkarsa.com',
        'phone' => '+62 812 3456 7890',
    ];

    private const RENTAL_LABELS = [
        'pending' => 'Menunggu persetujuan',
        'approved' => 'Disetujui',
        'active' => 'Sedang berlangsung',
        'completed' => 'Selesai',
        'cancelled' => 'Dibatalkan',
    ];

    private const PAYMENT_STATUS_LABELS = [
        'pending' => 'Menunggu',
        'verified' => 'Terverifikasi',
        'rejected' => 'Ditolak',
    ];

    private const PAYMENT_TYPE_LABELS = [
        'dp' => 'DP',
        'settlement' => 'Pelunasan',
        'fine' => 'Denda',
    ];

    private const PAYMENT_METHOD_LABELS = [
        'transfer' => 'Transfer',
        'qris' => 'QRIS',
        'cash' => 'Tunai',
    ];

    public function for(Rental $rental): array
    {
        $rental->loadMissing([
            'user',
            'items.vehicle',
            'items.addons',
            'items.returns',
            'payments',
        ]);

        $payments = $rental->payments->sortBy('created_at')->values();
        $verifiedPayments = $payments->where('status', 'verified');
        $verifiedBase = $verifiedPayments
            ->whereIn('payment_type', ['dp', 'settlement'])
            ->sum(fn ($payment) => (float) $payment->amount);
        $verifiedFine = $verifiedPayments
            ->where('payment_type', 'fine')
            ->sum(fn ($payment) => (float) $payment->amount);
        $totalVerified = $verifiedPayments
            ->sum(fn ($payment) => (float) $payment->amount);
        $totalFine = $rental->items
            ->flatMap(fn ($item) => $item->returns)
            ->sum(fn ($return) => (float) $return->fine_amount);

        $grandTotal = (float) $rental->grand_total;
        $unpaidFine = max(0, $totalFine - $verifiedFine);
        $sisaSewa = max(0, $grandTotal - $verifiedBase);
        $outstanding = $sisaSewa + $unpaidFine;
        $totalTagihan = $grandTotal + $unpaidFine;

        $items = $rental->items->values()->map(function ($item, $index) {
            $addons = $item->addons->map(fn ($addon) => [
                'name' => $addon->addon_name,
                'amount' => (float) $addon->price,
                'formatted' => $this->rupiah((float) $addon->price),
            ])->values()->all();
            $addonTotal = array_sum(array_column($addons, 'amount'));

            return [
                'no' => $index + 1,
                'vehicle' => $item->vehicle?->name ?? 'Kendaraan',
                'license_plate' => $item->vehicle?->license_plate,
                'period' => $this->date($item->start_date).' s/d '.$this->date($item->end_date),
                'days' => (int) $item->total_days,
                'daily_rate' => $this->rupiah((float) ($item->vehicle?->daily_rate ?? 0)),
                'rent' => $this->rupiah(max(0, (float) $item->subtotal - $addonTotal)),
                'subtotal' => $this->rupiah((float) $item->subtotal),
                'addons' => $addons,
            ];
        })->all();

        $totalAddons = array_sum(array_map(
            fn ($item) => array_sum(array_column($item['addons'], 'amount')),
            $items
        ));

        $returns = $rental->items->flatMap(function ($item) {
            return $item->returns->map(fn ($return) => [
                'unit' => $item->vehicle?->name ?? 'Kendaraan',
                'license_plate' => $item->vehicle?->license_plate,
                'return_date' => $this->date($return->return_date),
                'late_days' => (int) $return->late_days,
                'fine' => $this->rupiah((float) $return->fine_amount),
                'notes' => $return->damage_notes,
            ]);
        })->values()->all();

        $documentStatus = match ($rental->status) {
            'cancelled' => 'Dibatalkan',
            'pending' => 'Menunggu persetujuan',
            default => $outstanding > 0 ? 'Belum lunas' : 'Lunas',
        };

        $printedAt = Carbon::now(self::TIMEZONE)->locale('id');

        return [
            'issuer' => self::ISSUER,
            'invoice' => [
                'number' => $rental->booking_code,
                'issued_at' => $this->date($rental->created_at),
                'status' => $documentStatus,
                'printed_at' => $printedAt->translatedFormat('d M Y H.i').' WITA',
            ],
            'customer' => [
                'name' => $rental->user?->name ?? 'Pelanggan',
                'email' => $rental->user?->email ?? '-',
                'phone' => $rental->user?->phone,
            ],
            'order' => [
                'booking_code' => $rental->booking_code,
                'ordered_at' => $this->date($rental->created_at),
                'status' => self::RENTAL_LABELS[$rental->status] ?? $rental->status,
            ],
            'items' => $items,
            'returns' => $returns,
            'notes' => $rental->notes,
            'payments' => $payments->map(fn ($payment) => [
                'date' => $this->date($payment->created_at),
                'type' => self::PAYMENT_TYPE_LABELS[$payment->payment_type] ?? $payment->payment_type,
                'method' => self::PAYMENT_METHOD_LABELS[$payment->payment_method] ?? $payment->payment_method,
                'amount' => $this->rupiah((float) $payment->amount),
                'status' => self::PAYMENT_STATUS_LABELS[$payment->status] ?? $payment->status,
            ])->values()->all(),
            'totals' => [
                'rent' => $this->rupiah(max(0, $grandTotal - $totalAddons)),
                'addons' => $this->rupiah($totalAddons),
                'fine' => $this->rupiah($unpaidFine),
                'fine_raw' => $unpaidFine,
                'grand_total' => $this->rupiah($totalTagihan),
                'verified' => $this->rupiah($totalVerified),
                'outstanding' => $this->rupiah($outstanding),
                'outstanding_raw' => $outstanding,
            ],
            'payment_instruction' => $outstanding > 0 && $rental->status !== 'cancelled'
                ? "Pembayaran dilakukan melalui menu Riwayat Sewa di aplikasi Rental Karsa pada invoice {$rental->booking_code} dan cantumkan kode booking tersebut saat menghubungi Rental Karsa."
                : null,
            'footer' => [
                'contact' => self::ISSUER['name'].' · '.self::ISSUER['email'].' · '.self::ISSUER['phone'],
                'note' => 'Dokumen ini dibuat otomatis oleh sistem Rental Karsa dan tidak memerlukan tanda tangan.',
            ],
        ];
    }

    private function date($value): string
    {
        if (!$value) {
            return '-';
        }

        return Carbon::parse($value)
            ->setTimezone(self::TIMEZONE)
            ->locale('id')
            ->translatedFormat('d M Y');
    }

    private function rupiah(float $amount): string
    {
        return 'Rp'.number_format($amount, 0, ',', '.');
    }
}
