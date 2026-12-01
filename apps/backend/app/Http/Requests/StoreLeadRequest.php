<?php

namespace App\Http\Requests;

use App\Enums\LeadStage;
use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StoreLeadRequest extends FormRequest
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
            'campaign_id' => ['required', 'integer', 'exists:campaigns,id'],
            'first_name' => ['nullable', 'string', 'max:255'],
            'last_name' => ['nullable', 'string', 'max:255'],
            'name' => ['required', 'string', 'max:255'],
            'company' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'website' => ['nullable', 'string', 'max:255'],
            'industry' => ['nullable', 'string', 'max:100'],
            'source' => ['nullable', 'string', 'max:100'],
            'owner_id' => ['nullable', 'integer', 'exists:users,id'],
            'stage' => ['sometimes', Rule::enum(LeadStage::class)],
            'value' => ['nullable', 'numeric', 'min:0'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
            'do_not_contact' => ['sometimes', 'boolean'],
            'next_action' => ['nullable', 'string', 'max:500'],
            'next_action_due_at' => ['nullable', 'date'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $stageValue = (string) ($this->input('stage') ?: LeadStage::New->value);
                $stage = LeadStage::tryFrom($stageValue);

                if ($stage && $stage->isActive()) {
                    if (! filled($this->input('next_action'))) {
                        $validator->errors()->add('next_action', 'Next action is required for active leads.');
                    }
                    if (! filled($this->input('next_action_due_at'))) {
                        $validator->errors()->add('next_action_due_at', 'Next action due date is required for active leads.');
                    }
                }

                $campaignId = $this->input('campaign_id');
                $email = strtolower((string) $this->input('email'));
                if ($campaignId && $email) {
                    $exists = Lead::query()
                        ->where('campaign_id', $campaignId)
                        ->whereRaw('lower(email) = ?', [$email])
                        ->exists();

                    if ($exists) {
                        $validator->errors()->add('email', 'A lead with this email already exists in the selected campaign.');
                    }
                }
            },
        ];
    }
}
