<?php

namespace Database\Factories;

use App\Enums\ActivityType;
use App\Enums\LeadStage;
use App\Models\Activity;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Activity>
 */
class ActivityFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lead_id' => Lead::factory(),
            'user_id' => User::factory(),
            'type' => ActivityType::Note,
            'body' => fake('en_GB')->sentence(),
            'next_action' => 'Follow up with prospect',
            'next_action_due_at' => now()->addDays(2),
            'is_overdue_snapshot' => false,
            'meta' => null,
        ];
    }

    public function note(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => ActivityType::Note,
        ]);
    }

    public function stageChange(LeadStage $from = LeadStage::New, LeadStage $to = LeadStage::Contacted): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => ActivityType::StageChange,
            'body' => "Stage moved from {$from->label()} to {$to->label()}.",
            'meta' => [
                'from' => $from->value,
                'to' => $to->value,
            ],
        ]);
    }

    public function email(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => ActivityType::Email,
            'body' => 'Sent outreach email to prospect.',
        ]);
    }

    public function call(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => ActivityType::Call,
            'body' => 'Spoke with hiring manager regarding driver requirements.',
        ]);
    }

    public function task(): static
    {
        return $this->state(fn (array $attributes) => [
            'type' => ActivityType::Task,
            'body' => 'Scheduled follow-up task.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $extraMeta
     */
    public function system(string $event = 'reply_logged', array $extraMeta = []): static
    {
        return $this->state(fn (array $attributes) => [
            'user_id' => null,
            'type' => ActivityType::System,
            'body' => "System event: {$event}",
            'meta' => array_merge(['event' => $event], $extraMeta),
        ]);
    }
}
