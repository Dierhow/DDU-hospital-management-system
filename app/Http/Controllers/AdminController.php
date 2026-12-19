<?php

namespace App\Http\Controllers;

use App\Models\Department;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AdminController extends Controller
{
    // Columns that are safe to send to the browser.
    private const LIST_COLUMNS = [
        'id', 'name', 'first_name', 'middle_name', 'last_name',
        'username', 'email', 'phone', 'age', 'gender', 'role', 'specialization', 'occupation', 'department_id',
        'is_active', 'created_at',
    ];

    /**
     * GET /api/admin/summary
     * Numbers for the dashboard cards.
     */
    public function summary()
    {
        $staff = User::where('role', '!=', 'admin');

        return response()->json([
            'totals' => [
                'staff'    => (clone $staff)->count(),
                'active'   => (clone $staff)->where('is_active', true)->count(),
                'inactive' => (clone $staff)->where('is_active', false)->count(),
            ],
            'byRole' => User::where('role', '!=', 'admin')
                ->select('role', DB::raw('count(*) as total'))
                ->groupBy('role')
                ->pluck('total', 'role'),
            'recent' => User::where('role', '!=', 'admin')
                ->latest()
                ->limit(5)
                ->get(self::LIST_COLUMNS),
        ]);
    }

    /**
     * GET /api/admin/departments   (for the doctor's department box)
     */
    public function departments()
    {
        return response()->json(
            Department::where('is_active', true)->orderBy('name')->get(['id', 'name'])
        );
    }

    /**
     * GET /api/admin/staff?search=&role=
     */
    public function staff(Request $request)
    {
        $query = User::where('role', '!=', 'admin');

        if ($request->filled('role')) {
            $query->where('role', $request->input('role'));
        }

        if ($request->filled('search')) {
            $term = '%' . $request->input('search') . '%';

            // ilike = case-insensitive search in PostgreSQL
            $query->where(function ($q) use ($term) {
                $q->where('name', 'ilike', $term)
                  ->orWhere('username', 'ilike', $term)
                  ->orWhere('email', 'ilike', $term)
                  ->orWhere('specialization', 'ilike', $term)
                  ->orWhere('occupation', 'ilike', $term);
            });
        }

        return response()->json(
            $query->orderByDesc('created_at')->limit(200)->get(self::LIST_COLUMNS)
        );
    }

    /**
     * PATCH /api/admin/staff/{user}/status
     * Activate or deactivate a staff account.
     */
    public function setStatus(Request $request, User $user)
    {
        $data = $request->validate([
            'is_active' => ['required', 'boolean'],
        ]);

        if ($user->id === $request->user()->id || $user->role === 'admin') {
            return response()->json([
                'message' => 'Administrator accounts cannot be changed here.',
            ], 422);
        }

        $user->is_active = $data['is_active'];
        $user->save();

        // A deactivated person is signed out everywhere immediately.
        if (! $user->is_active) {
            $user->tokens()->delete();
        }

        return response()->json([
            'message' => $user->is_active ? 'Account activated.' : 'Account deactivated.',
            'user'    => $user->only(self::LIST_COLUMNS),
        ]);
    }
}
