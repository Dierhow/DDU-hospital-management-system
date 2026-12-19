<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LabRequest extends Model
{
    protected $fillable = [
        'consultation_id', 'visit_id', 'patient_id', 'lab_test_id', 'requested_by',
        'status', 'result', 'unit', 'reference_range', 'is_abnormal', 'is_critical',
        'lab_notes', 'processed_by', 'completed_at', 'reviewed_at',
        'specimen', 'collected_at', 'collected_by', 'rejection_reason',
        'resulted_at', 'verified_by', 'critical_communicated_at', 'critical_communicated_to',
        'payment_status', 'bill_id', 'unit_price', 'bill_rejection_reason',
    ];

    protected $casts = [
        'unit_price'               => 'float',
        'is_abnormal'              => 'boolean',
        'is_critical'              => 'boolean',
        'completed_at'             => 'datetime',
        'reviewed_at'              => 'datetime',
        'collected_at'             => 'datetime',
        'resulted_at'              => 'datetime',
        'critical_communicated_at' => 'datetime',
    ];

    public function labTest()      { return $this->belongsTo(LabTest::class); }
    public function patient()      { return $this->belongsTo(Patient::class); }
    public function visit()        { return $this->belongsTo(Visit::class); }
    public function consultation() { return $this->belongsTo(Consultation::class); }

    // The doctor who ordered the test (also when that account was deleted)
    public function requester()
    {
        return $this->belongsTo(User::class, 'requested_by')->withTrashed();
    }

    /**
     * A doctor must never receive a result that is not verified and released yet.
     * Call this before sending lab requests to a doctor.
     */
    public function hideUnreleased(): static
    {
        if ($this->status !== 'completed') {
            $this->makeHidden(['result', 'unit', 'reference_range', 'is_abnormal', 'is_critical', 'lab_notes']);
        }

        return $this;
    }
}
