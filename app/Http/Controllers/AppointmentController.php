<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Visit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AppointmentController extends Controller
{
    private const PATIENT_COLUMNS = 'patient:id,card_number,first_name,middle_name,last_name,gender,age,date_of_birth';

    /**
     * GET /api/reception/appointments?range=today|upcoming|all
     */
    public function index(Request $request)
    {
        $query = Appointment::with([self::PATIENT_COLUMNS, 'doctor:id,name,specialization', 'department:id,name']);

        match ($request->input('range', 'today')) {
            'today' => $query->whereDate('scheduled_at', now()->toDateString()),
            'upcoming' => $query->where('scheduled_at', '>=', now()->startOfDay())->where('status', 'scheduled'),
            default => null,
        };

        return response()->json($query->orderBy('scheduled_at')->limit(200)->get());
    }

    /**
     * POST /api/reception/appointments
     */
    public function store(Request $request)
    {
        $doctorRule = Rule::exists('users', 'id')
            ->where('role', 'doctor')
            ->where('is_active', true)
            ->whereNull('deleted_at');

        if ($request->filled('department_id')) {
            $doctorRule->where('department_id', $request->input('department_id'));
        }

        $data = $request->validate([
            'patient_id' => ['required', 'exists:patients,id'],
            'doctor_id' => ['nullable', $doctorRule],
            'department_id' => ['nullable', 'integer', Rule::exists('departments', 'id')->where('is_active', true)],
            'scheduled_at' => ['required', 'date', 'after_or_equal:today'],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        $appointment = Appointment::create($data + [
            'status' => 'scheduled',
            'booked_by' => $request->user()->id,
        ]);

        return response()->json([
            'message' => 'Appointment booked successfully.',
            'appointment' => $appointment->load([self::PATIENT_COLUMNS, 'doctor:id,name,specialization', 'department:id,name']),
        ], 201);
    }

    /**
     * PATCH /api/reception/appointments/{appointment}/arrive
     * The patient came for the appointment: route assigned appointments directly to the doctor.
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

        $visit = DB::transaction(function () use ($appointment, $patient, $request) {
            $visit = Visit::recordArrival(
                $patient,
                $appointment->reason ?: 'Appointment',
                $request->user()->id,
                $appointment->id
            );
            $appointment->update(['status' => 'arrived']);

            return $visit;
        });

        return response()->json([
            'message' => $appointment->doctor_id
                ? "Arrival recorded. Patient sent directly to the assigned doctor's queue."
                : 'Arrival recorded. Patient sent to triage.',
            'visit' => $visit,
        ]);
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
