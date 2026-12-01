<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// One row each time a nurse triages a patient (vital signs, symptoms, priority).
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('triage_assessments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('visit_id')->constrained('visits');
            $table->foreignId('patient_id')->nullable()->constrained('patients');
            $table->foreignId('nurse_id')->nullable()->constrained('users')->nullOnDelete();

            // Vital signs (all optional: in an emergency not everything is measured)
            $table->decimal('temperature', 4, 1)->nullable();        // °C
            $table->unsignedSmallInteger('systolic')->nullable();    // mmHg
            $table->unsignedSmallInteger('diastolic')->nullable();   // mmHg
            $table->unsignedSmallInteger('pulse')->nullable();       // beats / minute
            $table->unsignedSmallInteger('respiratory_rate')->nullable();
            $table->unsignedSmallInteger('spo2')->nullable();        // %
            $table->decimal('weight_kg', 5, 1)->nullable();
            $table->unsignedSmallInteger('pain_score')->nullable();  // 0 to 10

            $table->text('symptoms');
            $table->text('notes')->nullable();
            $table->string('priority', 20);                          // emergency | urgent | routine
            $table->boolean('escalated')->default(false);
            $table->timestamps();

            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('triage_assessments');
    }
};
