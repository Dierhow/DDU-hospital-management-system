<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use App\Models\Consultation;
use App\Models\Medicine;
use App\Models\Prescription;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PharmacyPrescriptionController extends Controller
{
    // Tab of the screen -> the line statuses it contains
    private const STAGES = [
        'new'       => ['pending', 'bill_rejected'],
        'waiting'   => ['billed'],
        'ready'     => ['paid'],
        'dispensed' => ['dispensed'],
        'rejected'  => ['rejected'],
    ];

    private function groups(array $statuses)
    {
        return Consultation::with([
                'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth',
                'doctor:id,name',
                'department:id,name',
                'visit:id,emergency_name,priority',
                'prescriptions' => fn ($q) => $q->where('status', '!=', 'superseded')
                    ->with('medicine:id,name,unit_price,stock,low_stock_level,expiry_date'),
                'latestBill',
            ])
            ->whereIn('status', ['completed', 'awaiting_results', 'in_progress'])
            ->whereHas('prescriptions', fn ($q) => $q->whereIn('status', $statuses));
    }

    /**
     * GET /api/pharmacy/prescriptions?stage=new|waiting|ready|dispensed|rejected&search=
     */
    public function index(Request $request)
    {
        $statuses = self::STAGES[$request->input('stage', 'new')] ?? self::STAGES['new'];
        $query = $this->groups($statuses);

        if ($request->filled('search')) {
            $term = '%' . trim($request->input('search')) . '%';

            $query->where(function ($q) use ($term) {
                $q->whereHas('patient', function ($p) use ($term) {
                        $p->whereRaw("concat(first_name, ' ', last_name) ilike ?", [$term])
                          ->orWhere('card_number', 'ilike', $term);
                    })
                  ->orWhereHas('doctor', fn ($d) => $d->where('name', 'ilike', $term));
            });
        }

        return response()->json($query->oldest('updated_at')->limit(100)->get());
    }

    /**
     * GET /api/pharmacy/prescriptions/{consultation}
     * One prescription, with a suggested stock item for each medicine.
     */
    public function show(Consultation $consultation)
    {
        $consultation->load([
            'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth',
            'doctor:id,name',
            'department:id,name',
            'visit:id,emergency_name,priority',
            'prescriptions' => fn ($q) => $q->where('status', '!=', 'superseded')->with('medicine'),
            'latestBill',
        ]);

        foreach ($consultation->prescriptions as $line) {
            if ($line->medicine_id) {
                continue;
            }

            // match on the first word of what the doctor wrote ("Amoxicillin 500 mg" -> "Amoxicillin")
            $word = trim(strtok($line->drug, ' '));

            $line->suggestion_id = $word === '' ? null : Medicine::where('name', 'ilike', "%{$word}%")
                ->where('stock', '>', 0)
                ->usable()
                ->orderBy('expiry_date')
                ->value('id');
        }

        return response()->json($consultation);
    }

    /**
     * POST /api/pharmacy/prescriptions/{consultation}/bill
     * The pharmacist chooses the medicine, sets the price and sends the bill to the accountant.
     * Medicines left without a stock item are marked "unavailable" and are not billed.
     */
    public function sendBill(Request $request, Consultation $consultation)
    {
        $open = $consultation->prescriptions()->whereIn('status', ['pending', 'bill_rejected'])->get()->keyBy('id');

        if ($open->isEmpty()) {
            return response()->json(['message' => 'There is nothing to bill on this prescription.'], 422);
        }

        $data = $request->validate([
            'lines'                => ['required', 'array', 'min:1'],
            'lines.*.id'           => ['required', 'integer'],
            'lines.*.medicine_id'  => ['nullable', 'integer'],
            'lines.*.quantity'     => ['required', 'integer', 'min:1', 'max:10000'],
            'lines.*.unit_price'   => ['nullable', 'numeric', 'min:0', 'max:1000000'],
        ]);

        $sentIds = collect($data['lines'])->pluck('id')->sort()->values()->all();

        if ($sentIds !== $open->keys()->sort()->values()->all()) {
            throw ValidationException::withMessages(['lines' => ['The list of medicines is out of date. Reload and try again.']]);
        }

        // ---------- Check every medicine against the stock ----------
        $errors = [];
        $billable = [];

        foreach ($data['lines'] as $i => $row) {
            if (empty($row['medicine_id'])) {
                continue;   // not stocked: left out of the bill
            }

            $medicine = Medicine::find($row['medicine_id']);

            if (! $medicine) {
                $errors["lines.$i.medicine_id"] = ['This medicine is no longer in the stock list.'];
            } elseif ($medicine->expiry_date && $medicine->expiry_date->lt(now()->startOfDay())) {
                $errors["lines.$i.medicine_id"] = ["{$medicine->name} is expired."];
            } elseif ($medicine->stock < $row['quantity']) {
                $errors["lines.$i.medicine_id"] = ["Only {$medicine->stock} of {$medicine->name} in stock."];
            } elseif (! isset($row['unit_price']) || (float) $row['unit_price'] <= 0) {
                $errors["lines.$i.unit_price"] = ['Enter the price.'];
            } else {
                $billable[] = ['row' => $row, 'medicine' => $medicine];
            }
        }

        if (! $errors && count($billable) === 0) {
            $errors['lines'] = ['Choose at least one medicine from the stock, or reject the prescription.'];
        }

        if ($errors) {
            throw ValidationException::withMessages($errors);
        }

        // ---------- Create the bill ----------
        DB::transaction(function () use ($consultation, $billable, $data, $open, $request) {
            $amount = 0;

            foreach ($billable as $b) {
                $amount += round($b['row']['quantity'] * $b['row']['unit_price'], 2);
            }

            $bill = Bill::create([
                'patient_id'      => $consultation->patient_id,
                'visit_id'        => $consultation->visit_id,
                'consultation_id' => $consultation->id,
                'amount'          => $amount,
                'status'          => 'sent',
                'sent_by'         => $request->user()->id,
                'sent_at'         => now(),
            ]);

            $billedIds = [];

            foreach ($billable as $b) {
                $line = $open[$b['row']['id']];
                $total = round($b['row']['quantity'] * $b['row']['unit_price'], 2);

                $bill->items()->create([
                    'prescription_id' => $line->id,
                    'medicine_id'     => $b['medicine']->id,
                    'description'     => $b['medicine']->name,
                    'quantity'        => $b['row']['quantity'],
                    'unit_price'      => $b['row']['unit_price'],
                    'line_total'      => $total,
                ]);

                $line->update([
                    'medicine_id'      => $b['medicine']->id,
                    'quantity'         => $b['row']['quantity'],
                    'unit_price'       => $b['row']['unit_price'],
                    'bill_id'          => $bill->id,
                    'status'           => 'billed',
                    'rejection_reason' => null,
                ]);

                $billedIds[] = $line->id;
            }

            // medicines that are not stocked
            foreach ($open as $line) {
                if (! in_array($line->id, $billedIds, true)) {
                    $line->update(['status' => 'unavailable', 'rejection_reason' => null]);
                }
            }
        });

        return response()->json([
            'message' => 'Bill sent to the accountant. Dispensing is locked until the payment is verified.',
        ], 201);
    }

    /**
     * POST /api/pharmacy/prescriptions/{consultation}/reject
     * The pharmacist sends the prescription back to the doctor, with the reason.
     */
    public function reject(Request $request, Consultation $consultation)
    {
        $data = $request->validate([
            'reason' => ['required', 'string', 'max:255'],
        ]);

        $lines = $consultation->prescriptions()->whereIn('status', ['pending', 'bill_rejected']);

        if (! $lines->exists()) {
            return response()->json(['message' => 'This prescription cannot be rejected now.'], 422);
        }

        $lines->update([
            'status'           => 'rejected',
            'rejection_reason' => $data['reason'],
            'rejected_by'      => $request->user()->id,
        ]);

        return response()->json(['message' => 'Prescription sent back to the doctor with your reason.']);
    }

    /**
     * POST /api/pharmacy/prescriptions/{consultation}/dispense
     * Only possible after the accountant verified the payment. Takes the medicines out of the stock.
     */
    public function dispense(Request $request, Consultation $consultation)
    {
        DB::transaction(function () use ($consultation, $request) {
            $lines = $consultation->prescriptions()->where('status', 'paid')->lockForUpdate()->get();

            if ($lines->isEmpty()) {
                abort(422, 'The payment is not verified yet. Dispensing is locked.');
            }

            foreach ($lines as $line) {
                $medicine = Medicine::whereKey($line->medicine_id)->lockForUpdate()->first();

                if (! $medicine || $medicine->stock < $line->quantity) {
                    abort(422, "Not enough stock of {$line->drug}. Update the stock first.");
                }

                if ($medicine->expiry_date && $medicine->expiry_date->lt(now()->startOfDay())) {
                    abort(422, "{$medicine->name} is expired. It cannot be dispensed.");
                }

                $medicine->decrement('stock', $line->quantity);

                $line->update([
                    'status'       => 'dispensed',
                    'dispensed_by' => $request->user()->id,
                    'dispensed_at' => now(),
                ]);
            }
        });

        return response()->json(['message' => 'Medicines dispensed. The stock was updated.']);
    }
}
