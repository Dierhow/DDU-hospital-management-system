<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Referral extends Model
{
    protected $fillable = [
        'visit_id', 'consultation_id', 'patient_id', 'from_department_id',
        'to_department_id', 'referred_by', 'reason', 'status',
    ];

    public function fromDepartment() { return $this->belongsTo(Department::class, 'from_department_id'); }
    public function toDepartment()   { return $this->belongsTo(Department::class, 'to_department_id'); }
}
