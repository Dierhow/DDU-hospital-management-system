<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TriageAssessment extends Model
{
    protected $fillable = [
        'visit_id', 'patient_id', 'nurse_id', 'temperature', 'systolic',
        'diastolic', 'pulse', 'respiratory_rate', 'spo2', 'weight_kg',
        'pain_score', 'symptoms', 'notes', 'priority', 'escalated',
    ];

    protected $casts = [
        'temperature' => 'decimal:1',
        'weight_kg'   => 'decimal:1',
        'escalated'   => 'boolean',
    ];

    public function visit(): BelongsTo
    {
        return $this->belongsTo(Visit::class);
    }

    public function nurse(): BelongsTo
    {
        return $this->belongsTo(User::class, 'nurse_id');
    }
}
