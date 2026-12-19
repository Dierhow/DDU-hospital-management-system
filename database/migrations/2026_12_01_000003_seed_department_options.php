<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $now = now();
        $departments = [
            'General OPD',
            'Internal Medicine',
            'Pediatrics',
            'Surgery',
            'Gynecology and Obstetrics',
            'Orthopedics',
            'ENT',
            'Ophthalmology',
            'Dermatology',
            'Psychiatry',
        ];

        DB::table('departments')->insertOrIgnore(array_map(fn ($name) => [
            'name' => $name,
            'is_active' => true,
            'created_at' => $now,
            'updated_at' => $now,
        ], $departments));
    }

    public function down(): void
    {
        // Keep departments after rollback because existing staff and visits may use them.
    }
};
