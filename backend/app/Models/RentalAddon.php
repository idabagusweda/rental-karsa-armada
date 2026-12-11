<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class RentalAddon extends Model
{
    protected $fillable = [
        'rental_item_id',
        'addon_id',
        'addon_name',
        'price',
        'quantity',
        'unit_price',
        'price_type',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'unit_price' => 'decimal:2',
            'quantity' => 'integer',
        ];
    }

    public function rentalItem(): BelongsTo
    {
        return $this->belongsTo(RentalItem::class);
    }

    public function addon(): BelongsTo
    {
        return $this->belongsTo(Addon::class);
    }
}
