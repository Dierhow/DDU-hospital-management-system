<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// Everything a doctor creates during a consultation.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('visit_id')->constrained('visits');
            $table->foreignId('patient_id')->nullable()->constrained('patients');
            $table->foreignId('doctor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->string('status', 20)->default('in_progress');   // in_progress | awaiting_results | completed
            $table->string('diagnosis')->nullable();
            $table->text('treatment')->nullable();
            $table->text('notes')->nullable();
            $table->string('outcome', 20)->nullable();              // discharge | follow_up | refer
            $table->date('follow_up_date')->nullable();
            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index('status');
            $table->index('doctor_id');
        });

        Schema::create('prescriptions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained('consultations');
            $table->foreignId('visit_id')->constrained('visits');
            $table->foreignId('patient_id')->nullable()->constrained('patients');
            $table->string('drug', 150);
            $table->text('instructions')->nullable();               // dose, route, frequency, duration
            $table->unsignedSmallInteger('quantity')->nullable();
            $table->string('status', 20)->default('pending');       // pending | dispensed
            $table->foreignId('dispensed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('dispensed_at')->nullable();
            $table->timestamps();
        });

        Schema::create('lab_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->constrained('consultations');
            $table->foreignId('visit_id')->constrained('visits');
            $table->foreignId('patient_id')->nullable()->constrained('patients');
            $table->foreignId('lab_test_id')->constrained('lab_tests');
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();

            $table->string('status', 20)->default('requested');     // requested | collected | completed
            // Filled in by the laboratory
            $table->text('result')->nullable();
            $table->string('unit', 30)->nullable();
            $table->string('reference_range', 80)->nullable();
            $table->boolean('is_abnormal')->default(false);
            $table->boolean('is_critical')->default(false);
            $table->text('lab_notes')->nullable();
            $table->foreignId('processed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('completed_at')->nullable();

            $table->timestamp('reviewed_at')->nullable();           // when the doctor read the result
            $table->timestamps();

            $table->index('status');
        });

        Schema::create('referrals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('visit_id')->constrained('visits');
            $table->foreignId('consultation_id')->constrained('consultations');
            $table->foreignId('patient_id')->nullable()->constrained('patients');
            $table->foreignId('from_department_id')->nullable()->constrained('departments')->nullOnDelete();
            $table->foreignId('to_department_id')->constrained('departments');
            $table->foreignId('referred_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reason');
            $table->string('status', 20)->default('pending');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referrals');
        Schema::dropIfExists('lab_requests');
        Schema::dropIfExists('prescriptions');
        Schema::dropIfExists('consultations');
    }
};
