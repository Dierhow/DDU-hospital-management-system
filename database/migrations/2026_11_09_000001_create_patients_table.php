<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('patients')) {
            $hasCardNumber = Schema::hasColumn('patients', 'card_number');
            $hasMiddleName = Schema::hasColumn('patients', 'middle_name');
            $hasEmergencyContactName = Schema::hasColumn('patients', 'emergency_contact_name');
            $hasEmergencyContactPhone = Schema::hasColumn('patients', 'emergency_contact_phone');
            $hasRegisteredBy = Schema::hasColumn('patients', 'registered_by');

            Schema::table('patients', function (Blueprint $table) use (
                $hasCardNumber,
                $hasMiddleName,
                $hasEmergencyContactName,
                $hasEmergencyContactPhone,
                $hasRegisteredBy
            ) {
                if (! $hasCardNumber) {
                    $table->string('card_number', 20)->nullable()->unique();
                }

                if (! $hasMiddleName) {
                    $table->string('middle_name', 60)->nullable();
                }

                if (! $hasEmergencyContactName) {
                    $table->string('emergency_contact_name', 120)->nullable();
                }

                if (! $hasEmergencyContactPhone) {
                    $table->string('emergency_contact_phone', 20)->nullable();
                }

                if (! $hasRegisteredBy) {
                    $table->foreignId('registered_by')->nullable()->constrained('users')->nullOnDelete();
                }
            });

            if (! $hasCardNumber) {
                DB::table('patients')
                    ->whereNull('card_number')
                    ->orderBy('id')
                    ->chunkById(500, function ($patients) {
                        foreach ($patients as $patient) {
                            DB::table('patients')
                                ->where('id', $patient->id)
                                ->update(['card_number' => sprintf('DD-%06d', $patient->id)]);
                        }
                    });
            }

            return;
        }

        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->string('medical_record_number', 20)->nullable()->unique();   // DD-000001
            $table->string('first_name', 60);
            $table->string('middle_name', 60)->nullable();
            $table->string('last_name', 60);
            $table->string('gender', 10);
            $table->date('date_of_birth')->nullable();
            $table->string('phone', 20);
            $table->string('address')->nullable();
            $table->string('emergency_contact_name', 120)->nullable();
            $table->string('emergency_contact_phone', 20)->nullable();
            $table->foreignId('registered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('phone');
            $table->index(['first_name', 'last_name']);
        });
    }

    public function down(): void
    {
        if (Schema::hasColumn('patients', 'medical_record_number')) {
            Schema::table('patients', function (Blueprint $table) {
                $table->dropForeign(['registered_by']);
                $table->dropColumn([
                    'card_number',
                    'middle_name',
                    'emergency_contact_name',
                    'emergency_contact_phone',
                    'registered_by',
                ]);
            });

            return;
        }

        Schema::dropIfExists('patients');
    }
};
