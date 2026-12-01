<?php

namespace App\Http\Resources;

use App\Enums\LeadStage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class LeadResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $stage = $this->stage instanceof LeadStage
            ? $this->stage
            : LeadStage::tryFrom((string) $this->stage);

        $isOverdue = ($stage?->isActive() ?? true)
            && $this->deleted_at === null
            && $this->next_action_due_at !== null
            && $this->next_action_due_at->isPast();

        return [
            'id' => $this->id,
            'campaign_id' => $this->campaign_id,
            'first_name' => $this->first_name,
            'last_name' => $this->last_name,
            'name' => $this->name,
            'company' => $this->company,
            'email' => $this->email,
            'phone' => $this->phone,
            'website' => $this->website,
            'industry' => $this->industry,
            'source' => $this->source,
            'owner_id' => $this->owner_id,
            'stage' => $stage?->value ?? $this->stage,
            'stage_label' => $stage?->label() ?? (string) $this->stage,
            'is_active_stage' => $stage?->isActive() ?? true,
            'is_overdue' => $isOverdue,
            'value' => $this->value,
            'tags' => $this->tags ?? [],
            'do_not_contact' => (bool) $this->do_not_contact,
            'next_action' => $this->next_action,
            'next_action_due_at' => $this->next_action_due_at?->toISOString(),
            'personal_form_token' => $this->personal_form_token,
            'last_contacted_at' => $this->last_contacted_at?->toISOString(),
            'deleted_at' => $this->deleted_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
            'campaign' => $this->whenLoaded('campaign', fn () => [
                'id' => $this->campaign->id,
                'name' => $this->campaign->name,
            ]),
            'owner' => $this->whenLoaded('owner', fn () => $this->owner ? [
                'id' => $this->owner->id,
                'name' => $this->owner->name,
                'email' => $this->owner->email,
            ] : null),
            'activities' => ActivityResource::collection($this->whenLoaded('activities')),
            'replies' => ReplyResource::collection($this->whenLoaded('replies')),
            'form_submissions' => FormSubmissionResource::collection($this->whenLoaded('formSubmissions')),
        ];
    }
}
