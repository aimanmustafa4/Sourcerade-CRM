<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class SubmitPublicFormRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'email', 'max:255'],
            'role' => ['required', 'string', 'max:255'],
            'headcount' => ['required', 'integer', 'min:1'],
            'location' => ['required', 'string', 'max:255'],
            'start_date' => ['nullable', 'date'],
            'shift' => ['nullable', 'string', 'max:255'],
            'pay_band' => ['nullable', 'string', 'max:100'],
            'must_haves' => ['nullable', 'array', 'max:5'],
            'must_haves.*' => ['string', 'max:255'],
            'whatsapp' => ['nullable', 'string', 'max:50'],
            'whatsapp_consent' => ['sometimes', 'boolean'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($this->boolean('whatsapp_consent') && ! filled($this->input('whatsapp'))) {
                    $validator->errors()->add('whatsapp', 'A WhatsApp number is required when WhatsApp consent is given.');
                }
            },
        ];
    }
}
