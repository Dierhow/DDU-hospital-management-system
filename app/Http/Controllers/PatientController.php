<?php
namespace App\Http\Controllers;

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
            'first_name'              => ['required', 'string', 'max:60'],
            'middle_name'             => ['nullable', 'string', 'max:60'],
            'last_name'               => ['required', 'string', 'max:60'],
            'gender'                  => ['required', Rule::in(['male', 'female'])],
            'date_of_birth'           => ['nullable', 'date', 'before_or_equal:today'],
            'phone'                   => array_merge(['required', 'string'], $phone),
            'address'                 => ['nullable', 'string', 'max:255'],
            'emergency_contact_name'  => ['nullable', 'string', 'max:120'],
            'emergency_contact_phone' => array_merge(['nullable', 'string'], $phone),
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
            $term = '%' . trim($request->input('search')) . '%';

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
            'complaint'         => ['nullable', 'string', 'max:255'],
            'send_to_triage'    => ['nullable', 'boolean'],
            'confirm_duplicate' => ['nullable', 'boolean'],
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
                    'message'    => 'A similar patient is already registered.',
                    'duplicates' => $duplicates,
                ], 409);
            }
        }

        $patient = DB::transaction(function () use ($data, $request) {
            $patient = Patient::create([
                'first_name'              => $data['first_name'],
                'middle_name'             => $data['middle_name'] ?? null,
                'last_name'               => $data['last_name'],
                'gender'                  => $data['gender'],
                'date_of_birth'           => $data['date_of_birth'] ?? null,
                'phone'                   => $data['phone'],
                'address'                 => $data['address'] ?? null,
                'emergency_contact_name'  => $data['emergency_contact_name'] ?? null,
                'emergency_contact_phone' => $data['emergency_contact_phone'] ?? null,
                'registered_by'           => $request->user()->id,
            ]);

            // Card number from the id: DD-000001
            $patient->update(['card_number' => sprintf('DD-%06d', $patient->id)]);

            if ($request->boolean('send_to_triage')) {
                Visit::recordArrival($patient, $data['complaint'] ?? null, $request->user()->id);
            }

            return $patient;
        });

        return response()->json([
            'message' => $request->boolean('send_to_triage')
                ? 'Patient registered and sent to triage.'
                : 'Patient registered.',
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
     * POST /api/reception/patients/{patient}/arrival
     * The patient arrived: they go to triage before the normal OPD queue.
     */
    public function arrival(Request $request, Patient $patient)
    {
        $data = $request->validate([
            'complaint' => ['required', 'string', 'max:255'],
        ]);

        if ($patient->visits()->open()->exists()) {
            return response()->json([
                'message' => "{$patient->name} is already waiting or being seen.",
            ], 422);
        }

        $visit = Visit::recordArrival($patient, $data['complaint'], $request->user()->id);

        return response()->json([
            'message' => 'Arrival recorded. Patient sent to triage.',
            'visit'   => $visit,
        ], 201);
    }
}
