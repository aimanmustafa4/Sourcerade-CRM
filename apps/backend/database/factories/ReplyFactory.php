<?php

namespace Database\Factories;

use App\Enums\ReplyChannel;
use App\Enums\ReplyClassification;
use App\Models\Lead;
use App\Models\Reply;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Reply>
 */
class ReplyFactory extends Factory
{
    public function definition(): array
    {
        return [
            'lead_id' => Lead::factory(),
            'campaign_id' => fn (array $attributes) => Lead::query()->findOrFail($attributes['lead_id'])->campaign_id,
            'channel' => ReplyChannel::Email,
            'subject' => 'Re: Driver & warehouse staffing support',
            'body' => fake('en_GB')->paragraph(),
            'classification' => ReplyClassification::Interested,
            'received_at' => now()->subMinutes(15),
            'acknowledged_by' => null,
            'acknowledged_at' => null,
            'first_action_at' => null,
            'chase_sent_at' => null,
            'escalated_at' => null,
        ];
    }

    public function unacknowledged(): static
    {
        return $this->state(fn (array $attributes) => [
            'acknowledged_by' => null,
            'acknowledged_at' => null,
        ]);
    }

    public function acknowledgedBy(User $user): static
    {
        return $this->state(fn (array $attributes) => [
            'acknowledged_by' => $user->id,
            'acknowledged_at' => now(),
        ]);
    }

    public function classified(ReplyClassification $classification): static
    {
        return $this->state(fn (array $attributes) => [
            'classification' => $classification,
        ]);
    }

    public function chased(): static
    {
        return $this->state(fn (array $attributes) => [
            'chase_sent_at' => now()->subHour(),
        ]);
    }

    public function escalated(): static
    {
        return $this->state(fn (array $attributes) => [
            'chase_sent_at' => now()->subHours(3),
            'escalated_at' => now()->subHour(),
        ]);
    }
}
