<?php

namespace App\Http\Controllers;

use App\Models\Patient;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;

class DoctorMedicalRecordController extends Controller
{
    /**
     * GET /api/doctor/medical-records?search=
     */
    public function index(Request $request)
    {
        $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $query = $this->visiblePatients($request->user());

        if ($request->filled('search')) {
            $term = '%'.trim($request->input('search')).'%';
            $query->where(function (Builder $patients) use ($term) {
                $patients->where('first_name', 'ilike', $term)
                    ->orWhere('middle_name', 'ilike', $term)
                    ->orWhere('last_name', 'ilike', $term)
                    ->orWhere('card_number', 'ilike', $term)
                    ->orWhereRaw("concat(first_name, ' ', last_name) ilike ?", [$term]);
            });
        }

        return response()->json($query->orderBy('last_name')->orderBy('first_name')->limit(200)->get());
    }

    /**
     * GET /api/doctor/medical-records/{patient}
     */
    public function show(Request $request, Patient $patient)
    {
        $doctor = $request->user();
        $record = $this->visiblePatients($doctor)
            ->whereKey($patient->id)
            ->with([
                'visits' => function ($visits) use ($doctor) {
                    $visits
                        ->where(function (Builder $scope) use ($doctor) {
                            $scope->where('doctor_id', $doctor->id);
                            $scope->orWhereHas('consultations', fn (Builder $consultations) => $consultations->where('doctor_id', $doctor->id));
                            if ($doctor->department_id !== null) {
                                $scope->orWhere('department_id', $doctor->department_id);
                            }
                        })
                        ->with([
                            'latestTriage',
                            'consultations' => function ($consultations) use ($doctor) {
                                $consultations
                                    ->where(function (Builder $scope) use ($doctor) {
                                        $scope->where('doctor_id', $doctor->id);
                                        if ($doctor->department_id !== null) {
                                            $scope->orWhere('department_id', $doctor->department_id);
                                        }
                                    })
                                    ->with([
                                        'prescriptions',
                                        'labRequests.labTest:id,name,category',
                                    ])
                                    ->orderByDesc('started_at');
                            },
                        ])
                        ->orderByDesc('arrived_at');
                },
            ])
            ->firstOrFail();

        return response()->json($record);
    }

    private function visiblePatients(User $doctor): Builder
    {
        return Patient::query()->whereHas('visits', function (Builder $visits) use ($doctor) {
            $visits->where(function (Builder $scope) use ($doctor) {
                $scope->where('doctor_id', $doctor->id)
                    ->orWhereHas('consultations', fn (Builder $consultations) => $consultations->where('doctor_id', $doctor->id));

                if ($doctor->department_id !== null) {
                    $scope->orWhere('department_id', $doctor->department_id);
                }
            });
        });
    }
}
