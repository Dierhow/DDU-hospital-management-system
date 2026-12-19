<?php

namespace App\Http\Controllers;

use App\Models\LabRequest;
use Illuminate\Http\Request;

class DoctorLabController extends Controller
{
    /**
     * GET /api/doctor/lab-requests?status=all|pending|ready|critical
     * The tests THIS doctor ordered, with the patient's name.
     */
    public function index(Request $request)
    {
        $query = LabRequest::with([
                'labTest:id,name,category',
                'patient:id,card_number,first_name,middle_name,last_name,gender,date_of_birth',
                'visit:id,emergency_name',
                'consultation:id,status,diagnosis',
            ])
            ->where('requested_by', $request->user()->id);

        switch ($request->input('status', 'all')) {
            case 'pending':
                $query->where('status', '!=', 'completed');
                break;

            case 'ready':
                $query->where('status', 'completed')->whereNull('reviewed_at');
                break;

            case 'critical':
                $query->where('is_critical', true);
                break;
        }

        // results that are not verified and released are never sent to the doctor
        return response()->json($query->latest()->limit(200)->get()->each->hideUnreleased());
    }

    /**
     * POST /api/doctor/lab-requests/{labRequest}/review
     * The doctor has read the result (clears the notification).
     */
    public function review(Request $request, LabRequest $labRequest)
    {
        abort_unless($labRequest->requested_by === $request->user()->id, 403, 'This is not your request.');

        if ($labRequest->status !== 'completed') {
            return response()->json(['message' => 'There is no result to review yet.'], 422);
        }

        $labRequest->update(['reviewed_at' => now()]);

        return response()->json(['message' => 'Marked as reviewed.']);
    }
}
