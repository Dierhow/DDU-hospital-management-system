<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $hasGender = Schema::hasColumn('patients', 'gender');
        $hasDateOfBirth = Schema::hasColumn('patients', 'date_of_birth');
        $hasAge = Schema::hasColumn('patients', 'age');

        Schema::table('patients', function (Blueprint $table) use ($hasGender, $hasDateOfBirth, $hasAge) {
            if (! $hasGender) {
                $table->string('gender', 10)->nullable();
            }

            if (! $hasDateOfBirth) {
                $table->date('date_of_birth')->nullable();
            }

            if (! $hasAge) {
                $table->unsignedSmallInteger('age')->nullable();
            }
        });

        if (! $hasAge && DB::connection()->pretending()) {
            return;
        }

        if (! $hasAge && Schema::hasColumn('patients', 'date_of_birth')) {
            DB::table('patients')
                ->whereNull('age')
                ->whereNotNull('date_of_birth')
                ->orderBy('id')
                ->chunkById(500, function ($patients) {
                    foreach ($patients as $patient) {
                        DB::table('patients')
                            ->where('id', $patient->id)
                            ->update(['age' => Carbon::parse($patient->date_of_birth)->age]);
                    }
                });
        }
    }

    public function down(): void
    {
        if (Schema::hasColumn('patients', 'age')) {
            Schema::table('patients', function (Blueprint $table) {
                $table->dropColumn('age');
            });
        }
    }
};
