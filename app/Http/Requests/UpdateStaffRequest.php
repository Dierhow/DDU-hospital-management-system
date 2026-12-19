<?php

namespace App\Http\Requests;

use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

/**
 * Used by an administrator to edit a staff member.
 * Same rules as StoreStaffRequest, except:
 *  - email and username may stay the same (ignored for the person being edited)
 *  - the password is optional: leave it empty to keep the current one
 */
class UpdateStaffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->role === 'admin';
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => strtolower(trim((string) $this->input('email'))),
            'username' => strtolower(trim((string) $this->input('username'))),
            'specialization' => trim((string) $this->input('specialization')) ?: null,
            'occupation' => trim((string) $this->input('occupation')) ?: null,
        ]);
    }

    public function rules(): array
    {
        $staff = $this->route('user');   // the person being edited

        return [
            'first_name' => ['required', 'string', 'max:60'],
            'middle_name' => ['nullable', 'string', 'max:60'],
            'last_name' => ['required', 'string', 'max:60'],

            'email' => ['required', 'email:rfc', 'max:255', Rule::unique('users', 'email')->ignore($staff?->id)],
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9_.]+$/', Rule::unique('users', 'username')->ignore($staff?->id)],
            'phone' => ['required', 'string', 'regex:/^\+?[0-9\s\-]{9,15}$/'],
            'age' => ['nullable', 'integer', 'between:0,150'],
            'gender' => ['nullable', Rule::in(['male', 'female'])],

            'role' => ['required', Rule::in(User::STAFF_ROLES)],
            'department_id' => ['nullable', 'required_if:role,doctor', 'integer', 'exists:departments,id'],
            'specialization' => ['nullable', 'string', 'max:100'],
            'occupation' => ['nullable', 'string', 'max:100'],

            // empty = keep the current password
            'password' => ['nullable', 'confirmed', Password::min(8)->letters()->numbers()],
        ];
    }

    public function messages(): array
    {
        return [
            'email.unique' => 'This email is already registered.',
            'username.unique' => 'This username is already taken.',
            'username.regex' => 'Use only letters, numbers, dots and underscores.',
            'phone.regex' => 'Enter a valid phone number.',
            'role.in' => 'Choose a valid staff role.',
        ];
    }
}
