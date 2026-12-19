<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class StoreStaffRequest extends FormRequest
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
        ]);
    }

    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:60'],
            'middle_name' => ['nullable', 'string', 'max:60'],
            'last_name' => ['required', 'string', 'max:60'],
            'email' => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'username' => ['required', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9_.]+$/', 'unique:users,username'],
            'phone' => ['required', 'string', 'regex:/^\\+?[0-9\\s\\-]{9,15}$/'],
            'age' => ['nullable', 'integer', 'between:0,150'],
            'gender' => ['nullable', Rule::in(['male', 'female'])],
            'role' => [
                'required',
                Rule::in([
                    'doctor',
                    'nurse',
                    'receptionist',
                    'laboratory',
                    'pharmacist',
                    'accountant',
                ]),
            ],
            'department_id' => ['nullable', 'required_if:role,doctor', 'integer', 'exists:departments,id'],
            'specialization' => ['nullable', 'string', 'max:120'],
            'occupation' => ['nullable', 'string', 'max:120'],
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ];
    }

    public function messages(): array
    {
        return [
            'email.unique' => 'This email is already registered.',
            'username.unique' => 'This username is already taken.',
            'username.regex' => 'Use only lowercase letters, numbers, dots and underscores.',
            'phone.regex' => 'Enter a valid phone number.',
            'role.in' => 'Select a valid staff role.',
        ];
    }
}
