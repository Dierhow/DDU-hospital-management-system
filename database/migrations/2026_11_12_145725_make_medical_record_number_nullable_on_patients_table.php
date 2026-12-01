<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (! Schema::hasColumn('patients', 'medical_record_number')) {
            return;
        }

        Schema::table('patients', function (Blueprint $table) {
            $table->string('medical_record_number', 255)->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (! Schema::hasColumn('patients', 'medical_record_number')) {
            return;
        }

        DB::table('patients')
            ->whereNull('medical_record_number')
            ->orderBy('id')
            ->chunkById(500, function ($patients) {
                foreach ($patients as $patient) {
                    $medicalRecordNumber = $patient->card_number
                        ?: sprintf('DD-%06d', $patient->id);

                    DB::table('patients')
                        ->where('id', $patient->id)
                        ->update(['medical_record_number' => $medicalRecordNumber]);
                }
            });

        Schema::table('patients', function (Blueprint $table) {
            $table->string('medical_record_number', 255)->nullable(false)->change();
        });
    }
};
