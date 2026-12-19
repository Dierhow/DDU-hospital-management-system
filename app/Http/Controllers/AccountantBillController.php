<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

// The accountant's side of the bills sent by the pharmacy and the laboratory.
class AccountantBillController extends Controller
{
    private const PATIENT = 'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth';

    private function base()
    {
        return Bill::with([
            self::PATIENT,
            'visit:id,emergency_name',
            'sender:id,name',
            'recorder:id,name',
            'items',
        ]);
    }

    /**
     * GET /api/accountant/bills?status=sent|verified|rejected&type=pharmacy|lab&search=&range=today|7d|30d|all
     */
    public function index(Request $request)
    {
        $status = $request->input('status', 'sent');
        $query = $this->base()->where('status', $status);

        if (in_array($request->input('type'), ['pharmacy', 'lab'], true)) {
            $query->where('type', $request->input('type'));
        }

        if ($request->filled('search')) {
            $term = trim($request->input('search'));
            $like = '%' . $term . '%';

            $query->where(function ($q) use ($like, $term) {
                $q->whereHas('patient', function ($p) use ($like) {
                        $p->whereRaw("concat(first_name, ' ', last_name) ilike ?", [$like])
                          ->orWhere('card_number', 'ilike', $like);
                    })
                  ->orWhereHas('visit', fn ($v) => $v->where('emergency_name', 'ilike', $like))
                  ->orWhere('receipt_number', 'ilike', $like);

                if (ctype_digit($term)) {
                    $q->orWhere('id', (int) $term);
                }
            });
        }

        // a period only makes sense for paid bills
        $from = match ($request->input('range')) {
            'today' => now()->startOfDay(),
            '7d'    => now()->subDays(7)->startOfDay(),
            '30d'   => now()->subDays(30)->startOfDay(),
            default => null,
        };

        if ($from && $status === 'verified') {
            $query->where('paid_at', '>=', $from);
        }

        $order = $status === 'sent' ? $query->oldest('sent_at') : $query->latest('updated_at');

        return response()->json($order->limit(200)->get());
    }

    /**
     * GET /api/accountant/bills/{bill}
     */
    public function show(Bill $bill)
    {
        return response()->json($bill->load([
            self::PATIENT,
            'visit:id,emergency_name',
            'sender:id,name',
            'recorder:id,name',
            'items',
        ]));
    }

    /**
     * POST /api/accountant/bills/{bill}/verify   (the patient paid)
     */
    public function verify(Request $request, Bill $bill)
    {
        $data = $request->validate([
            'payment_method'    => ['required', Rule::in(['cash', 'bank', 'mobile'])],
            'payment_reference' => ['nullable', 'string', 'max:80'],
        ]);

        if ($bill->status !== 'sent') {
            return response()->json(['message' => 'This bill is not waiting for verification.'], 422);
        }

        $bill->markVerified($request->user(), $data['payment_method'], $data['payment_reference'] ?? null);

        $next = $bill->type === 'lab'
            ? 'The laboratory can collect the specimens now.'
            : 'The pharmacist can dispense now.';

        return response()->json([
            'message' => "Payment verified. Receipt {$bill->fresh()->receipt_number}. {$next}",
        ]);
    }

    /**
     * POST /api/accountant/bills/{bill}/reject
     */
    public function reject(Request $request, Bill $bill)
    {
        $data = $request->validate(['reason' => ['required', 'string', 'max:255']]);

        if ($bill->status !== 'sent') {
            return response()->json(['message' => 'This bill is not waiting for verification.'], 422);
        }

        $bill->markRejected($request->user(), $data['reason']);

        return response()->json(['message' => 'Bill rejected. It goes back to the sender to be corrected.']);
    }
}
