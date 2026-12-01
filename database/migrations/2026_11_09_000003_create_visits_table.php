<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

// One row each time a patient arrives. The nurse's triage and the doctor's
// consultation later update the same row.
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('visits', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->nullable()->constrained('patients');   // empty for an unregistered emergency
            $table->string('emergency_name', 120)->nullable();
            $table->string('complaint')->nullable();
            // waiting_triage | in_queue | in_consultation | completed | cancelled
            $table->string('status', 20)->default('waiting_triage');
            $table->string('priority', 20)->nullable();                              // emergency | urgent | routine
            $table->boolean('is_emergency')->default(false);
            $table->foreignId('appointment_id')->nullable()->constrained('appointments')->nullOnDelete();
            $table->foreignId('arrived_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('arrived_at');
            $table->timestamps();

            $table->index('status');
            $table->index('arrived_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('visits');
    }
};
