<?php
namespace App\Http\Controllers;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
class AuthController extends Controller
{
    // Staff login
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'username' => ['required', 'string'],
            'password' => ['required', 'string'],
        ]);

        // Usernames are saved in lowercase
        $user = User::where('username', strtolower(trim($credentials['username'])))->first();

        if (
            !$user ||
            !Hash::check($credentials['password'], $user->password)
        ) {
            throw ValidationException::withMessages([
                'username' => ['Invalid username or password.'],
            ]);
        }

        $allowedRoles = [
            'admin',
            'doctor',
            'nurse',
            'receptionist',
            'laboratory',
            'pharmacist',
            'accountant',
        ];

        if (!in_array($user->role, $allowedRoles, true)) {
            return response()->json([
                'message' => 'You are not authorized to access the hospital system.'
            ], 403);
        }

        // Deactivated accounts cannot sign in
        if ($user->is_active === false) {
            return response()->json([
                'message' => 'This account is deactivated. Contact the administrator.',
            ], 403);
        }

        // Remember the last sign-in (shown in Reports)
        $user->forceFill(['last_login_at' => now()])->save();

        $token = $user->createToken('hospital-token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful.',
            'token' => $token,
            'user' => $user,
        ]);
    }

    // Check whether the first administrator can register
    public function registrationStatus()
    {
        $open = !User::where('role', 'admin')->exists();

        return response()->json([
            'open' => $open,
        ]);
    }

    // Register the first administrator only
    public function registerAdmin(Request $request)
    {
        if (User::where('role', 'admin')->exists()) {
            return response()->json([
                'message' => 'Administrator registration is already closed.'
            ], 403);
        }

        // Emails and usernames are saved in lowercase, so duplicates are caught
        $request->merge([
            'email' => strtolower(trim((string) $request->input('email'))),
            'username' => strtolower(trim((string) $request->input('username'))),
        ]);

        $validated = $request->validate([
            'first_name' => ['required', 'string', 'max:60'],
            'middle_name' => ['nullable', 'string', 'max:60'],
            'last_name' => ['required', 'string', 'max:60'],
            'email' => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9_.]+$/', 'unique:users,username'],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9\s\-]{9,15}$/'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ], [
            'email.unique' => 'This email is already registered.',
            'username.unique' => 'This username is already taken.',
            'username.regex' => 'Use only letters, numbers, dots and underscores.',
            'phone.regex' => 'Enter a valid phone number.',
        ]);

        $attributes = [
            'first_name' => $validated['first_name'],
            'middle_name' => $validated['middle_name'] ?? null,
            'last_name' => $validated['last_name'],
            'email' => $validated['email'],
            'username' => $validated['username'],
            'phone' => $validated['phone'],
            'password' => Hash::make($validated['password']),
            'role' => 'admin',   // always set by the server
        ];

        // Laravel's default users table also has a required "name" column
        if (Schema::hasColumn('users', 'name')) {
            $attributes['name'] = trim(implode(' ', array_filter([
                $validated['first_name'],
                $validated['middle_name'] ?? null,
                $validated['last_name'],
            ])));
        }

        $user = User::forceCreate($attributes);

        return response()->json([
            'message' => 'Administrator account created successfully.',
            'user' => $user,
        ], 201);
    }

    // Staff logout
    public function logout(Request $request)
    {
        $token = $request->user()->currentAccessToken();

        if ($token) {
            $token->delete();
        }

        return response()->json([
            'message' => 'Logged out successfully.'
        ]);
    }
}