<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReturnModel extends Model
{
    protected $table = 'returns';

    protected $fillable = [
        'rental_item_id',
        'return_date',
        'late_days',
        'fine_amount',
        'damage_notes',
    ];

    protected function casts(): array
    {
        return [
            'return_date' => 'date',
            'late_days' => 'integer',
            'fine_amount' => 'decimal:2',
        ];
    }

    public function rentalItem(): BelongsTo
    {
        return $this->belongsTo(RentalItem::class);
    }
}
