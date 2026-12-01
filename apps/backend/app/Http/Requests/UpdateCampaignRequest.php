<?php

namespace App\Http\Requests;

use App\Enums\CampaignStatus;
use App\Models\Campaign;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateCampaignRequest extends FormRequest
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
        /** @var Campaign $campaign */
        $campaign = $this->route('campaign');
        $source = $this->has('source') ? $this->input('source') : $campaign->source;

        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'source' => ['sometimes', 'nullable', 'string', 'max:100'],
            'external_ref' => [
                'sometimes',
                'nullable',
                'string',
                'max:100',
                Rule::unique('campaigns', 'external_ref')
                    ->ignore($campaign->id)
                    ->where(fn ($q) => $q->where('source', $source)->whereNotNull('external_ref')),
            ],
            'status' => ['sometimes', Rule::enum(CampaignStatus::class)],
        ];
    }
}
