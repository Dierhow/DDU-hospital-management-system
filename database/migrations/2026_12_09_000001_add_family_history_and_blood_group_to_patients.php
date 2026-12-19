<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $hasBloodGroup = Schema::hasColumn('patients', 'blood_group');
        $hasFamilyHistory = Schema::hasColumn('patients', 'family_history');
        $hasFamilyHistoryOther = Schema::hasColumn('patients', 'family_history_other');

        Schema::table('patients', function (Blueprint $table) use ($hasBloodGroup, $hasFamilyHistory, $hasFamilyHistoryOther) {
            if (! $hasBloodGroup) {
                $table->string('blood_group', 3)->nullable();
            }

            if (! $hasFamilyHistory) {
                $table->json('family_history')->nullable();
            }

            if (! $hasFamilyHistoryOther) {
                $table->string('family_history_other', 255)->nullable();
            }
        });
    }

    public function down(): void
    {
        $columns = array_values(array_filter(
            ['blood_group', 'family_history', 'family_history_other'],
            fn ($column) => Schema::hasColumn('patients', $column)
        ));

        if ($columns) {
            Schema::table('patients', fn (Blueprint $table) => $table->dropColumn($columns));
        }
    }
};
