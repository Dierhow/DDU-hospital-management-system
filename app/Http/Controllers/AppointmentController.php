<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Visit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AppointmentController extends Controller
{
    private const PATIENT_COLUMNS = 'patient:id,card_number,first_name,middle_name,last_name';

    /**
     * GET /api/reception/appointments?range=today|upcoming|all
     */
    public function index(Request $request)
    {
        $query = Appointment::with([self::PATIENT_COLUMNS, 'doctor:id,name,specialization']);

        match ($request->input('range', 'today')) {
            'today'    => $query->whereDate('scheduled_at', now()->toDateString()),
            'upcoming' => $query->where('scheduled_at', '>=', now()->startOfDay())->where('status', 'scheduled'),
            default    => null,
        };

        return response()->json($query->orderBy('scheduled_at')->limit(200)->get());
    }

    /**
     * POST /api/reception/appointments
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'patient_id'   => ['required', 'exists:patients,id'],
            'doctor_id'    => ['nullable', Rule::exists('users', 'id')->where('role', 'doctor')->whereNull('deleted_at')],
            'scheduled_at' => ['required', 'date', 'after_or_equal:today'],
            'reason'       => ['nullable', 'string', 'max:255'],
        ]);

        $appointment = Appointment::create($data + [
            'status'    => 'scheduled',
            'booked_by' => $request->user()->id,
        ]);

        return response()->json([
            'message'     => 'Appointment booked.',
            'appointment' => $appointment->load([self::PATIENT_COLUMNS, 'doctor:id,name,specialization']),
        ], 201);
    }

    /**
     * PATCH /api/reception/appointments/{appointment}/arrive
     * The patient came for the appointment: record the arrival (goes to triage).
     */
    public function arrive(Request $request, Appointment $appointment)
    {
        if ($appointment->status !== 'scheduled') {
            return response()->json(['message' => 'This appointment is not waiting for an arrival.'], 422);
        }

        $patient = $appointment->patient;

        if ($patient->visits()->open()->exists()) {
            return response()->json(['message' => "{$patient->name} is already waiting or being seen."], 422);
        }

        DB::transaction(function () use ($appointment, $patient, $request) {
            Visit::recordArrival($patient, $appointment->reason ?: 'Appointment', $request->user()->id, $appointment->id);
            $appointment->update(['status' => 'arrived']);
        });

        return response()->json(['message' => 'Arrival recorded. Patient sent to triage.']);
    }

    /**
     * PATCH /api/reception/appointments/{appointment}/cancel
     */
    public function cancel(Appointment $appointment)
    {
        if ($appointment->status !== 'scheduled') {
            return response()->json(['message' => 'Only a scheduled appointment can be cancelled.'], 422);
        }

        $appointment->update(['status' => 'cancelled']);

        return response()->json(['message' => 'Appointment cancelled.']);
    }
}
