<?php

namespace Tests\Unit;

use App\Models\NursingNote;
use App\Models\TriageAssessment;
use App\Models\Visit;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Tests\TestCase;

class VisitRelationsTest extends TestCase
{
    public function test_visit_exposes_triage_and_nursing_note_relations(): void
    {
        $visit = new Visit();

        $this->assertInstanceOf(HasMany::class, $visit->triageAssessments());
        $this->assertInstanceOf(TriageAssessment::class, $visit->triageAssessments()->getRelated());

        $this->assertInstanceOf(HasOne::class, $visit->latestTriage());
        $this->assertInstanceOf(TriageAssessment::class, $visit->latestTriage()->getRelated());

        $this->assertInstanceOf(HasMany::class, $visit->notes());
        $this->assertInstanceOf(NursingNote::class, $visit->notes()->getRelated());

        $this->assertInstanceOf(HasOne::class, $visit->latestNote());
        $this->assertInstanceOf(NursingNote::class, $visit->latestNote()->getRelated());
    }
}
