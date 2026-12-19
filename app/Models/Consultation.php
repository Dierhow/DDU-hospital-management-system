<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Consultation extends Model
{
    protected $fillable = [
        'visit_id', 'patient_id', 'doctor_id', 'department_id', 'status',
        'diagnosis', 'treatment', 'notes', 'outcome', 'follow_up_date',
        'started_at', 'completed_at',
    ];

    protected $casts = [
        'follow_up_date' => 'date:Y-m-d',
        'started_at'     => 'datetime',
        'completed_at'   => 'datetime',
    ];

    public function visit()         { return $this->belongsTo(Visit::class); }
    public function patient()       { return $this->belongsTo(Patient::class); }
    public function doctor()        { return $this->belongsTo(User::class, 'doctor_id'); }
    public function department()    { return $this->belongsTo(Department::class); }
    public function prescriptions() { return $this->hasMany(Prescription::class); }
    public function labRequests()   { return $this->hasMany(LabRequest::class); }
    public function referral()      { return $this->hasOne(Referral::class); }
    public function latestBill()    { return $this->hasOne(Bill::class)->latestOfMany(); }
}
