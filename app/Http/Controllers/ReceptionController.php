<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Department;
use App\Models\Patient;
use App\Models\User;
use App\Models\Visit;
use Illuminate\Http\Request;

class ReceptionController extends Controller
{
    private const PATIENT_COLUMNS = 'patient:id,card_number,first_name,middle_name,last_name,gender,age,date_of_birth';

    /**
     * GET /api/reception/departments
     */
    public function departments()
    {
        return response()->json(
            Department::query()->where('is_active', true)->orderBy('name')->get(['id', 'name'])
        );
    }

    /**
     * GET /api/reception/summary   (dashboard numbers)
     */
    public function summary()
    {
        $today = now()->toDateString();

        return response()->json([
            'stats' => [
                'registered_today' => Patient::whereDate('created_at', $today)->count(),
                'arrivals_today' => Visit::whereDate('arrived_at', $today)->count(),
                'waiting_triage' => Visit::where('status', 'waiting_triage')->count(),
                'appointments_today' => Appointment::where('status', 'scheduled')->whereDate('scheduled_at', $today)->count(),
                'emergencies_today' => Visit::where('is_emergency', true)->whereDate('arrived_at', $today)->count(),
            ],
            'waiting' => Visit::with(self::PATIENT_COLUMNS)
                ->where('status', 'waiting_triage')
                ->orderBy('arrived_at')
                ->limit(8)
                ->get(),
            'appointments' => Appointment::with([self::PATIENT_COLUMNS, 'doctor:id,name'])
                ->where('status', 'scheduled')
                ->whereDate('scheduled_at', $today)
                ->orderBy('scheduled_at')
                ->limit(8)
                ->get(),
        ]);
    }

    /**
     * GET /api/reception/doctors   (for the appointment form)
     */
    public function doctors()
    {
        return response()->json(
            User::where('role', 'doctor')
                ->where('is_active', true)
                ->orderBy('name')
                ->get(['id', 'name', 'specialization', 'department_id'])
        );
    }

    /**
     * GET /api/reception/visits   (everyone who arrived today)
     */
    public function visits()
    {
        return response()->json(
            Visit::with(self::PATIENT_COLUMNS)
                ->whereDate('arrived_at', now()->toDateString())
                ->orderByDesc('arrived_at')
                ->limit(200)
                ->get()
        );
    }

    /**
     * POST /api/reception/emergencies
     * Safety rule: an emergency never waits for registration or triage.
     * It goes straight to the front of the OPD queue.
     */
    public function emergency(Request $request)
    {
        $data = $request->validate([
            'name' => ['nullable', 'string', 'max:120'],
            'complaint' => ['nullable', 'string', 'max:255'],
        ]);

        $visit = Visit::create([
            'patient_id' => null,
            'emergency_name' => $data['name'] ?? null,
            'complaint' => $data['complaint'] ?? 'Emergency',
            'status' => 'in_queue',
            'priority' => 'emergency',
            'is_emergency' => true,
            'arrived_by' => $request->user()->id,
            'arrived_at' => now(),
        ]);

        return response()->json([
            'message' => 'Emergency patient sent to the front of the queue. Alert the doctor now.',
            'visit' => $visit,
        ], 201);
    }
}
