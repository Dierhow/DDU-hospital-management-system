<?php

namespace Tests\Unit;

use App\Models\Appointment;
use App\Models\Consultation;
use App\Models\Department;
use App\Models\NursingNote;
use App\Models\Referral;
use App\Models\TriageAssessment;
use App\Models\Visit;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Tests\TestCase;

class VisitRelationsTest extends TestCase
{
    public function test_visit_exposes_triage_and_nursing_note_relations(): void
    {
        $visit = new Visit;

        $this->assertInstanceOf(HasMany::class, $visit->triageAssessments());
        $this->assertInstanceOf(TriageAssessment::class, $visit->triageAssessments()->getRelated());

        $this->assertInstanceOf(HasOne::class, $visit->latestTriage());
        $this->assertInstanceOf(TriageAssessment::class, $visit->latestTriage()->getRelated());

        $this->assertInstanceOf(HasMany::class, $visit->notes());
        $this->assertInstanceOf(NursingNote::class, $visit->notes()->getRelated());

        $this->assertInstanceOf(HasOne::class, $visit->latestNote());
        $this->assertInstanceOf(NursingNote::class, $visit->latestNote()->getRelated());

        $this->assertInstanceOf(HasOne::class, $visit->latestReferral());
        $this->assertInstanceOf(Referral::class, $visit->latestReferral()->getRelated());
    }

    public function test_visit_exposes_appointment_and_consultation_relations(): void
    {
        $visit = new Visit;

        $this->assertInstanceOf(BelongsTo::class, $visit->appointment());
        $this->assertInstanceOf(Appointment::class, $visit->appointment()->getRelated());

        $this->assertInstanceOf(BelongsTo::class, $visit->department());
        $this->assertInstanceOf(Department::class, $visit->department()->getRelated());

        $this->assertInstanceOf(HasMany::class, $visit->consultations());
        $this->assertInstanceOf(Consultation::class, $visit->consultations()->getRelated());
    }

    public function test_appointment_exposes_the_visit_created_on_arrival(): void
    {
        $appointment = new Appointment;

        $this->assertInstanceOf(HasOne::class, $appointment->visit());
        $this->assertInstanceOf(Visit::class, $appointment->visit()->getRelated());
    }

    public function test_doctor_assigned_appointments_skip_triage_but_department_appointments_do_not(): void
    {
        $assignedAppointment = new Appointment(['doctor_id' => 12]);
        $departmentAppointment = new Appointment(['department_id' => 4]);

        $this->assertSame('in_queue', Visit::statusAfterReceptionArrival($assignedAppointment));
        $this->assertSame('waiting_triage', Visit::statusAfterReceptionArrival($departmentAppointment));
        $this->assertSame('waiting_triage', Visit::statusAfterReceptionArrival(null));
    }
}
