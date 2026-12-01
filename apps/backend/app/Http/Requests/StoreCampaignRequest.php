<?php

namespace App\Http\Requests;

use App\Enums\CampaignStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCampaignRequest extends FormRequest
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
            'name' => ['required', 'string', 'max:255'],
            'source' => ['nullable', 'string', 'max:100'],
            'external_ref' => [
                'nullable',
                'string',
                'max:100',
                Rule::unique('campaigns', 'external_ref')
                    ->where(fn ($q) => $q->where('source', $this->input('source'))->whereNotNull('external_ref')),
            ],
            'status' => ['sometimes', Rule::enum(CampaignStatus::class)],
        ];
    }
}
