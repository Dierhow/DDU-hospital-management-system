<?php

namespace App\Http\Controllers;

use App\Models\Appointment;
use App\Models\Consultation;
use App\Models\LabRequest;
use App\Models\User;
use App\Models\Visit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DoctorQueueController extends Controller
{
    private const PATIENT = 'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth';

    // Emergency first, then urgent, then routine
    private const PRIORITY_ORDER = "case priority when 'emergency' then 0 when 'urgent' then 1 else 2 end";

    /**
     * The patients this doctor may see:
     *  - everyone in the doctor's own department
     *  - every EMERGENCY, whatever the department (emergencies never wait)
     */
    private function visibleQueue(User $doctor)
    {
        return Visit::with([
                self::PATIENT,
                'latestTriage',
                'latestNote',
                'latestReferral.fromDepartment:id,name',
                'department:id,name',
            ])
            ->where('status', 'in_queue')
            ->where(function ($q) use ($doctor) {
                $q->where('priority', 'emergency');

                if ($doctor->department_id) {
                    $q->orWhere('department_id', $doctor->department_id);
                }

                $q->orWhere('doctor_id', $doctor->id);
            });
    }

    private function patientName(?Visit $visit): string
    {
        return $visit?->patient?->name ?? $visit?->emergency_name ?? 'Unknown patient';
    }

    /**
     * GET /api/doctor/summary   (dashboard)
     */
    public function summary(Request $request)
    {
        $doctor = $request->user();
        $today = now()->toDateString();

        return response()->json([
            'department' => $doctor->department?->only(['id', 'name']),

            'stats' => [
                'waiting'         => $this->visibleQueue($doctor)->count(),
                'emergencies'     => Visit::where('status', 'in_queue')->where('priority', 'emergency')->count(),
                'seen_today'      => Consultation::where('doctor_id', $doctor->id)
                                        ->where('status', 'completed')
                                        ->whereDate('completed_at', $today)
                                        ->count(),
                'lab_to_review'   => LabRequest::where('requested_by', $doctor->id)
                                        ->where('status', 'completed')
                                        ->whereNull('reviewed_at')
                                        ->count(),
            ],

            'queue' => $this->visibleQueue($doctor)
                ->orderByRaw(self::PRIORITY_ORDER)
                ->orderBy('arrived_at')
                ->limit(6)
                ->get(),

            // patients this doctor is seeing now, and those waiting for lab results
            'active' => Consultation::with([self::PATIENT, 'visit:id,emergency_name,priority,complaint'])
                ->where('doctor_id', $doctor->id)
                ->where('status', 'in_progress')
                ->latest('started_at')
                ->get(),

            'labs' => LabRequest::with(['labTest:id,name,category', self::PATIENT, 'visit:id,emergency_name'])
                ->where('requested_by', $doctor->id)
                ->where('status', 'completed')
                ->whereNull('reviewed_at')
                ->latest('completed_at')
                ->limit(6)
                ->get(),
        ]);
    }

    /**
     * GET /api/doctor/queue
     */
    public function queue(Request $request)
    {
        return response()->json(
            $this->visibleQueue($request->user())
                ->orderByRaw(self::PRIORITY_ORDER)
                ->orderBy('arrived_at')
                ->limit(200)
                ->get()
        );
    }

    /**
     * GET /api/doctor/appointments
     */
    public function appointments(Request $request)
    {
        $doctor = $request->user();

        $appointments = Appointment::with([
            self::PATIENT,
            'department:id,name',
            'visit.latestTriage',
        ])
            ->whereIn('status', ['scheduled', 'arrived'])
            ->where(function ($query) use ($doctor) {
                $query->where('doctor_id', $doctor->id);

                if ($doctor->department_id !== null) {
                    $query->orWhere(function ($departmentAppointments) use ($doctor) {
                        $departmentAppointments
                            ->whereNull('doctor_id')
                            ->where('department_id', $doctor->department_id);
                    });
                }

                $query->orWhereHas('visit', fn ($visit) => $visit->where('doctor_id', $doctor->id));
            })
            ->orderBy('scheduled_at')
            ->limit(200)
            ->get();

        return response()->json($appointments);
    }

    /**
     * POST /api/doctor/appointments/{appointment}/view
     */
    public function viewAppointment(Request $request, Appointment $appointment)
    {
        $doctor = $request->user();
        $canView = (int) $appointment->doctor_id === (int) $doctor->id
            || (int) $appointment->visit?->doctor_id === (int) $doctor->id
            || ($appointment->doctor_id === null
                && $doctor->department_id !== null
                && (int) $appointment->department_id === (int) $doctor->department_id);

        abort_unless($canView, 403, 'This appointment is not assigned to your department.');

        $visit = $appointment->visit;
        abort_if($visit === null, 422, 'The patient has not arrived for this appointment yet.');

        if ($visit->status === 'in_queue') {
            return $this->call($request, $visit);
        }

        abort_if($visit->status === 'awaiting_results', 422, 'This visit is waiting for laboratory results. View its requests in the Lab Results workspace.');
        abort_unless($visit->status === 'in_consultation', 422, 'This appointment does not have an active consultation.');

        $consultation = Consultation::where('visit_id', $visit->id)
            ->where('doctor_id', $doctor->id)
            ->where('status', 'in_progress')
            ->first();

        abort_unless($consultation !== null, 403, 'This patient is being seen by another doctor.');

        return response()->json([
            'consultation_id' => $consultation->id,
        ]);
    }

    /**
     * POST /api/doctor/queue/{visit}/call
     * The doctor takes a patient. Locked, so two doctors cannot take the same one.
     */
    public function call(Request $request, Visit $visit)
    {
        $doctor = $request->user();

        $consultation = DB::transaction(function () use ($visit, $doctor) {
            $fresh = Visit::whereKey($visit->id)->lockForUpdate()->first();

            if ($fresh->status !== 'in_queue') {
                abort(422, 'This patient was already taken by another doctor.');
            }

            // Only emergencies cross department lines
            if (
                $fresh->priority !== 'emergency'
                && $fresh->department_id !== $doctor->department_id
                && (int) $fresh->doctor_id !== (int) $doctor->id
            ) {
                abort(403, 'This patient belongs to another department.');
            }

            $fresh->update([
                'status'    => 'in_consultation',
                'doctor_id' => $doctor->id,
            ]);

            return Consultation::create([
                'visit_id'      => $fresh->id,
                'patient_id'    => $fresh->patient_id,
                'doctor_id'     => $doctor->id,
                'department_id' => $doctor->department_id,
                'status'        => 'in_progress',
                'started_at'    => now(),
            ]);
        });

        return response()->json([
            'message'         => 'Patient called. The consultation is open.',
            'consultation_id' => $consultation->id,
        ], 201);
    }

    /**
     * GET /api/doctor/notifications
     * Department queue, appointments, lab results and rejected prescriptions.
     */
    public function notifications(Request $request)
    {
        $doctor = $request->user();
        $items = collect();

        if ($doctor->department_id !== null) {
            // Only include patients routed to this doctor's department.
            Visit::with(self::PATIENT)
                ->where('status', 'in_queue')
                ->where('department_id', $doctor->department_id)
                ->orderByRaw(self::PRIORITY_ORDER)
                ->orderBy('arrived_at')
                ->limit(30)
                ->get()
                ->each(function ($visit) use ($items) {
                    $isEmergency = $visit->priority === 'emergency';
                    $items->push([
                        'type'  => $isEmergency ? 'emergency' : 'queue_patient',
                        'id'    => 'visit-' . $visit->id,
                        'title' => ($isEmergency ? 'Emergency: ' : 'Patient waiting: ') . $this->patientName($visit),
                        'text'  => $visit->complaint ?: 'Waiting in the patient queue.',
                        'time'  => $visit->arrived_at,
                    ]);
                });

            Appointment::with(self::PATIENT)
                ->whereIn('status', ['scheduled', 'arrived'])
                ->where(function ($query) use ($doctor) {
                    $query->where('department_id', $doctor->department_id)
                        ->orWhereNull('department_id');
                })
                ->where(function ($query) use ($doctor) {
                    $query->where('doctor_id', $doctor->id)
                        ->orWhere(function ($departmentAppointments) use ($doctor) {
                            $departmentAppointments
                                ->whereNull('doctor_id')
                                ->where('department_id', $doctor->department_id);
                        });
                })
                ->orderByRaw("case status when 'arrived' then 0 else 1 end")
                ->orderBy('scheduled_at')
                ->limit(30)
                ->get()
                ->each(function ($appointment) use ($items) {
                    $arrived = $appointment->status === 'arrived';
                    $items->push([
                        'type'           => $arrived ? 'appointment_arrived' : 'appointment_scheduled',
                        'id'             => 'appointment-' . $appointment->id . '-' . $appointment->status,
                        'appointment_id' => $appointment->id,
                        'title'          => ($arrived ? 'Appointment arrived: ' : 'Upcoming appointment: ')
                            . ($appointment->patient?->name ?? 'Unknown patient'),
                        'text'           => $appointment->reason ?: ($arrived
                            ? 'The patient has arrived.'
                            : 'An appointment is scheduled.'),
                        'time'           => $appointment->scheduled_at,
                    ]);
                });
        }

        // Results of this doctor's own department lab requests that were not read yet.
        LabRequest::with(['labTest:id,name', self::PATIENT, 'visit:id,emergency_name'])
            ->where('requested_by', $doctor->id)
            ->whereHas('consultation', fn ($query) => $query->where('department_id', $doctor->department_id))
            ->where('status', 'completed')
            ->whereNull('reviewed_at')
            ->latest('completed_at')
            ->limit(30)
            ->get()
            ->sortByDesc('is_critical')
            ->each(function ($lab) use ($items) {
                $who = $lab->patient?->name ?? $lab->visit?->emergency_name ?? 'Unknown patient';

                $items->push([
                    'type'  => $lab->is_critical ? 'lab_critical' : 'lab_ready',
                    'id'    => 'lab-' . $lab->id,
                    'title' => ($lab->is_critical ? 'Critical result: ' : 'Result ready: ') . $who,
                    'text'  => $lab->labTest?->name,
                    'time'  => $lab->completed_at,
                ]);
            });

        // 4) Prescriptions the pharmacy sent back, with the reason
        Consultation::with(self::PATIENT)
            ->where('doctor_id', $doctor->id)
            ->where('department_id', $doctor->department_id)
            ->whereHas('prescriptions', fn ($q) => $q->where('status', 'rejected'))
            ->latest('updated_at')
            ->limit(20)
            ->get()
            ->each(function ($consultation) use ($items) {
                $items->push([
                    'type'            => 'rx_rejected',
                    'id'              => 'rx-' . $consultation->id,
                    'title'           => 'Prescription rejected: ' . ($consultation->patient?->name ?? 'Unknown patient'),
                    'text'            => $consultation->prescriptions()->where('status', 'rejected')->value('rejection_reason'),
                    'time'            => $consultation->updated_at,
                    'consultation_id' => $consultation->id,
                ]);
            });

        return response()->json([
            'count' => $items->count(),
            'items' => $items->values(),
        ]);
    }
}
