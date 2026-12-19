<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Department extends Model
{
    protected $fillable = ['name', 'is_active'];

    protected $casts = ['is_active' => 'boolean'];

    // The department every new arrival starts in.
    public static function generalId(): ?int
    {
        return self::where('name', 'General OPD')->value('id');
    }
}
