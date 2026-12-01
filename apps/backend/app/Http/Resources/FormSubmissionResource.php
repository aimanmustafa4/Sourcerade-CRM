<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class FormSubmissionResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'lead_id' => $this->lead_id,
            'campaign_id' => $this->campaign_id,
            'email' => $this->email,
            'role' => $this->role,
            'headcount' => $this->headcount,
            'location' => $this->location,
            'start_date' => $this->start_date?->toDateString(),
            'shift' => $this->shift,
            'pay_band' => $this->pay_band,
            'must_haves' => $this->must_haves ?? [],
            'whatsapp' => $this->whatsapp,
            'whatsapp_consent' => (bool) $this->whatsapp_consent,
            'deposit_status' => $this->deposit_status?->value ?? $this->deposit_status,
            'deposit_amount' => $this->deposit_amount,
            'cvs_required' => $this->cvs_required,
            'cvs_sourced' => $this->cvs_sourced,
            'cvs_delivered' => $this->cvs_delivered,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'lead' => $this->whenLoaded('lead', fn () => $this->lead ? [
                'id' => $this->lead->id,
                'name' => $this->lead->name,
                'company' => $this->lead->company,
            ] : null),
            'campaign' => $this->whenLoaded('campaign', fn () => $this->campaign ? [
                'id' => $this->campaign->id,
                'name' => $this->campaign->name,
            ] : null),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
