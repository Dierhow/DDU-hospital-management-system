<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Patient extends Model
{
    protected $fillable = [
        'card_number', 'first_name', 'middle_name', 'last_name', 'gender',
        'date_of_birth', 'phone', 'address',
        'emergency_contact_name', 'emergency_contact_phone', 'registered_by',
    ];

    protected $casts = [
        'date_of_birth' => 'date:Y-m-d',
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
