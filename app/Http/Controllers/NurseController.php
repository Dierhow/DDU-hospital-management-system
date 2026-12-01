<?php

namespace App\Http\Controllers;

use App\Models\NursingNote;
use App\Models\TriageAssessment;
use App\Models\Visit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class NurseController extends Controller
{
    private const PATIENT = 'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth';

    // Emergency first, then urgent, then routine
    private const PRIORITY_ORDER = "case priority when 'emergency' then 0 when 'urgent' then 1 else 2 end";

    /**
     * GET /api/nurse/summary   (dashboard)
     */
    public function summary(Request $request)
    {
        $today = now()->toDateString();

        return response()->json([
            'stats' => [
                'waiting_triage'      => Visit::where('status', 'waiting_triage')->count(),
                'my_triage_today'     => TriageAssessment::where('nurse_id', $request->user()->id)->whereDate('created_at', $today)->count(),
                'emergencies_waiting' => Visit::where('status', 'in_queue')->where('priority', 'emergency')->count(),
                'escalations_today'   => TriageAssessment::where('escalated', true)->whereDate('created_at', $today)->count()
                                       + NursingNote::where('is_escalation', true)->whereDate('created_at', $today)->count(),
            ],
            'waiting' => Visit::with(self::PATIENT)
                ->where('status', 'waiting_triage')
                ->orderBy('arrived_at')
                ->limit(8)
                ->get(),
            'queue' => Visit::with(self::PATIENT)
                ->where('status', 'in_queue')
                ->orderByRaw(self::PRIORITY_ORDER)
                ->orderBy('arrived_at')
                ->limit(8)
                ->get(),
        ]);
    }

    /**
     * GET /api/nurse/visits?scope=waiting|care
     * waiting = still to be triaged.  care = in the OPD queue or with a doctor.
     */
    public function visits(Request $request)
    {
        $query = Visit::with([self::PATIENT, 'latestTriage', 'latestNote']);

        if ($request->input('scope') === 'care') {
            $query->whereIn('status', ['in_queue', 'in_consultation'])
                  ->orderByRaw(self::PRIORITY_ORDER)
                  ->orderBy('arrived_at');
        } else {
            $query->where('status', 'waiting_triage')->orderBy('arrived_at');
        }

        return response()->json($query->limit(200)->get());
    }

    /**
     * POST /api/nurse/visits/{visit}/triage
     * Saves vital signs, symptoms and priority, then puts the patient in the OPD queue.
     */
    public function triage(Request $request, Visit $visit)
    {
        if (! in_array($visit->status, ['waiting_triage', 'in_queue'], true)) {
            return response()->json(['message' => 'This patient cannot be triaged now.'], 422);
        }

        $data = $request->validate([
            'temperature'      => ['nullable', 'numeric', 'between:30,45'],
            'systolic'         => ['nullable', 'integer', 'between:50,260', 'required_with:diastolic'],
            'diastolic'        => ['nullable', 'integer', 'between:30,160', 'required_with:systolic'],
            'pulse'            => ['nullable', 'integer', 'between:20,250'],
            'respiratory_rate' => ['nullable', 'integer', 'between:5,80'],
            'spo2'             => ['nullable', 'integer', 'between:50,100'],
            'weight_kg'        => ['nullable', 'numeric', 'between:1,400'],
            'pain_score'       => ['nullable', 'integer', 'between:0,10'],
            'symptoms'         => ['required', 'string', 'max:1000'],
            'notes'            => ['nullable', 'string', 'max:1000'],
            'priority'         => ['required', Rule::in(['emergency', 'urgent', 'routine'])],
        ]);

        if (isset($data['systolic'], $data['diastolic']) && $data['systolic'] <= $data['diastolic']) {
            throw ValidationException::withMessages([
                'systolic' => ['The upper blood pressure must be higher than the lower one.'],
            ]);
        }

        $emergency = $data['priority'] === 'emergency';

        DB::transaction(function () use ($data, $visit, $request, $emergency) {
            TriageAssessment::create($data + [
                'visit_id'   => $visit->id,
                'patient_id' => $visit->patient_id,
                'nurse_id'   => $request->user()->id,
                'escalated'  => $emergency,
            ]);

            $visit->update([
                'status'       => 'in_queue',
                'priority'     => $data['priority'],
                'is_emergency' => $emergency || $visit->is_emergency,
            ]);
        });

        return response()->json([
            'message' => $emergency
                ? 'EMERGENCY: alert the doctor now. The patient is first in the queue.'
                : 'Triage saved. The patient is in the OPD queue.',
            'alert' => $emergency,
        ], 201);
    }

    /**
     * POST /api/nurse/visits/{visit}/notes
     * A nursing observation for a patient who is in care.
     */
    public function note(Request $request, Visit $visit)
    {
        $data = $request->validate([
            'note' => ['required', 'string', 'max:1000'],
        ]);

        if (! in_array($visit->status, Visit::OPEN_STATUSES, true)) {
            return response()->json(['message' => 'This visit is closed.'], 422);
        }

        NursingNote::create([
            'visit_id'      => $visit->id,
            'nurse_id'      => $request->user()->id,
            'note'          => $data['note'],
            'is_escalation' => false,
        ]);

        return response()->json(['message' => 'Observation saved.'], 201);
    }

    /**
     * POST /api/nurse/visits/{visit}/escalate
     * Raises a patient to EMERGENCY (for example when they get worse in the queue).
     */
    public function escalate(Request $request, Visit $visit)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:500'],
        ]);

        if (! in_array($visit->status, Visit::OPEN_STATUSES, true)) {
            return response()->json(['message' => 'This visit is closed.'], 422);
        }

        if ($visit->priority === 'emergency') {
            return response()->json(['message' => 'This patient is already marked as an emergency.'], 422);
        }

        DB::transaction(function () use ($visit, $data, $request) {
            NursingNote::create([
                'visit_id'      => $visit->id,
                'nurse_id'      => $request->user()->id,
                'note'          => 'ESCALATED TO EMERGENCY: ' . $data['reason'],
                'is_escalation' => true,
            ]);

            $visit->update([
                'priority'     => 'emergency',
                'is_emergency' => true,
                // a patient who was not triaged yet goes straight to the doctor's queue
                'status'       => $visit->status === 'waiting_triage' ? 'in_queue' : $visit->status,
            ]);
        });

        return response()->json([
            'message' => 'Escalated to emergency. Alert the doctor now.',
        ]);
    }
}
