<?php

namespace Tests\Unit;

use App\Models\Patient;
use Illuminate\Support\Carbon;
use PHPUnit\Framework\TestCase;

class PatientTest extends TestCase
{
    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    public function test_it_computes_the_name_and_age(): void
    {
        Carbon::setTestNow('2026-11-12');

        $patient = new Patient([
            'first_name' => 'Amina',
            'middle_name' => 'Nuru',
            'last_name' => 'Ali',
            'date_of_birth' => '2000-11-13',
        ]);

        $this->assertSame('Amina Nuru Ali', $patient->name);
        $this->assertSame(25, $patient->age);
    }

    public function test_age_is_null_when_date_of_birth_is_missing(): void
    {
        $patient = new Patient(['date_of_birth' => null]);

        $this->assertNull($patient->age);
    }

    public function test_stored_age_takes_precedence_over_date_of_birth(): void
    {
        Carbon::setTestNow('2026-11-12');

        $patient = new Patient([
            'age' => 31,
            'date_of_birth' => '2000-11-13',
        ]);

        $this->assertSame(31, $patient->age);
    }

    public function test_it_casts_family_history_to_an_array_and_accepts_blood_group(): void
    {
        $patient = new Patient([
            'family_history' => ['diabetes', 'other'],
            'family_history_other' => 'Thyroid condition',
            'blood_group' => 'O+',
        ]);

        $this->assertSame(['diabetes', 'other'], $patient->family_history);
        $this->assertSame('Thyroid condition', $patient->family_history_other);
        $this->assertSame('O+', $patient->blood_group);
    }
}
