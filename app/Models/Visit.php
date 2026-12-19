<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Visit extends Model
{
    // A patient with one of these statuses is already in the hospital flow.
    public const OPEN_STATUSES = ['waiting_triage', 'in_queue', 'in_consultation'];

    protected $fillable = [
        'patient_id', 'emergency_name', 'complaint', 'status', 'priority',
        'is_emergency', 'appointment_id', 'doctor_id', 'department_id', 'arrived_by', 'arrived_at',
    ];

    protected $casts = [
        'is_emergency' => 'boolean',
        'arrived_at' => 'datetime',
    ];

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class);
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class);
    }

    public function triageAssessments(): HasMany
    {
        return $this->hasMany(TriageAssessment::class);
    }

    // The most recent triage of this visit
    public function latestTriage(): HasOne
    {
        return $this->hasOne(TriageAssessment::class)->latestOfMany();
    }

    public function notes(): HasMany
    {
        return $this->hasMany(NursingNote::class);
    }

    public function latestNote(): HasOne
    {
        return $this->hasOne(NursingNote::class)->latestOfMany();
    }

    public function latestReferral(): HasOne
    {
        return $this->hasOne(Referral::class)->latestOfMany();
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereIn('status', self::OPEN_STATUSES);
    }

    public static function statusAfterReceptionArrival(?Appointment $appointment): string
    {
        return $appointment?->doctor_id !== null ? 'in_queue' : 'waiting_triage';
    }

    // Appointments assigned to a doctor go straight to that doctor's queue.
    public static function recordArrival(
        Patient $patient,
        ?string $complaint,
        int $userId,
        ?int $appointmentId = null,
        ?int $departmentId = null
    ): self {
        $appointment = $appointmentId
            ? Appointment::with('doctor')->find($appointmentId)
            : null;
        $status = self::statusAfterReceptionArrival($appointment);

        return self::create([
            'patient_id' => $patient->id,
            'complaint' => $complaint ?: 'Not stated',
            'status' => $status,
            'priority' => $status === 'in_queue' ? 'routine' : null,
            'is_emergency' => false,
            'appointment_id' => $appointmentId,
            'doctor_id' => $appointment?->doctor_id,
            'department_id' => $departmentId ?? $appointment?->department_id ?? $appointment?->doctor?->department_id ?? Department::generalId(),
            'arrived_by' => $userId,
            'arrived_at' => now(),
        ]);
    }
}
