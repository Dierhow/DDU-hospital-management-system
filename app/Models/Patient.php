<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Patient extends Model
{
    public const FAMILY_HISTORY_OPTIONS = [
        'diabetes',
        'hypertension',
        'heart_disease',
        'asthma',
        'cancer',
        'sickle_cell_disease',
        'kidney_disease',
        'epilepsy',
        'tuberculosis',
        'hiv_aids',
        'other',
    ];

    protected $fillable = [
        'card_number', 'first_name', 'middle_name', 'last_name', 'gender',
        'age', 'date_of_birth', 'phone', 'address',
        'emergency_contact_name', 'emergency_contact_phone', 'blood_group',
        'family_history', 'family_history_other', 'registered_by',
    ];

    protected $casts = [
        'age' => 'integer',
        'date_of_birth' => 'date:Y-m-d',
        'family_history' => 'array',
    ];

    // Sent to the browser together with the columns.
    protected $appends = ['name', 'age'];

    public function getNameAttribute(): string
    {
        return trim(implode(' ', array_filter([
            $this->first_name,
            $this->middle_name,
            $this->last_name,
        ])));
    }

    public function getAgeAttribute(): ?int
    {
        if (isset($this->attributes['age'])) {
            return (int) $this->attributes['age'];
        }

        $dateOfBirth = $this->date_of_birth;

        if ($dateOfBirth === null) {
            return null;
        }

        return (int) $dateOfBirth->age;
    }

    public function visits(): HasMany
    {
        return $this->hasMany(Visit::class);
    }
}
