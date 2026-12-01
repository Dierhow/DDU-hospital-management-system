<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable, SoftDeletes;

    // Every role the system knows.
    public const ROLES = [
        'admin',
        'doctor',
        'nurse',
        'receptionist',
        'laboratory',
        'pharmacist',
        'accountant',
    ];

    // Roles an administrator can create for other staff.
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
        ];
    }

    public function hasRole(string $role): bool
    {
        return $this->role === $role;
    }

    /**
     * "Abdi" + "Hassen" + "Ali"  ->  "Abdi Hassen Ali"
     * Used when an account is created and when it is edited.
     */
    public static function fullNameFrom(array $data): string
    {
        return trim(implode(' ', array_filter([
            $data['first_name'],
            $data['middle_name'] ?? null,
            $data['last_name'],
        ])));
    }

    /**
     * Creates a user row. The role is always chosen by the server,
     * never taken from what the browser sends.
     */
    public static function createAccount(array $data, string $role): self
    {
        $attributes = [
            'first_name'     => $data['first_name'],
            'middle_name'    => $data['middle_name'] ?? null,
            'last_name'      => $data['last_name'],
            'email'          => $data['email'],
            'username'       => $data['username'],
            'phone'          => $data['phone'],
            'specialization' => $data['specialization'] ?? null,
            'occupation'     => $data['occupation'] ?? null,
            'role'           => $role,
            'password'       => Hash::make($data['password']),
        ];

        // Laravel's default users table also has a required `name` column.
        // Fill it with the full name, but only if the column exists.
        if (Schema::hasColumn('users', 'name')) {
            $attributes['name'] = self::fullNameFrom($data);
        }

        return self::create($attributes);
    }
}
