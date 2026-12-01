<?php

namespace App\Http\Requests;

use App\Enums\ActivityType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreActivityRequest extends FormRequest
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
        $rules = [
            'type' => ['required', Rule::enum(ActivityType::class)],
            'body' => ['required', 'string', 'max:5000'],
            'meta' => ['nullable', 'array'],
        ];

        if (! $this->route('lead')) {
            $rules['lead_id'] = ['required', 'integer', 'exists:leads,id'];
        }

        return $rules;
    }
}
