<?php

namespace App\Http\Controllers;

use App\Models\Consultation;
use App\Models\LabRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class LabController extends Controller
{
    // Emergency patients' tests first, then urgent, then routine
    private const PRIORITY_ORDER =
        "(select case v.priority when 'emergency' then 0 when 'urgent' then 1 else 2 end from visits v where v.id = lab_requests.visit_id)";

    // Tests that are still being worked on
    private const OPEN = ['requested', 'rejected', 'collected', 'resulted'];

    /**
     * Tests that may be collected now: those whose bill is paid,
     * and EVERY emergency test (an emergency never waits for payment).
     */
    private function collectable($query)
    {
        return $query->whereIn('status', ['requested', 'rejected'])
            ->where(function ($q) {
                $q->where('payment_status', 'paid')
                  ->orWhereHas('visit', fn ($v) => $v->where('priority', 'emergency'));
            });
    }

    private function base()
    {
        return LabRequest::with([
            'labTest:id,name,category',
            'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth',
            'visit:id,emergency_name,priority',
            'requester:id,name,phone',
        ]);
    }

    private function notificationGroups(string $paymentStatus, array $statuses)
    {
        return LabRequest::with([
            'patient:id,card_number,first_name,middle_name,last_name',
            'visit:id,emergency_name,priority',
            'requester:id,name',
            'consultation:id,doctor_id',
            'consultation.doctor:id,name',
        ])
            ->where('payment_status', $paymentStatus)
            ->whereIn('status', $statuses)
            ->latest('updated_at')
            ->limit(200)
            ->get()
            ->groupBy('consultation_id');
    }

    /**
     * GET /api/lab/notifications
     * Alerts reflect actionable lab request and bill states in the database.
     */
    public function notifications()
    {
        $items = [];

        foreach ($this->notificationGroups('unbilled', ['requested']) as $consultationId => $requests) {
            $first = $requests->first();
            $latest = $requests->sortByDesc('created_at')->first();
            $patient = $first->patient?->name ?? $first->visit?->emergency_name ?? 'Unknown patient';
            $doctor = $first->requester?->name ?? $first->consultation?->doctor?->name ?? 'doctor';
            $count = $requests->count();

            $items[] = [
                'id' => "doctor-order-{$consultationId}",
                'type' => 'doctor_order',
                'title' => "New tests ordered by Dr. {$doctor}",
                'text' => "{$patient} · {$count} test" . ($count === 1 ? '' : 's') . ' need billing.',
                'time' => $latest->created_at,
                'consultation_id' => $consultationId,
            ];
        }

        foreach ($this->notificationGroups('paid', ['requested', 'rejected']) as $consultationId => $requests) {
            $first = $requests->first();
            $latest = $requests->sortByDesc('updated_at')->first();
            $patient = $first->patient?->name ?? $first->visit?->emergency_name ?? 'Unknown patient';
            $count = $requests->count();

            $items[] = [
                'id' => "accountant-verified-{$consultationId}",
                'type' => 'accountant_verified',
                'title' => "Payment verified for {$patient}",
                'text' => "{$count} test" . ($count === 1 ? '' : 's') . ' ready for specimen collection.',
                'time' => $latest->updated_at,
                'consultation_id' => $consultationId,
            ];
        }

        foreach ($this->notificationGroups('bill_rejected', ['requested', 'rejected']) as $consultationId => $requests) {
            $first = $requests->first();
            $latest = $requests->sortByDesc('updated_at')->first();
            $patient = $first->patient?->name ?? $first->visit?->emergency_name ?? 'Unknown patient';
            $reason = $requests->firstWhere('bill_rejection_reason', '!=', null)?->bill_rejection_reason;

            $items[] = [
                'id' => "accountant-rejected-{$consultationId}",
                'type' => 'accountant_rejected',
                'title' => "Bill rejected for {$patient}",
                'text' => $reason ?: 'Review the bill and resend it to the accountant.',
                'time' => $latest->updated_at,
                'consultation_id' => $consultationId,
            ];
        }

        $items = collect($items)->sortByDesc('time')->take(100)->values();

        return response()->json([
            'count' => $items->count(),
            'items' => $items,
        ]);
    }

    /**
     * GET /api/lab/summary   (dashboard)
     */
    public function summary(Request $request)
    {
        $today = now()->toDateString();

        return response()->json([
            'stats' => [
                'to_collect'     => $this->collectable(LabRequest::query())->count(),
                'to_bill'        => LabRequest::whereIn('payment_status', ['unbilled', 'bill_rejected'])->distinct()->count('consultation_id'),
                'awaiting_payment' => LabRequest::where('payment_status', 'billed')->distinct()->count('consultation_id'),
                'bill_rejected'  => LabRequest::where('payment_status', 'bill_rejected')->distinct()->count('consultation_id'),
                'processing'     => LabRequest::where('status', 'collected')->count(),
                'to_verify'      => LabRequest::where('status', 'resulted')->count(),
                'released_today' => LabRequest::where('status', 'completed')->whereDate('completed_at', $today)->count(),
                'my_results'     => LabRequest::where('processed_by', $request->user()->id)->whereDate('resulted_at', $today)->count(),
                'critical_open'  => LabRequest::where('status', 'completed')->where('is_critical', true)->whereNull('critical_communicated_at')->count(),
                'emergency_open' => LabRequest::whereIn('status', self::OPEN)
                                        ->whereHas('visit', fn ($q) => $q->where('priority', 'emergency'))
                                        ->count(),
            ],

            // what to work on next
            'next' => $this->base()
                ->where(function ($q) {
                    $q->where('status', 'collected')
                      ->orWhere(fn ($w) => $this->collectable($w));
                })
                ->orderByRaw(self::PRIORITY_ORDER)
                ->oldest('created_at')
                ->limit(6)
                ->get(),

            'verify' => $this->base()
                ->where('status', 'resulted')
                ->oldest('resulted_at')
                ->limit(6)
                ->get(),
        ]);
    }

    /**
     * GET /api/lab/requests?stage=collect|processing|verify|released&search=
     */
    public function requests(Request $request)
    {
        $query = $this->base();
        $stage = $request->input('stage', 'collect');

        switch ($stage) {
            case 'processing':
                $query->where('status', 'collected');
                break;
            case 'verify':
                $query->where('status', 'resulted');
                break;
            case 'released':
                $query->where('status', 'completed');
                break;
            default:
                $this->collectable($query);
        }

        if ($request->filled('search')) {
            $term = '%' . trim($request->input('search')) . '%';

            $query->where(function ($q) use ($term) {
                $q->whereHas('patient', function ($p) use ($term) {
                        $p->whereRaw("concat(first_name, ' ', last_name) ilike ?", [$term])
                          ->orWhere('card_number', 'ilike', $term);
                    })
                  ->orWhereHas('labTest', fn ($t) => $t->where('name', 'ilike', $term))
                  ->orWhereHas('visit', fn ($v) => $v->where('emergency_name', 'ilike', $term));
            });
        }

        if ($stage === 'released') {
            $query->latest('completed_at');
        } else {
            $query->orderByRaw(self::PRIORITY_ORDER)->oldest('created_at');
        }

        return response()->json($query->limit(200)->get());
    }

    /**
     * GET /api/lab/critical   (released critical results, not yet communicated first)
     */
    public function critical()
    {
        return response()->json(
            $this->base()
                ->where('status', 'completed')
                ->where('is_critical', true)
                ->orderByRaw('critical_communicated_at is not null')
                ->latest('completed_at')
                ->limit(100)
                ->get()
        );
    }

    /**
     * POST /api/lab/requests/{labRequest}/collect
     */
    public function collect(Request $request, LabRequest $labRequest)
    {
        $data = $request->validate([
            'specimens' => ['required_without:specimen', 'array', 'min:1', 'max:7'],
            'specimens.*' => ['required', 'string', 'distinct', Rule::in([
                'Blood', 'Serum', 'Urine', 'Stool', 'Sputum', 'Swab', 'Other',
            ])],
            'specimen' => ['required_without:specimens', 'string', Rule::in([
                'Blood', 'Serum', 'Urine', 'Stool', 'Sputum', 'Swab', 'Other',
            ])],
        ]);
        $specimens = $data['specimens'] ?? [$data['specimen']];

        if (! in_array($labRequest->status, ['requested', 'rejected'], true)) {
            return response()->json(['message' => 'This test is not waiting for a specimen.'], 422);
        }

        // payment first, except for emergencies
        if ($labRequest->payment_status !== 'paid' && $labRequest->visit?->priority !== 'emergency') {
            return response()->json([
                'message' => 'The payment is not verified yet. Send the bill to the accountant and wait for the verification.',
            ], 422);
        }

        $labRequest->update([
            'status'           => 'collected',
            'specimen'         => implode(', ', $specimens),
            'collected_at'     => now(),
            'collected_by'     => $request->user()->id,
            'rejection_reason' => null,
        ]);

        return response()->json(['message' => 'Specimen collected. The test is in processing.']);
    }

    /**
     * POST /api/lab/requests/{labRequest}/reject
     * A bad specimen (clotted, too little, wrong tube...) goes back to be collected again.
     */
    public function reject(Request $request, LabRequest $labRequest)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        if (! in_array($labRequest->status, ['requested', 'collected'], true)) {
            return response()->json(['message' => 'This specimen cannot be rejected now.'], 422);
        }

        $labRequest->update([
            'status'           => 'rejected',
            'rejection_reason' => $data['reason'],
        ]);

        return response()->json(['message' => 'Specimen rejected. Collect a new specimen from the patient.']);
    }

    /**
     * POST /api/lab/requests/{labRequest}/result
     * Types in the result. With release = true it is also verified and released at once.
     */
    public function enterResult(Request $request, LabRequest $labRequest)
    {
        $data = $request->validate([
            'result'          => ['required', 'string', 'max:500'],
            'unit'            => ['nullable', 'string', 'max:30'],
            'reference_range' => ['nullable', 'string', 'max:80'],
            'flag'            => ['required', Rule::in(['normal', 'abnormal', 'critical'])],
            'lab_notes'       => ['nullable', 'string', 'max:1000'],
            'release'         => ['nullable', 'boolean'],
        ]);

        if (! in_array($labRequest->status, ['collected', 'resulted'], true)) {
            return response()->json(['message' => 'Collect the specimen before entering a result.'], 422);
        }

        $release = $request->boolean('release');
        $critical = $data['flag'] === 'critical';

        $attributes = [
            'result'          => $data['result'],
            'unit'            => $data['unit'] ?? null,
            'reference_range' => $data['reference_range'] ?? null,
            'is_abnormal'     => $data['flag'] !== 'normal',
            'is_critical'     => $critical,
            'lab_notes'       => $data['lab_notes'] ?? null,
            'processed_by'    => $request->user()->id,
            'resulted_at'     => now(),
            'status'          => $release ? 'completed' : 'resulted',
            'verified_by'     => $release ? $request->user()->id : null,
            'completed_at'    => $release ? now() : null,
        ];

        $reopened = false;
        if ($release) {
            $reopened = $this->releaseToDoctor($labRequest, $attributes);
        } else {
            $labRequest->update($attributes);
        }

        return response()->json([
            'message' => $this->releaseMessage($release, $critical)
                . ($reopened ? ' The consultation has been reopened for the doctor.' : ''),
            'consultation_reopened' => $reopened,
        ]);
    }

    /**
     * POST /api/lab/requests/{labRequest}/verify
     * Checks the result and releases it to the doctor.
     */
    public function verify(Request $request, LabRequest $labRequest)
    {
        if ($labRequest->status !== 'resulted') {
            return response()->json(['message' => 'There is no entered result to verify.'], 422);
        }

        $reopened = $this->releaseToDoctor($labRequest, [
            'status'       => 'completed',
            'verified_by'  => $request->user()->id,
            'completed_at' => now(),
        ]);

        return response()->json([
            'message' => $this->releaseMessage(true, $labRequest->is_critical)
                . ($reopened ? ' The consultation has been reopened for the doctor.' : ''),
            'consultation_reopened' => $reopened,
        ]);
    }

    private function releaseToDoctor(LabRequest $labRequest, array $attributes): bool
    {
        return DB::transaction(function () use ($labRequest, $attributes) {
            $consultation = Consultation::whereKey($labRequest->consultation_id)
                ->lockForUpdate()
                ->firstOrFail();

            LabRequest::whereKey($labRequest->id)->firstOrFail()->update($attributes);

            if (
                $consultation->status !== 'awaiting_results'
                || $consultation->labRequests()->where('status', '!=', 'completed')->exists()
            ) {
                return false;
            }

            $consultation->update(['status' => 'in_progress']);
            $consultation->visit()->update(['status' => 'in_consultation']);

            return true;
        });
    }

    /**
     * POST /api/lab/requests/{labRequest}/communicate
     * The laboratory told the doctor about a critical result.
     */
    public function communicate(Request $request, LabRequest $labRequest)
    {
        $data = $request->validate([
            'to' => ['required', 'string', 'max:120'],
        ]);

        if ($labRequest->status !== 'completed' || ! $labRequest->is_critical) {
            return response()->json(['message' => 'Only a released critical result needs this.'], 422);
        }

        $labRequest->update([
            'critical_communicated_at' => now(),
            'critical_communicated_to' => $data['to'],
        ]);

        return response()->json(['message' => 'Saved. The doctor was informed.']);
    }

    private function releaseMessage(bool $released, bool $critical): string
    {
        if (! $released) {
            return 'Result saved. It must be verified before the doctor can see it.';
        }

        return $critical
            ? 'Result released. CRITICAL: tell the doctor now, then record it under Critical results.'
            : 'Result verified and released to the doctor.';
    }
}
