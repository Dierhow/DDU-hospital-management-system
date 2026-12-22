<?php

namespace App\Http\Controllers;

use App\Models\LabRequest;
use App\Models\Prescription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DoctorPrescriptionController extends Controller
{
    public function index(Request $request)
    {
        return response()->json(
            Prescription::with([
                'patient:id,card_number,first_name,middle_name,last_name',
                'visit:id,emergency_name',
                'consultation:id,diagnosis,status,started_at',
            ])
                ->whereHas('consultation', fn ($query) => $query->where('doctor_id', $request->user()->id))
                ->orderByRaw("case when status = 'rejected' then 0 else 1 end")
                ->latest('updated_at')
                ->limit(200)
                ->get()
        );
    }

    public function storeFromLab(Request $request, LabRequest $labRequest)
    {
        $doctor = $request->user();
        abort_unless((int) $labRequest->requested_by === (int) $doctor->id, 403, 'This is not your lab request.');
        abort_unless($labRequest->status === 'completed', 422, 'Prescriptions can only be added from a released lab result.');

        $consultation = $labRequest->consultation;
        abort_unless($consultation && (int) $consultation->doctor_id === (int) $doctor->id, 403, 'This is not your consultation.');

        $data = $request->validate([
            'prescriptions' => ['required', 'array', 'min:1', 'max:20'],
            'prescriptions.*.drug' => ['required', 'string', 'max:150'],
            'prescriptions.*.instructions' => ['nullable', 'string', 'max:500'],
            'prescriptions.*.quantity' => ['nullable', 'integer', 'min:1', 'max:1000'],
        ]);

        $prescriptions = DB::transaction(function () use ($data, $labRequest, $consultation) {
            return collect($data['prescriptions'])->map(fn (array $line) => Prescription::create([
                'consultation_id' => $consultation->id,
                'visit_id' => $labRequest->visit_id,
                'patient_id' => $labRequest->patient_id,
                'drug' => $line['drug'],
                'instructions' => $line['instructions'] ?? null,
                'quantity' => $line['quantity'] ?? null,
                'status' => 'pending',
            ]));
        });

        return response()->json([
            'message' => 'Prescription sent to the pharmacist.',
            'prescriptions' => $prescriptions->values(),
        ], 201);
    }
}
