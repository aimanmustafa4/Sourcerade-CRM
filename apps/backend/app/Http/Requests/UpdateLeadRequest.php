<?php

namespace App\Http\Requests;

use App\Enums\LeadStage;
use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateLeadRequest extends FormRequest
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
            'first_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'last_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'company' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:50'],
            'website' => ['sometimes', 'nullable', 'string', 'max:255'],
            'industry' => ['sometimes', 'nullable', 'string', 'max:100'],
            'source' => ['sometimes', 'nullable', 'string', 'max:100'],
            'owner_id' => ['sometimes', 'nullable', 'integer', 'exists:users,id'],
            'stage' => ['sometimes', Rule::enum(LeadStage::class)],
            'value' => ['sometimes', 'nullable', 'numeric', 'min:0'],
            'tags' => ['sometimes', 'nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
            'do_not_contact' => ['sometimes', 'boolean'],
            'next_action' => ['sometimes', 'nullable', 'string', 'max:500'],
            'next_action_due_at' => ['sometimes', 'nullable', 'date'],
            'close_reason' => ['sometimes', 'nullable', 'string', 'max:1000'],
        ];
    }

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                /** @var Lead $lead */
                $lead = $this->route('lead');
                $stageValue = (string) ($this->input('stage') ?? $lead->stage->value);
                $stage = LeadStage::tryFrom($stageValue);

                $nextAction = $this->has('next_action') ? $this->input('next_action') : $lead->next_action;
                $nextDueAt = $this->has('next_action_due_at') ? $this->input('next_action_due_at') : $lead->next_action_due_at;

                if ($stage && $stage->isActive() && $lead->deleted_at === null) {
                    if (! filled($nextAction)) {
                        $validator->errors()->add('next_action', 'Next action is required for active leads.');
                    }
                    if (! filled($nextDueAt)) {
                        $validator->errors()->add('next_action_due_at', 'Next action due date is required for active leads.');
                    }
                }

                if ($this->has('email')) {
                    $email = strtolower((string) $this->input('email'));
                    $exists = Lead::query()
                        ->where('campaign_id', $lead->campaign_id)
                        ->where('id', '!=', $lead->id)
                        ->whereRaw('lower(email) = ?', [$email])
                        ->exists();

                    if ($exists) {
                        $validator->errors()->add('email', 'A lead with this email already exists in this campaign.');
                    }
                }
            },
        ];
    }
}
