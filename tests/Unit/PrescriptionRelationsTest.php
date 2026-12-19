<?php

namespace Tests\Unit;

use App\Models\Patient;
use App\Models\Prescription;
use App\Models\Visit;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Tests\TestCase;

class PrescriptionRelationsTest extends TestCase
{
    public function test_prescription_exposes_patient_and_visit_relations(): void
    {
        $prescription = new Prescription;

        $this->assertInstanceOf(BelongsTo::class, $prescription->patient());
        $this->assertInstanceOf(Patient::class, $prescription->patient()->getRelated());

        $this->assertInstanceOf(BelongsTo::class, $prescription->visit());
        $this->assertInstanceOf(Visit::class, $prescription->visit()->getRelated());
    }
}
