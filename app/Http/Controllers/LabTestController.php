<?php

namespace App\Http\Controllers;

use App\Models\LabTest;
use Illuminate\Http\Request;

// The laboratory's price list.
class LabTestController extends Controller
{
    /**
     * GET /api/lab/tests
     */
    public function index()
    {
        return response()->json(
            LabTest::orderBy('category')->orderBy('name')->get(['id', 'name', 'category', 'price', 'is_active'])
        );
    }

    /**
     * PUT /api/lab/tests/{labTest}
     */
    public function update(Request $request, LabTest $labTest)
    {
        $data = $request->validate([
            'price'     => ['required', 'numeric', 'min:0', 'max:1000000'],
            'is_active' => ['nullable', 'boolean'],
        ]);

        $labTest->update($data);

        return response()->json(['message' => 'Price saved.', 'test' => $labTest->fresh()]);
    }
}
