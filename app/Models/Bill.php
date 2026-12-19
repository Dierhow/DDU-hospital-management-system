<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class Bill extends Model
{
    protected $fillable = [
        'patient_id', 'visit_id', 'consultation_id', 'type', 'amount', 'status',
        'sent_by', 'sent_at', 'recorded_by', 'paid_at', 'rejection_reason',
        'payment_method', 'payment_reference', 'receipt_number',
    ];

    protected $casts = [
        'amount'  => 'float',
        'sent_at' => 'datetime',
        'paid_at' => 'datetime',
    ];

    public function items()        { return $this->hasMany(BillItem::class); }
    public function patient()      { return $this->belongsTo(Patient::class); }
    public function visit()        { return $this->belongsTo(Visit::class); }
    public function consultation() { return $this->belongsTo(Consultation::class); }
    public function sender()       { return $this->belongsTo(User::class, 'sent_by')->withTrashed(); }
    public function recorder()     { return $this->belongsTo(User::class, 'recorded_by')->withTrashed(); }

    /**
     * Payment confirmed. A pharmacy bill lets the pharmacist dispense;
     * a laboratory bill lets the laboratory collect the specimens.
     */
    public function markVerified(User $accountant, ?string $method = null, ?string $reference = null): void
    {
        DB::transaction(function () use ($accountant, $method, $reference) {
            $this->update([
                'status'            => 'verified',
                'recorded_by'       => $accountant->id,
                'paid_at'           => now(),
                'payment_method'    => $method,
                'payment_reference' => $reference,
                'receipt_number'    => 'RC-' . str_pad((string) $this->id, 6, '0', STR_PAD_LEFT),
            ]);

            Prescription::where('bill_id', $this->id)->where('status', 'billed')->update(['status' => 'paid']);
            LabRequest::where('bill_id', $this->id)->where('payment_status', 'billed')->update(['payment_status' => 'paid']);
        });
    }

    /**
     * Bill refused: it goes back to whoever sent it, to fix and send again.
     */
    public function markRejected(User $accountant, string $reason): void
    {
        DB::transaction(function () use ($accountant, $reason) {
            $this->update([
                'status'           => 'rejected',
                'recorded_by'      => $accountant->id,
                'rejection_reason' => $reason,
            ]);

            Prescription::where('bill_id', $this->id)->where('status', 'billed')->update([
                'status'           => 'bill_rejected',
                'rejection_reason' => $reason,
            ]);

            LabRequest::where('bill_id', $this->id)->where('payment_status', 'billed')->update([
                'payment_status'        => 'bill_rejected',
                'bill_rejection_reason' => $reason,
            ]);
        });
    }
}
