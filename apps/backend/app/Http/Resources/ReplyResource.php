<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ReplyResource extends JsonResource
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
            'channel' => $this->channel?->value ?? $this->channel,
            'subject' => $this->subject,
            'body' => $this->body,
            'classification' => $this->classification?->value ?? $this->classification,
            'received_at' => $this->received_at?->toISOString(),
            'acknowledged_by' => $this->acknowledged_by,
            'acknowledged_at' => $this->acknowledged_at?->toISOString(),
            'first_action_at' => $this->first_action_at?->toISOString(),
            'chase_sent_at' => $this->chase_sent_at?->toISOString(),
            'escalated_at' => $this->escalated_at?->toISOString(),
            'lead' => $this->whenLoaded('lead', fn () => $this->lead ? [
                'id' => $this->lead->id,
                'name' => $this->lead->name,
                'company' => $this->lead->company,
                'email' => $this->lead->email,
            ] : null),
            'campaign' => $this->whenLoaded('campaign', fn () => $this->campaign ? [
                'id' => $this->campaign->id,
                'name' => $this->campaign->name,
            ] : null),
            'acknowledged_by_user' => $this->whenLoaded('acknowledgedBy', fn () => $this->acknowledgedBy ? [
                'id' => $this->acknowledgedBy->id,
                'name' => $this->acknowledgedBy->name,
            ] : null),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
