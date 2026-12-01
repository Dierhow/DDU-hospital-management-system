<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class RegisterAdminRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    // Emails and usernames are stored in lowercase, so "Abdi@x.com"
    // and "abdi@x.com" count as the same (unique) email.
    protected function prepareForValidation(): void
    {
        $this->merge([
            'email'    => strtolower(trim((string) $this->input('email'))),
            'username' => strtolower(trim((string) $this->input('username'))),
        ]);
    }

    public function rules(): array
    {
        return [
            'first_name'  => ['required', 'string', 'max:60'],
            'middle_name' => ['nullable', 'string', 'max:60'],
            'last_name'   => ['required', 'string', 'max:60'],

            'email'       => ['required', 'email:rfc', 'max:255', 'unique:users,email'],
            'username'    => ['required', 'string', 'min:3', 'max:50', 'regex:/^[a-z0-9_.]+$/', 'unique:users,username'],
            'phone'       => ['required', 'string', 'regex:/^\+?[0-9\s\-]{9,15}$/'],

            // needs a field called password_confirmation
            'password'    => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ];
    }

    public function messages(): array
    {
        return [
            'email.unique'    => 'This email is already registered.',
            'username.unique' => 'This username is already taken.',
            'username.regex'  => 'Use only letters, numbers, dots and underscores.',
            'phone.regex'     => 'Enter a valid phone number.',
        ];
    }
}
