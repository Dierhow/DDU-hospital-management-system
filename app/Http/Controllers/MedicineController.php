<?php

namespace App\Http\Controllers;

use App\Models\Medicine;
use App\Models\Prescription;
use Illuminate\Http\Request;

class MedicineController extends Controller
{
    private function rules(): array
    {
        return [
            'name'            => ['required', 'string', 'max:150'],
            'category'        => ['nullable', 'string', 'max:60'],
            'unit_price'      => ['required', 'numeric', 'min:0', 'max:1000000'],
            'stock'           => ['required', 'integer', 'min:0', 'max:10000000'],
            'low_stock_level' => ['required', 'integer', 'min:0', 'max:10000000'],
            'expiry_date'     => ['nullable', 'date'],
        ];
    }

    /**
     * GET /api/pharmacy/medicines?search=&filter=low|expiring|expired
     */
    public function index(Request $request)
    {
        $query = Medicine::query();

        if ($request->filled('search')) {
            $term = '%' . trim($request->input('search')) . '%';
            $query->where(fn ($q) => $q->where('name', 'ilike', $term)->orWhere('category', 'ilike', $term));
        }

        match ($request->input('filter')) {
            'low'      => $query->lowStock()->usable(),
            'expiring' => $query->expiringSoon(30),
            'expired'  => $query->expired(),
            default    => null,
        };

        return response()->json($query->orderBy('name')->orderBy('expiry_date')->limit(500)->get());
    }

    /**
     * POST /api/pharmacy/medicines
     */
    public function store(Request $request)
    {
        $medicine = Medicine::create($request->validate($this->rules()));

        return response()->json(['message' => 'Medicine added.', 'medicine' => $medicine], 201);
    }

    /**
     * PUT /api/pharmacy/medicines/{medicine}
     */
    public function update(Request $request, Medicine $medicine)
    {
        $medicine->update($request->validate($this->rules()));

        return response()->json(['message' => 'Medicine updated.', 'medicine' => $medicine->fresh()]);
    }

    /**
     * DELETE /api/pharmacy/medicines/{medicine}
     * Hidden, not erased: past bills and prescriptions keep their history.
     */
    public function destroy(Medicine $medicine)
    {
        $inUse = Prescription::where('medicine_id', $medicine->id)
            ->whereIn('status', ['billed', 'paid'])
            ->exists();

        if ($inUse) {
            return response()->json([
                'message' => 'This medicine is on a bill that is waiting for payment or dispensing. Finish that first.',
            ], 422);
        }

        $medicine->delete();

        return response()->json(['message' => 'Medicine deleted.']);
    }
}
