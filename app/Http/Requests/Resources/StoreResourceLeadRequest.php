<?php

namespace App\Http\Requests\Resources;

use App\Models\ResourceLead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class StoreResourceLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return Gate::allows('create', ResourceLead::class);
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'name' => trim((string) $this->input('name')),
            'email' => mb_strtolower(trim((string) $this->input('email'))),
            // Keep digits and one leading +; spaces, dashes and brackets are formatting.
            'phone' => preg_replace('/(?!^\+)[^\d]/', '', trim((string) $this->input('phone'))),
        ]);
    }

    /** @return array<string, list<string>> */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'string', 'email:rfc', 'max:255'],
            'phone' => ['required', 'string', 'regex:/^\+?\d{10,15}$/'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['phone.regex' => 'Enter a phone number with 10 to 15 digits.'];
    }
}
