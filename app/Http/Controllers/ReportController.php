<?php
namespace App\Http\Controllers;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Hospital-wide report for the administrator.
 *
 * It reads the work tables of the other modules (patients, consultations, ...).
 * A table that does not exist yet is reported as "not available" instead of
 * failing, so this page works today and fills in as each module is built.
 * To use different table or column names, change the two lists below.
 */
class ReportController extends Controller
{
    // Whole-hospital totals: card key => table
    private const MODULES = [
        'patients'      => ['table' => 'patients',           'label' => 'Patients registered'],
        'triage'        => ['table' => 'triage_assessments', 'label' => 'Triage assessments'],
        'consultations' => ['table' => 'consultations',      'label' => 'Consultations'],
        'lab'           => ['table' => 'lab_requests',       'label' => 'Lab tests'],
        'prescriptions' => ['table' => 'prescriptions',      'label' => 'Prescriptions'],
        'payments'      => ['table' => 'bills',              'label' => 'Bills'],
    ];

    // What each role does: role => table, the column holding that user's id
    private const WORK = [
        'receptionist' => ['table' => 'patients',           'column' => 'registered_by', 'label' => 'Patients registered'],
        'nurse'        => ['table' => 'triage_assessments', 'column' => 'nurse_id',      'label' => 'Triage assessments'],
        'doctor'       => ['table' => 'consultations',      'column' => 'doctor_id',     'label' => 'Consultations'],
        'laboratory'   => ['table' => 'lab_requests',       'column' => 'processed_by',  'label' => 'Lab tests processed'],
        'pharmacist'   => ['table' => 'prescriptions',      'column' => 'dispensed_by',  'label' => 'Prescriptions dispensed'],
        'accountant'   => ['table' => 'bills',              'column' => 'recorded_by',   'label' => 'Payments recorded'],
    ];

    /**
     * GET /api/admin/reports?range=today|7d|30d|all
     */
    public function index(Request $request)
    {
        $range = $request->input('range', '7d');

        $from = match ($range) {
            'today' => now()->startOfDay(),
            '7d'    => now()->subDays(7)->startOfDay(),
            '30d'   => now()->subDays(30)->startOfDay(),
            default => null,
        };

        return response()->json([
            'range'   => $range,
            'from'    => $from?->toDateString(),
            'modules' => $this->moduleTotals($from),
            'revenue' => $this->revenue($from),
            'work'    => $this->workDefinitions(),
            'staff'   => $this->staffActivity($from),
        ]);
    }

    // ---------- Totals for the whole hospital ----------
    private function moduleTotals($from): array
    {
        $result = [];

        foreach (self::MODULES as $key => $module) {
            $available = Schema::hasTable($module['table']);
            $total = null;

            if ($available) {
                $query = DB::table($module['table']);

                if ($from && Schema::hasColumn($module['table'], 'created_at')) {
                    $query->where('created_at', '>=', $from);
                }

                $total = $query->count();
            }

            $result[] = [
                'key'       => $key,
                'label'     => $module['label'],
                'available' => $available,
                'total'     => $total,
            ];
        }

        return $result;
    }

    // ---------- Money collected (needs bills.amount and bills.paid_at) ----------
    private function revenue($from): ?float
    {
        if (! Schema::hasTable('bills')
            || ! Schema::hasColumn('bills', 'amount')
            || ! Schema::hasColumn('bills', 'paid_at')) {
            return null;
        }

        $query = DB::table('bills')->whereNotNull('paid_at');

        if ($from) {
            $query->where('paid_at', '>=', $from);
        }

        return (float) $query->sum('amount');
    }

    // ---------- Which roles have real work data ----------
    private function workDefinitions(): array
    {
        $list = [];

        foreach (self::WORK as $role => $work) {
            $list[] = [
                'role'      => $role,
                'label'     => $work['label'],
                'available' => $this->canCount($work),
            ];
        }

        return $list;
    }

    private function canCount(array $work): bool
    {
        return Schema::hasTable($work['table']) && Schema::hasColumn($work['table'], $work['column']);
    }

    // ---------- One row per staff member ----------
    private function staffActivity($from): array
    {
        // role => [ user_id => number of records ]
        $counts = [];

        foreach (self::WORK as $role => $work) {
            if (! $this->canCount($work)) {
                continue;
            }

            $query = DB::table($work['table'])
                ->select($work['column'], DB::raw('count(*) as total'))
                ->whereNotNull($work['column']);

            if ($from && Schema::hasColumn($work['table'], 'created_at')) {
                $query->where('created_at', '>=', $from);
            }

            $counts[$role] = $query->groupBy($work['column'])->pluck('total', $work['column']);
        }

        return User::where('role', '!=', 'admin')
            ->orderBy('name')
            ->get(['id', 'name', 'username', 'role', 'is_active', 'last_login_at'])
            ->map(function ($user) use ($counts) {
                $roleCounts = $counts[$user->role] ?? null;

                return [
                    'id'            => $user->id,
                    'name'          => $user->name,
                    'username'      => $user->username,
                    'role'          => $user->role,
                    'is_active'     => (bool) $user->is_active,
                    'last_login_at' => $user->last_login_at,
                    // null = that module is not built yet
                    'work_count'    => $roleCounts === null ? null : (int) ($roleCounts[$user->id] ?? 0),
                ];
            })
            ->all();
    }
}
