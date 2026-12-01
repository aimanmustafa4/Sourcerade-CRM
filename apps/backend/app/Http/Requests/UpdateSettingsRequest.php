<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSettingsRequest extends FormRequest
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
            'notification_email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'form_url' => ['sometimes', 'nullable', 'url', 'max:500'],
            'wise_link' => ['sometimes', 'nullable', 'url', 'max:500'],
            'smtp_from_address' => ['sometimes', 'nullable', 'email', 'max:255'],
        ];
    }
}
