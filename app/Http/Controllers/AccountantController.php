<?php

namespace App\Http\Controllers;

use App\Models\Bill;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

// Dashboard numbers and financial summaries. Read only: the accountant
// never changes clinical records.
class AccountantController extends Controller
{
    private const PATIENT = 'patient:id,card_number,first_name,middle_name,last_name';

    /**
     * GET /api/accountant/summary   (dashboard)
     */
    public function summary()
    {
        $today = now()->toDateString();
        $waiting = Bill::where('status', 'sent');
        $paidToday = Bill::where('status', 'verified')->whereDate('paid_at', $today);

        return response()->json([
            'stats' => [
                'waiting_count'    => (clone $waiting)->count(),
                'waiting_amount'   => (float) (clone $waiting)->sum('amount'),
                'pharmacy_waiting' => (clone $waiting)->where('type', 'pharmacy')->count(),
                'lab_waiting'      => (clone $waiting)->where('type', 'lab')->count(),
                'verified_today'   => (clone $paidToday)->count(),
                'collected_today'  => (float) (clone $paidToday)->sum('amount'),
                'rejected_today'   => Bill::where('status', 'rejected')->whereDate('updated_at', $today)->count(),
            ],

            'waiting' => Bill::with([self::PATIENT, 'visit:id,emergency_name', 'sender:id,name', 'items'])
                ->where('status', 'sent')
                ->oldest('sent_at')
                ->limit(8)
                ->get(),

            'recent' => Bill::with([self::PATIENT, 'visit:id,emergency_name'])
                ->where('status', 'verified')
                ->latest('paid_at')
                ->limit(6)
                ->get(),
        ]);
    }

    /**
     * GET /api/accountant/financials?range=today|7d|30d|all
     */
    public function financials(Request $request)
    {
        $range = $request->input('range', '30d');

        $from = match ($range) {
            'today' => now()->startOfDay(),
            '7d'    => now()->subDays(7)->startOfDay(),
            '30d'   => now()->subDays(30)->startOfDay(),
            default => null,
        };

        $paid = fn () => Bill::where('status', 'verified')->when($from, fn ($q) => $q->where('paid_at', '>=', $from));

        return response()->json([
            'range' => $range,

            'collected' => [
                'count'  => $paid()->count(),
                'amount' => (float) $paid()->sum('amount'),
            ],

            'by_type' => $paid()
                ->select('type', DB::raw('count(*) as count'), DB::raw('sum(amount) as amount'))
                ->groupBy('type')
                ->get(),

            'by_method' => $paid()
                ->select(DB::raw("coalesce(payment_method, 'other') as method"), DB::raw('count(*) as count'), DB::raw('sum(amount) as amount'))
                ->groupBy('method')
                ->get(),

            'daily' => $paid()
                ->select(DB::raw('date(paid_at) as day'), DB::raw('count(*) as count'), DB::raw('sum(amount) as amount'))
                ->groupBy('day')
                ->orderByDesc('day')
                ->limit(31)
                ->get(),

            // money still waiting to be verified
            'outstanding' => [
                'count'  => Bill::where('status', 'sent')->count(),
                'amount' => (float) Bill::where('status', 'sent')->sum('amount'),
            ],

            'rejected' => Bill::where('status', 'rejected')
                ->when($from, fn ($q) => $q->where('updated_at', '>=', $from))
                ->count(),
        ]);
    }
}
