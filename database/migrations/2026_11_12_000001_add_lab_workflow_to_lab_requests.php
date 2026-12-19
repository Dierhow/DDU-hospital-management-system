<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// The laboratory's own steps:
//   requested -> collected -> resulted (entered) -> completed (verified and released)
//   a specimen can also be "rejected" and collected again.
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lab_requests', function (Blueprint $table) {

            if (!Schema::hasColumn('lab_requests', 'specimen')) {
                $table->string('specimen', 60)->nullable();                 // blood, urine, stool...
            }
            if (!Schema::hasColumn('lab_requests', 'collected_at')) {
                $table->timestamp('collected_at')->nullable();
            }
            if (!Schema::hasColumn('lab_requests', 'collected_by')) {
                $table->foreignId('collected_by')->nullable()->constrained('users')->nullOnDelete();
            }
            if (!Schema::hasColumn('lab_requests', 'rejection_reason')) {
                $table->string('rejection_reason')->nullable();
            }
            if (!Schema::hasColumn('lab_requests', 'resulted_at')) {
                $table->timestamp('resulted_at')->nullable();               // result typed in
            }
            if (!Schema::hasColumn('lab_requests', 'verified_by')) {
                $table->foreignId('verified_by')->nullable()->constrained('users')->nullOnDelete();
            }
            if (!Schema::hasColumn('lab_requests', 'critical_communicated_at')) {
                $table->timestamp('critical_communicated_at')->nullable();  // doctor was told
            }
            if (!Schema::hasColumn('lab_requests', 'critical_communicated_to')) {
                $table->string('critical_communicated_to', 120)->nullable();
            }

        });
    }

    public function down(): void
    {
        Schema::table('lab_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('collected_by');
            $table->dropConstrainedForeignId('verified_by');
            $table->dropColumn([
                'specimen', 'collected_at', 'rejection_reason', 'resulted_at',
                'critical_communicated_at', 'critical_communicated_to',
            ]);
        });
    }
};
