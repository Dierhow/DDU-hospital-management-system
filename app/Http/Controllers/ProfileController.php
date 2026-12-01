<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Routing\Controller as BaseController;
class ProfileController extends BaseController
{

    /**
     * PUT /api/profile   (any signed-in user edits their own details)
     * Username and role cannot be changed here.
     */
    public function update(Request $request)
    {
        $user = $request->user();

        $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);

        $data = $request->validate([
            'first_name'  => ['required', 'string', 'max:60'],
            'middle_name' => ['nullable', 'string', 'max:60'],
            'last_name'   => ['required', 'string', 'max:60'],
            'phone'       => ['required', 'string', 'regex:/^\+?[0-9\s\-]{9,15}$/'],
            'email'       => ['required', 'email:rfc', 'max:255', Rule::unique('users', 'email')->ignore($user->id)],
        ]);

        if (Schema::hasColumn('users', 'name')) {
            $data['name'] = trim(implode(' ', array_filter([
                $data['first_name'],
                $data['middle_name'] ?? null,
                $data['last_name'],
            ])));
        }

        $user->update($data);

        return response()->json([
            'message' => 'Profile updated.',
            'user'    => $user->fresh(),
        ]);
    }

    /**
     * PUT /api/profile/password
     */
    public function password(Request $request)
    {
        $request->validate([
            'current_password' => ['required', 'current_password:sanctum'],
            'password'         => ['required', 'confirmed', 'different:current_password', Password::min(8)->letters()->numbers()],
        ]);

        $user = $request->user();
        $user->update(['password' => Hash::make($request->input('password'))]);

        // Sign out every other device; keep this one.
        $user->tokens()
            ->where('id', '!=', $request->user()->currentAccessToken()->id)
            ->delete();

        return response()->json(['message' => 'Password changed.']);
    }
}
