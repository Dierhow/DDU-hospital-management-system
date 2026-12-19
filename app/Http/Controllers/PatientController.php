<?php

namespace App\Http\Controllers;

use App\Models\Department;
use App\Models\Patient;
use App\Models\Visit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class PatientController extends Controller
{
    // Rules shared by "register" and "edit".
    private function rules(): array
    {
        $phone = ['regex:/^\+?[0-9\s\-]{9,15}$/'];

        return [
            'first_name' => ['required', 'string', 'max:60'],
            'middle_name' => ['nullable', 'string', 'max:60'],
            'last_name' => ['required', 'string', 'max:60'],
            'gender' => ['required', Rule::in(['male', 'female'])],
            'age' => ['required', 'integer', 'between:0,150'],
            'date_of_birth' => ['nullable', 'date', 'before_or_equal:today'],
            'phone' => array_merge(['required', 'string'], $phone),
            'address' => ['nullable', 'string', 'max:255'],
            'emergency_contact_name' => ['nullable', 'string', 'max:120'],
            'emergency_contact_phone' => array_merge(['nullable', 'string'], $phone),
            'blood_group' => ['nullable', Rule::in(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'])],
            'family_history' => ['nullable', 'array', 'max:'.count(Patient::FAMILY_HISTORY_OPTIONS)],
            'family_history.*' => ['string', 'distinct', Rule::in(Patient::FAMILY_HISTORY_OPTIONS)],
            'family_history_other' => [
                Rule::requiredIf(fn () => is_array(request()->input('family_history'))
                    && in_array('other', request()->input('family_history'), true)),
                'nullable',
                'string',
                'max:255',
            ],
        ];
    }

    /**
     * GET /api/reception/patients?search=
     */
    public function index(Request $request)
    {
        $query = Patient::query()->withExists([
            'visits as has_open_visit' => fn ($q) => $q->open(),
        ]);

        if ($request->filled('search')) {
            $term = '%'.trim($request->input('search')).'%';

            $query->where(function ($q) use ($term) {
                $q->where('first_name', 'ilike', $term)
                    ->orWhere('middle_name', 'ilike', $term)
                    ->orWhere('last_name', 'ilike', $term)
                    ->orWhereRaw("concat(first_name, ' ', last_name) ilike ?", [$term])
                    ->orWhere('phone', 'ilike', $term)
                    ->orWhere('card_number', 'ilike', $term);
            });
        }

        return response()->json($query->latest()->limit(100)->get());
    }

    /**
     * POST /api/reception/patients
     * Registers a patient. If someone with the same name or phone exists,
     * it answers 409 with the possible duplicates; the browser asks the
     * receptionist and may send again with confirm_duplicate = true.
     */
    public function store(Request $request)
    {
        $data = $request->validate(array_merge($this->rules(), [
            'complaint' => ['nullable', 'string', 'max:255'],
            'send_to_triage' => ['nullable', 'boolean'],
            'confirm_duplicate' => ['nullable', 'boolean'],
            'department_id' => [
                Rule::requiredIf($request->boolean('send_to_triage')),
                'nullable',
                'integer',
                Rule::exists('departments', 'id')->where('is_active', true),
            ],
        ]));

        if (! $request->boolean('confirm_duplicate')) {
            $duplicates = Patient::query()
                ->where(function ($q) use ($data) {
                    $q->where('phone', $data['phone'])
                        ->orWhere(function ($q2) use ($data) {
                            $q2->whereRaw('lower(first_name) = ?', [mb_strtolower($data['first_name'])])
                                ->whereRaw('lower(last_name) = ?', [mb_strtolower($data['last_name'])]);
                        });
                })
                ->withExists(['visits as has_open_visit' => fn ($q) => $q->open()])
                ->limit(5)
                ->get();

            if ($duplicates->isNotEmpty()) {
                return response()->json([
                    'message' => 'A similar patient is already registered.',
                    'duplicates' => $duplicates,
                ], 409);
            }
        }

        $patient = DB::transaction(function () use ($data, $request) {
            $patient = Patient::create([
                'first_name' => $data['first_name'],
                'middle_name' => $data['middle_name'] ?? null,
                'last_name' => $data['last_name'],
                'gender' => $data['gender'],
                'age' => $data['age'],
                'date_of_birth' => $data['date_of_birth'] ?? null,
                'phone' => $data['phone'],
                'address' => $data['address'] ?? null,
                'emergency_contact_name' => $data['emergency_contact_name'] ?? null,
                'emergency_contact_phone' => $data['emergency_contact_phone'] ?? null,
                'blood_group' => $data['blood_group'] ?? null,
                'family_history' => $data['family_history'] ?? [],
                'family_history_other' => $data['family_history_other'] ?? null,
                'registered_by' => $request->user()->id,
            ]);

            // Card number from the id: DD-000001
            $patient->update(['card_number' => sprintf('DD-%06d', $patient->id)]);

            if ($request->boolean('send_to_triage')) {
                Visit::recordArrival($patient, $data['complaint'] ?? null, $request->user()->id, null, $data['department_id']);
            }

            return $patient;
        });

        return response()->json([
            'message' => $request->boolean('send_to_triage')
                ? 'Patient created successfully and sent to '.Department::findOrFail($data['department_id'])->name.' for triage.'
                : 'Patient created successfully.',
            'patient' => $patient->fresh(),
        ], 201);
    }

    /**
     * PUT /api/reception/patients/{patient}
     */
    public function update(Request $request, Patient $patient)
    {
        $patient->update($request->validate($this->rules()));

        return response()->json([
            'message' => 'Patient details updated.',
            'patient' => $patient->fresh(),
        ]);
    }

    /**
     * DELETE /api/reception/patients/{patient}
     */
    public function destroy(Patient $patient)
    {
        $deleted = DB::transaction(function () use ($patient) {
            $patient = Patient::whereKey($patient->id)->lockForUpdate()->firstOrFail();
            $tablesWithPatientHistory = [
                'appointments',
                'triage_assessments',
                'visits',
                'consultations',
                'prescriptions',
                'lab_requests',
                'referrals',
                'bills',
            ];

            foreach ($tablesWithPatientHistory as $table) {
                if (DB::table($table)->where('patient_id', $patient->id)->exists()) {
                    return false;
                }
            }

            $patient->delete();

            return true;
        });

        if (! $deleted) {
            return response()->json([
                'message' => 'This patient cannot be deleted because visits or medical records are linked to the registration.',
            ], 422);
        }

        return response()->json(['message' => 'Patient registration deleted.']);
    }

    /**
     * POST /api/reception/patients/{patient}/arrival
     * The patient arrived: they go to triage before the normal OPD queue.
     */
    public function arrival(Request $request, Patient $patient)
    {
        $data = $request->validate([
            'complaint' => ['required', 'string', 'max:255'],
            'department_id' => ['required', 'integer', Rule::exists('departments', 'id')->where('is_active', true)],
        ]);

        if ($patient->visits()->open()->exists()) {
            return response()->json([
                'message' => "{$patient->name} is already waiting or being seen.",
            ], 422);
        }

        $visit = Visit::recordArrival($patient, $data['complaint'], $request->user()->id, null, $data['department_id']);

        return response()->json([
            'message' => 'Arrival recorded. '.$patient->name.' sent to '.Department::findOrFail($data['department_id'])->name.' for triage.',
            'visit' => $visit,
        ], 201);
    }
}
