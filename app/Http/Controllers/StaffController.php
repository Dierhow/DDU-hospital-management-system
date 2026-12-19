<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreStaffRequest;
use App\Http\Requests\UpdateStaffRequest;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

class StaffController extends Controller
{
    /**
     * POST /api/admin/staff   (administrator only)
     * Creates a doctor, nurse, receptionist, laboratory, pharmacist or accountant.
     */
    public function store(StoreStaffRequest $request)
    {
        $data = $request->validated();

        $user = User::createAccount($data, $data['role']);

        return response()->json([
            'message' => 'Staff account created successfully.',
            'user'    => $user,
        ], 201);
    }

    /**
     * PUT /api/admin/staff/{user}   (administrator only)
     * Edits the details of a staff member. The password changes only if one is sent.
     */
    public function update(UpdateStaffRequest $request, User $user)
    {
        if ($user->role === 'admin') {
            return response()->json([
                'message' => 'Administrator accounts cannot be changed here.',
            ], 422);
        }

        $data = $request->validated();

        $attributes = [
            'first_name'     => $data['first_name'],
            'middle_name'    => $data['middle_name'] ?? null,
            'last_name'      => $data['last_name'],
            'email'          => $data['email'],
            'username'       => $data['username'],
            'phone'          => $data['phone'],
            'age'            => $data['age'] ?? null,
            'gender'         => $data['gender'] ?? null,
            'role'           => $data['role'],
            'specialization' => $data['specialization'] ?? null,
            'occupation'     => $data['occupation'] ?? null,
            'department_id'  => $data['role'] === 'doctor' ? ($data['department_id'] ?? null) : null,
        ];

        if (Schema::hasColumn('users', 'name')) {
            $attributes['name'] = User::fullNameFrom($data);
        }

        $passwordReset = ! empty($data['password']);

        if ($passwordReset) {
            $attributes['password'] = Hash::make($data['password']);
        }

        $roleChanged = $user->role !== $data['role'];

        $user->update($attributes);

        // A new password or a new role takes effect at once:
        // the person has to sign in again.
        if ($passwordReset || $roleChanged) {
            $user->tokens()->delete();
        }

        return response()->json([
            'message' => 'Staff account updated.',
            'user'    => $user->fresh(),
        ]);
    }

    /**
     * DELETE /api/admin/staff/{user}   (administrator only)
     * The account is hidden (soft delete), so the work they recorded is kept.
     */
    public function destroy(Request $request, User $user)
    {
        if ($user->id === $request->user()->id || $user->role === 'admin') {
            return response()->json([
                'message' => 'Administrator accounts cannot be deleted here.',
            ], 422);
        }

        $user->tokens()->delete();   // sign them out everywhere
        $user->delete();

        return response()->json(['message' => 'Staff account deleted.']);
    }
}
