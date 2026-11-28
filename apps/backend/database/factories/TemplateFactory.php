<?php

namespace Database\Factories;

use App\Enums\LeadStage;
use App\Models\Template;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Template>
 */
class TemplateFactory extends Factory
{
    public function definition(): array
    {
        return [
            'name' => 'Follow-up Template ' . fake('en_GB')->word(),
            'stage' => LeadStage::New,
            'subject' => 'Quick follow-up for {{company}}',
            'body' => "Hi {{first_name}},\n\nFollowing up for {{company}} ({{lead_name}}). You can share your role details here: {{form_link}}\n\nBest regards,\nSourcerade",
            'is_active' => true,
            'created_by' => User::factory(),
        ];
    }

    public function forStage(LeadStage $stage): static
    {
        return $this->state(fn (array $attributes) => [
            'stage' => $stage,
        ]);
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_active' => false,
        ]);
    }
}
