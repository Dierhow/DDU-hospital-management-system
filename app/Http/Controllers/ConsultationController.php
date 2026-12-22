<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Consultation;
use App\Models\Department;
use App\Models\LabRequest;
use App\Models\LabTest;
use App\Models\Prescription;
use App\Models\Referral;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class ConsultationController extends Controller
{
    private const PATIENT = 'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth';

    // A doctor can only open their own consultations.
    private function mine(Request $request, Consultation $consultation): void
    {
        abort_unless($consultation->doctor_id === $request->user()->id, 403, 'This is not your consultation.');
    }

    /**
     * GET /api/doctor/lab-tests   (the list the doctor ticks)
     */
    public function labTests()
    {
        return response()->json(
            LabTest::where('is_active', true)->orderBy('category')->orderBy('name')->get(['id', 'name', 'category'])
        );
    }

    /**
     * GET /api/doctor/departments   (where a patient can be referred)
     */
    public function departments()
    {
        return response()->json(
            Department::where('is_active', true)->orderBy('name')->get(['id', 'name'])
        );
    }

    /**
     * GET /api/doctor/consultations?status=in_progress|rx_rejected
     */
    public function index(Request $request)
    {
        $status = $request->input('status', 'in_progress');
        abort_if($status === 'awaiting_results', 422, 'Awaiting laboratory requests are available in the Lab Results workspace.');

        $query = Consultation::with([self::PATIENT, 'visit:id,emergency_name,priority,complaint', 'department:id,name'])
            ->where('doctor_id', $request->user()->id);

        if ($status === 'rx_rejected') {
            // consultations whose prescription the pharmacy sent back
            $query->whereHas('prescriptions', fn ($q) => $q->where('status', 'rejected'));
        } else {
            $query->where('status', $status);
        }

        return response()->json($query->latest('started_at')->get());
    }

    /**
     * GET /api/doctor/consultations/{consultation}
     */
    public function show(Request $request, Consultation $consultation)
    {
        $this->mine($request, $consultation);
        abort_unless(
            $consultation->status === 'in_progress',
            422,
            $consultation->status === 'awaiting_results'
                ? 'This visit is waiting for laboratory results. View its requests in the Lab Results workspace.'
                : 'This consultation is no longer active.'
        );

        $consultation->load([
            'patient',
            'department:id,name',
            'visit.latestTriage',
            'visit.notes.nurse:id,name',
            'prescriptions' => fn ($q) => $q->where('status', '!=', 'superseded'),
            'labRequests.labTest:id,name,category',
            'referral.toDepartment:id,name',
        ]);

        // results that are not verified and released are never sent to the doctor
        $consultation->labRequests->each->hideUnreleased();

        return response()->json($consultation);
    }

    /**
     * PUT /api/doctor/consultations/{consultation}
     * action = complete      finish the consultation (discharge, follow-up or referral)
     * action = send_to_lab   keep the patient open while the laboratory works
     */
    public function update(Request $request, Consultation $consultation)
    {
        $this->mine($request, $consultation);

        if ($consultation->status !== 'in_progress') {
            return response()->json(['message' => 'This consultation is not open for changes.'], 422);
        }

        $data = $request->validate([
            'action'                       => ['required', Rule::in(['complete', 'send_to_lab'])],
            'diagnosis'                    => ['nullable', 'string', 'max:255'],
            'treatment'                    => ['nullable', 'string', 'max:2000'],
            'notes'                        => ['nullable', 'string', 'max:2000'],

            'prescriptions'                => ['nullable', 'array', 'max:20'],
            'prescriptions.*.drug'         => ['required', 'string', 'max:150'],
            'prescriptions.*.instructions' => ['nullable', 'string', 'max:500'],
            'prescriptions.*.quantity'     => ['nullable', 'integer', 'min:1', 'max:1000'],

            'lab_test_ids'                 => ['nullable', 'array', 'max:40'],
            'lab_test_ids.*'               => [Rule::exists('lab_tests', 'id')->where('is_active', true)],

            'outcome'                      => ['nullable', Rule::in(['discharge', 'follow_up', 'refer'])],
            'follow_up_date'               => ['nullable', 'date', 'after_or_equal:today'],
            'department_id'                => ['nullable', Rule::exists('departments', 'id')->where('is_active', true)],
            'referral_reason'              => ['nullable', 'string', 'max:500'],
        ]);

        $doctor = $request->user();
        $visit = $consultation->visit;

        // Tests that are not requested yet (a test is never ordered twice)
        $alreadyOrdered = $consultation->labRequests()->pluck('lab_test_id')->all();
        $newTests = array_values(array_diff(array_unique(array_map('intval', $data['lab_test_ids'] ?? [])), $alreadyOrdered));

        // ---------- Rules for each action ----------
        $errors = [];

        if ($data['action'] === 'send_to_lab') {
            if (count($newTests) === 0) {
                $errors['lab_test_ids'] = ['Tick at least one new test to send the patient to the laboratory.'];
            }
        } else {
            if ($newTests) {
                $errors['lab_test_ids'] = ['Send newly selected laboratory tests first. The consultation will remain open until the results are released.'];
            }

            if ($consultation->labRequests()->where('status', '!=', 'completed')->exists()) {
                $errors['lab_test_ids'] = ['The consultation cannot be completed while laboratory results are pending.'];
            }

            if (empty($data['diagnosis'])) {
                $errors['diagnosis'] = ['Enter the diagnosis to complete the consultation.'];
            }

            if (empty($data['outcome'])) {
                $errors['outcome'] = ['Choose what happens next: discharge, follow-up or referral.'];
            }

            if (($data['outcome'] ?? null) === 'follow_up') {
                if (empty($data['follow_up_date'])) {
                    $errors['follow_up_date'] = ['Choose the follow-up date.'];
                }
                if (! $consultation->patient_id) {
                    $errors['outcome'] = ['A follow-up needs a registered patient. Register the patient first.'];
                }
            }

            if (($data['outcome'] ?? null) === 'refer') {
                if (empty($data['department_id'])) {
                    $errors['department_id'] = ['Choose the department.'];
                } elseif ((int) $data['department_id'] === (int) $consultation->department_id) {
                    $errors['department_id'] = ['Choose a different department from your own.'];
                }

                if (empty($data['referral_reason'])) {
                    $errors['referral_reason'] = ['Write the reason for the referral.'];
                }
            }
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        // ---------- Save everything together ----------
        DB::transaction(function () use ($data, $consultation, $visit, $doctor, $newTests) {

            $consultation->update([
                'diagnosis' => $data['diagnosis'] ?? null,
                'treatment' => $data['treatment'] ?? null,
                'notes'     => $data['notes'] ?? null,
            ]);

            // Prescriptions: replace the ones the pharmacy has not dispensed yet
            $consultation->prescriptions()->where('status', 'pending')->delete();

            foreach ($data['prescriptions'] ?? [] as $line) {
                Prescription::create([
                    'consultation_id' => $consultation->id,
                    'visit_id'        => $visit->id,
                    'patient_id'      => $consultation->patient_id,
                    'drug'            => $line['drug'],
                    'instructions'    => $line['instructions'] ?? null,
                    'quantity'        => $line['quantity'] ?? null,
                    'status'          => 'pending',
                ]);
            }

            // Laboratory requests
            foreach ($newTests as $testId) {
                LabRequest::create([
                    'consultation_id' => $consultation->id,
                    'visit_id'        => $visit->id,
                    'patient_id'      => $consultation->patient_id,
                    'lab_test_id'     => $testId,
                    'requested_by'    => $doctor->id,
                    'status'          => 'requested',
                ]);
            }

            // ----- Send to the laboratory: stay open until the results come back -----
            if ($data['action'] === 'send_to_lab') {
                $consultation->update(['status' => 'awaiting_results']);
                $visit->update(['status' => 'awaiting_results']);
                return;
            }

            // ----- Complete -----
            $consultation->update([
                'status'         => 'completed',
                'outcome'        => $data['outcome'],
                'follow_up_date' => $data['outcome'] === 'follow_up' ? $data['follow_up_date'] : null,
                'completed_at'   => now(),
            ]);

            if ($data['outcome'] === 'refer') {
                Referral::create([
                    'visit_id'           => $visit->id,
                    'consultation_id'    => $consultation->id,
                    'patient_id'         => $consultation->patient_id,
                    'from_department_id' => $consultation->department_id,
                    'to_department_id'   => $data['department_id'],
                    'referred_by'        => $doctor->id,
                    'reason'             => $data['referral_reason'],
                ]);

                // The patient joins the OTHER department's queue, with the same priority
                $visit->update([
                    'status'        => 'in_queue',
                    'department_id' => $data['department_id'],
                    'doctor_id'     => null,
                ]);
                return;
            }

            if ($data['outcome'] === 'follow_up') {
                Appointment::create([
                    'patient_id'   => $consultation->patient_id,
                    'doctor_id'    => $doctor->id,
                    'scheduled_at' => \Illuminate\Support\Carbon::parse($data['follow_up_date'])->setTime(9, 0),
                    'reason'       => 'Follow-up: ' . ($data['diagnosis'] ?? ''),
                    'status'       => 'scheduled',
                    'booked_by'    => $doctor->id,
                ]);
            }

            $visit->update(['status' => 'completed']);
        });

        $destinations = [];
        if ($newTests) {
            $destinations[] = 'laboratory';
        }
        if (! empty($data['prescriptions'])) {
            $destinations[] = 'pharmacy';
        }

        $message = match (true) {
            $data['action'] === 'send_to_lab'     => 'Consultation saved.',
            $data['outcome'] === 'refer'          => 'Consultation completed. The patient was referred and joins the other department\'s queue.',
            $data['outcome'] === 'follow_up'      => 'Consultation completed. The follow-up appointment is booked.',
            default                               => 'Consultation completed.',
        };
        if ($destinations) {
            $requestLabel = count($destinations) === 1 ? 'Request' : 'Requests';
            $message .= " {$requestLabel} sent to the " . implode(' and ', $destinations) . '.';
        }

        return response()->json(['message' => $message, 'sent_to' => $destinations]);
    }

    /**
     * PUT /api/doctor/consultations/{consultation}/prescriptions
     * The pharmacy rejected the prescription: the doctor sends a corrected one.
     */
    public function revisePrescriptions(Request $request, Consultation $consultation)
    {
        $this->mine($request, $consultation);

        $data = $request->validate([
            'prescriptions'                => ['required', 'array', 'min:1', 'max:20'],
            'prescriptions.*.drug'         => ['required', 'string', 'max:150'],
            'prescriptions.*.instructions' => ['nullable', 'string', 'max:500'],
            'prescriptions.*.quantity'     => ['nullable', 'integer', 'min:1', 'max:1000'],
        ]);

        if (! $consultation->prescriptions()->where('status', 'rejected')->exists()) {
            return response()->json(['message' => 'There is no rejected prescription to correct.'], 422);
        }

        DB::transaction(function () use ($consultation, $data) {
            // keep the rejected lines as history, and add the corrected ones
            $consultation->prescriptions()->where('status', 'rejected')->update(['status' => 'superseded']);

            foreach ($data['prescriptions'] as $line) {
                Prescription::create([
                    'consultation_id' => $consultation->id,
                    'visit_id'        => $consultation->visit_id,
                    'patient_id'      => $consultation->patient_id,
                    'drug'            => $line['drug'],
                    'instructions'    => $line['instructions'] ?? null,
                    'quantity'        => $line['quantity'] ?? null,
                    'status'          => 'pending',
                ]);
            }
        });

        return response()->json(['message' => 'Corrected prescription sent to the pharmacy.']);
    }

    /**
     * POST /api/doctor/consultations/{consultation}/resume
     * The results are back: the doctor continues the consultation.
     */
    public function resume(Request $request, Consultation $consultation)
    {
        $this->mine($request, $consultation);

        if ($consultation->status === 'in_progress') {
            return response()->json(['message' => 'The consultation is already open.']);
        }

        if ($consultation->status !== 'awaiting_results') {
            return response()->json(['message' => 'This consultation is not waiting for results.'], 422);
        }

        DB::transaction(function () use ($consultation) {
            $consultation->update(['status' => 'in_progress']);
            $consultation->visit->update(['status' => 'in_consultation']);
        });

        return response()->json(['message' => 'Consultation reopened.']);
    }
}
