<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    public const ROLES = [
        'admin',
        'doctor',
        'nurse',
        'receptionist',
        'laboratory',
        'pharmacist',
        'accountant',
    ];

    public const STAFF_ROLES = [
        'doctor',
        'nurse',
        'receptionist',
        'laboratory',
        'pharmacist',
        'accountant',
    ];

    protected $fillable = [
        'name',
        'first_name',
        'middle_name',
        'last_name',
        'phone',
        'username',
        'email',
        'password',
        'role',
        'age',
        'gender',
        'department_id',
        'specialization',
        'occupation',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'age' => 'integer',
            'is_active' => 'boolean',
            'last_login_at' => 'datetime',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function hasRole(string $role): bool
    {
        return $this->role === $role;
    }

    public static function fullNameFrom(array $data): string
    {
        return trim(implode(' ', array_filter([
            $data['first_name'],
            $data['middle_name'] ?? null,
            $data['last_name'],
        ])));
    }

    public static function createAccount(array $data, string $role): self
    {
        $attributes = [
            'first_name' => $data['first_name'],
            'middle_name' => $data['middle_name'] ?? null,
            'last_name' => $data['last_name'],
            'email' => $data['email'],
            'username' => $data['username'],
            'phone' => $data['phone'],
            'age' => $data['age'] ?? null,
            'gender' => $data['gender'] ?? null,
            'specialization' => $data['specialization'] ?? null,
            'occupation' => $data['occupation'] ?? null,
            'role' => $role,
            'department_id' => $data['department_id'] ?? null,
            'password' => Hash::make($data['password']),
        ];

        if (Schema::hasColumn('users', 'name')) {
            $attributes['name'] = self::fullNameFrom($data);
        }

        return self::create($attributes);
    }
}
