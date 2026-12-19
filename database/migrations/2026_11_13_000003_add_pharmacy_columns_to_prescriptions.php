<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// A prescription line travels through these statuses:
//   pending -> billed -> paid -> dispensed
//   bill_rejected (accountant said no, back to the pharmacist)
//   rejected      (pharmacist sent it back to the doctor)
//   unavailable   (not stocked, left out of the bill)
//   superseded    (the doctor wrote a corrected prescription)
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('prescriptions', function (Blueprint $table) {

            if (!Schema::hasColumn('prescriptions', 'medicine_id')) {
                $table->foreignId('medicine_id')->nullable()->constrained('medicines')->nullOnDelete();
            }
            if (!Schema::hasColumn('prescriptions', 'unit_price')) {
                $table->decimal('unit_price', 10, 2)->nullable();
            }
            if (!Schema::hasColumn('prescriptions', 'bill_id')) {
                $table->foreignId('bill_id')->nullable()->constrained('bills')->nullOnDelete();
            }
            if (!Schema::hasColumn('prescriptions', 'rejection_reason')) {
                $table->string('rejection_reason')->nullable();
            }
            if (!Schema::hasColumn('prescriptions', 'rejected_by')) {
                $table->foreignId('rejected_by')->nullable()->constrained('users')->nullOnDelete();
            }

        });
    }

    public function down(): void
    {
        Schema::table('prescriptions', function (Blueprint $table) {
            $table->dropConstrainedForeignId('medicine_id');
            $table->dropConstrainedForeignId('bill_id');
            $table->dropConstrainedForeignId('rejected_by');
            $table->dropColumn(['unit_price', 'rejection_reason']);
        });
    }
};
