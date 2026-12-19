<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $generalDepartmentId = DB::table('departments')
            ->where('name', 'General OPD')
            ->value('id');

        if (! $generalDepartmentId) {
            DB::table('departments')->insertOrIgnore([
                'name' => 'General OPD',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            $generalDepartmentId = DB::table('departments')
                ->where('name', 'General OPD')
                ->value('id');
        }

        if (! $generalDepartmentId && DB::connection()->pretending()) {
            return;
        }

        if (! $generalDepartmentId) {
            throw new RuntimeException('Unable to create the General OPD department for visit routing.');
        }

        DB::table('visits as v')
            ->join('appointments as a', 'a.id', '=', 'v.appointment_id')
            ->join('users as u', 'u.id', '=', 'a.doctor_id')
            ->whereNull('v.department_id')
            ->whereNotNull('u.department_id')
            ->select('v.id as visit_id', 'a.doctor_id', 'u.department_id')
            ->orderBy('v.id')
            ->chunkById(500, function ($visits) {
                foreach ($visits as $visit) {
                    DB::table('visits')
                        ->where('id', $visit->visit_id)
                        ->update([
                            'doctor_id' => $visit->doctor_id,
                            'department_id' => $visit->department_id,
                        ]);
                }
            }, 'v.id', 'visit_id');

        DB::table('visits')
            ->whereNull('department_id')
            ->update(['department_id' => $generalDepartmentId]);
    }

    public function down(): void
    {
        // Keep visit routing data on rollback; it may have been used after migration.
    }
};
