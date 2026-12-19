<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use App\Models\Consultation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

// The laboratory prices a patient's tests, sends the bill to the accountant,
// and waits for the payment to be verified before collecting specimens.
class LabBillingController extends Controller
{
    // Tab of the screen -> the payment statuses it contains
    private const STAGES = [
        'tobill'  => ['unbilled', 'bill_rejected'],
        'waiting' => ['billed'],
        'paid'    => ['paid'],
    ];

    private function groups(array $paymentStatuses)
    {
        return Consultation::with([
                'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth',
                'doctor:id,name',
                'visit:id,emergency_name,priority',
                'labRequests' => fn ($q) => $q->with('labTest:id,name,category,price'),
            ])
            ->whereHas('labRequests', fn ($q) => $q->whereIn('payment_status', $paymentStatuses));
    }

    /**
     * GET /api/lab/billing?stage=tobill|waiting|paid&search=
     */
    public function index(Request $request)
    {
        $statuses = self::STAGES[$request->input('stage', 'tobill')] ?? self::STAGES['tobill'];
        $query = $this->groups($statuses);

        if ($request->filled('search')) {
            $term = '%' . trim($request->input('search')) . '%';

            $query->where(function ($q) use ($term) {
                $q->whereHas('patient', function ($p) use ($term) {
                        $p->whereRaw("concat(first_name, ' ', last_name) ilike ?", [$term])
                          ->orWhere('card_number', 'ilike', $term);
                    })
                  ->orWhereHas('visit', fn ($v) => $v->where('emergency_name', 'ilike', $term));
            });
        }

        return response()->json($query->oldest('updated_at')->limit(100)->get());
    }

    /**
     * GET /api/lab/billing/{consultation}
     */
    public function show(Consultation $consultation)
    {
        $consultation->load([
            'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth',
            'doctor:id,name',
            'visit:id,emergency_name,priority',
            'labRequests' => fn ($q) => $q->with('labTest:id,name,category,price'),
        ]);

        // the latest laboratory bill of this patient
        $bill = Bill::where('type', 'lab')
            ->whereIn('id', $consultation->labRequests->pluck('bill_id')->filter()->unique())
            ->latest('id')
            ->first();

        return response()->json(array_merge($consultation->toArray(), ['bill' => $bill]));
    }

    /**
     * POST /api/lab/billing/{consultation}/bill
     * One bill for all the tests that were not billed yet. The prices come from the price list.
     */
    public function sendBill(Request $request, Consultation $consultation)
    {
        $open = $consultation->labRequests()
            ->whereIn('payment_status', ['unbilled', 'bill_rejected'])
            ->with('labTest:id,name,price')
            ->get();

        if ($open->isEmpty()) {
            return response()->json(['message' => 'There is nothing to bill for this patient.'], 422);
        }

        $unpriced = $open->filter(fn ($r) => ! $r->labTest || $r->labTest->price <= 0);

        if ($unpriced->isNotEmpty()) {
            throw ValidationException::withMessages([
                'lines' => ['Set the price in "Test prices" first: ' . $unpriced->pluck('labTest.name')->implode(', ') . '.'],
            ]);
        }

        DB::transaction(function () use ($consultation, $open, $request) {
            $bill = Bill::create([
                'patient_id'      => $consultation->patient_id,
                'visit_id'        => $consultation->visit_id,
                'consultation_id' => $consultation->id,
                'type'            => 'lab',
                'amount'          => round($open->sum(fn ($r) => $r->labTest->price), 2),
                'status'          => 'sent',
                'sent_by'         => $request->user()->id,
                'sent_at'         => now(),
            ]);

            foreach ($open as $labRequest) {
                $price = $labRequest->labTest->price;

                $bill->items()->create([
                    'lab_request_id' => $labRequest->id,
                    'description'    => $labRequest->labTest->name,
                    'quantity'       => 1,
                    'unit_price'     => $price,
                    'line_total'     => $price,
                ]);

                $labRequest->update([
                    'payment_status'        => 'billed',
                    'bill_id'               => $bill->id,
                    'unit_price'            => $price,
                    'bill_rejection_reason' => null,
                ]);
            }
        });

        return response()->json([
            'message' => 'Bill sent to the accountant. Specimens can be collected after the payment is verified.',
        ], 201);
    }

}
