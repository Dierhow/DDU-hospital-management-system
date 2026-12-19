<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// 1) the laboratory can price tests and send a bill to the accountant
// 2) the accountant records how the patient paid and gets a receipt number
//
// A lab test now has TWO separate tracks:
//   status          the laboratory's work:  requested, collected, rejected, resulted, completed
//   payment_status  the money:              unbilled, billed, bill_rejected, paid
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('lab_tests', function (Blueprint $table) {
            if (!Schema::hasColumn('lab_tests', 'price')) {
                $table->decimal('price', 10, 2)->default(0);              // Birr
            }
        });

        Schema::table('bills', function (Blueprint $table) {
            if (!Schema::hasColumn('bills', 'type')) {
                $table->string('type', 20)->default('pharmacy');          // pharmacy | lab
            }
            if (!Schema::hasColumn('bills', 'payment_method')) {
                $table->string('payment_method', 20)->nullable();         // cash | bank | mobile
            }
            if (!Schema::hasColumn('bills', 'payment_reference')) {
                $table->string('payment_reference', 80)->nullable();      // bank or mobile transaction number
            }
            if (!Schema::hasColumn('bills', 'receipt_number')) {
                $table->string('receipt_number', 20)->nullable()->unique();
            }
        });

        Schema::table('lab_requests', function (Blueprint $table) {
            if (!Schema::hasColumn('lab_requests', 'payment_status')) {
                $table->string('payment_status', 20)->default('unbilled');
            }
            if (!Schema::hasColumn('lab_requests', 'bill_id')) {
                $table->foreignId('bill_id')->nullable()->constrained('bills')->nullOnDelete();
            }
            if (!Schema::hasColumn('lab_requests', 'unit_price')) {
                $table->decimal('unit_price', 10, 2)->nullable();
            }
            if (!Schema::hasColumn('lab_requests', 'bill_rejection_reason')) {
                $table->string('bill_rejection_reason')->nullable();
            }
            $table->index('payment_status');
        });

        Schema::table('bill_items', function (Blueprint $table) {
            if (!Schema::hasColumn('bill_items', 'lab_request_id')) {
                $table->foreignId('lab_request_id')->nullable()->constrained('lab_requests')->nullOnDelete();
            }
        });
    }

    public function down(): void
    {
        Schema::table('bill_items', function (Blueprint $table) {
            $table->dropConstrainedForeignId('lab_request_id');
        });

        Schema::table('lab_requests', function (Blueprint $table) {
            $table->dropConstrainedForeignId('bill_id');
            $table->dropColumn(['payment_status', 'unit_price', 'bill_rejection_reason']);
        });

        Schema::table('bills', function (Blueprint $table) {
            $table->dropColumn(['type', 'payment_method', 'payment_reference', 'receipt_number']);
        });

        Schema::table('lab_tests', function (Blueprint $table) {
            $table->dropColumn('price');
        });
    }
};
