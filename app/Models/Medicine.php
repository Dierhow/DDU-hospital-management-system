<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Medicine extends Model
{
    use SoftDeletes;

    protected $fillable = [
        'name', 'category', 'unit_price', 'stock', 'low_stock_level', 'expiry_date',
    ];

    protected $casts = [
        'unit_price'  => 'float',
        'expiry_date' => 'date:Y-m-d',
    ];

    // Already past its expiry date
    public function scopeExpired($query)
    {
        return $query->whereNotNull('expiry_date')->whereDate('expiry_date', '<', now()->toDateString());
    }

    // Expires today or within the next $days days
    public function scopeExpiringSoon($query, int $days = 30)
    {
        return $query->whereNotNull('expiry_date')
            ->whereDate('expiry_date', '>=', now()->toDateString())
            ->whereDate('expiry_date', '<=', now()->addDays($days)->toDateString());
    }

    public function scopeLowStock($query)
    {
        return $query->whereColumn('stock', '<=', 'low_stock_level');
    }

    // Not expired (or no expiry date)
    public function scopeUsable($query)
    {
        return $query->where(function ($q) {
            $q->whereNull('expiry_date')->orWhereDate('expiry_date', '>=', now()->toDateString());
        });
    }
}
