<?php

namespace App\Http\Resources;

use App\Enums\LeadStage;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class TemplateResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $stage = $this->stage instanceof LeadStage
            ? $this->stage
            : LeadStage::tryFrom((string) $this->stage);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'stage' => $stage?->value ?? $this->stage,
            'stage_label' => $stage?->label() ?? (string) $this->stage,
            'subject' => $this->subject,
            'body' => $this->body,
            'is_active' => (bool) $this->is_active,
            'created_by' => $this->created_by,
            'creator' => $this->whenLoaded('creator', fn () => $this->creator ? [
                'id' => $this->creator->id,
                'name' => $this->creator->name,
            ] : null),
            'created_at' => $this->created_at?->toISOString(),
            'updated_at' => $this->updated_at?->toISOString(),
        ];
    }
}
