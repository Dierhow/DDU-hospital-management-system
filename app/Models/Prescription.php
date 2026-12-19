<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Prescription extends Model
{
    protected $fillable = [
        'consultation_id', 'visit_id', 'patient_id', 'drug', 'instructions',
        'quantity', 'status', 'dispensed_by', 'dispensed_at',
        'medicine_id', 'unit_price', 'bill_id', 'rejection_reason', 'rejected_by',
    ];

    protected $casts = [
        'dispensed_at' => 'datetime',
        'unit_price'   => 'float',
    ];

    // The stock item chosen by the pharmacist (still shown if it was deleted later)
    public function medicine()
    {
        return $this->belongsTo(Medicine::class)->withTrashed();
    }

    public function bill()
    {
        return $this->belongsTo(Bill::class);
    }

    public function consultation()
    {
        return $this->belongsTo(Consultation::class);
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function visit(): BelongsTo
    {
        return $this->belongsTo(Visit::class);
    }
}
