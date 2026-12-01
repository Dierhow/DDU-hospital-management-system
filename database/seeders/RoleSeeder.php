<?php
namespace Database\Seeders;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
class RoleSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            ['name' => 'Administrator', 'description' => 'Manages hospital users, roles, settings, and reports.'],
            ['name' => 'Doctor', 'description' => 'Manages consultations, diagnoses, prescriptions, and treatment.'],
            ['name' => 'Nurse', 'description' => 'Manages patient triage, vital signs, and nursing care.'],
            ['name' => 'Receptionist', 'description' => 'Manages patient registration and appointments.'],
            ['name' => 'Laboratory Staff', 'description' => 'Manages laboratory tests and results.'],
            ['name' => 'Pharmacist', 'description' => 'Manages prescriptions and medicine inventory.'],
            ['name' => 'Accountant', 'description' => 'Manages patient billing and payments.'],
        ];

        foreach ($roles as $role) {
            DB::table('roles')->updateOrInsert(
                ['name' => $role['name']],
                [
                    'description' => $role['description'],
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }
}