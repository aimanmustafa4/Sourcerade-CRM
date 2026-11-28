<?php

namespace Database\Factories;

use App\Enums\LeadStage;
use App\Models\Campaign;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Lead>
 */
class LeadFactory extends Factory
{
    public function definition(): array
    {
        $faker = fake('en_GB');
        $firstName = $faker->firstName();
        $lastName = $faker->lastName();

        $companies = [
            'Midlands Haulage Ltd',
            'Apex Warehouse Staffing',
            'Thames Valley Logistics',
            'Northern Fleet Recruitment',
            'Pennine Distribution Group',
            'Severn Freight Solutions',
            'Clyde Supply Chain Ltd',
            'Mersey Driver Agency',
        ];

        return [
            'campaign_id' => Campaign::factory(),
            'first_name' => $firstName,
            'last_name' => $lastName,
            'name' => "{$firstName} {$lastName}",
            'company' => $faker->randomElement($companies) . ' ' . $faker->city(),
            'email' => strtolower($faker->unique()->userName() . '@example.test'),
            'phone' => '+44 7700 ' . $faker->numerify('900###'),
            'website' => 'https://example.test/' . Str::slug($firstName . '-' . $lastName),
            'industry' => $faker->randomElement(['Logistics & Haulage', 'Warehousing', 'Recruitment Agency']),
            'source' => 'ManyReach',
            'owner_id' => User::factory(),
            'stage' => LeadStage::New,
            'value' => $faker->randomElement([null, 500.00, 1200.00, 2500.00]),
            'tags' => $faker->randomElements(['hgv', 'warehouse', 'agency', 'uk-midlands', 'priority'], $faker->numberBetween(0, 2)),
            'do_not_contact' => false,
            'next_action' => $faker->randomElement([
                'Send initial outreach email',
                'Follow up on form link',
                'Call operations manager',
                'Confirm role requirements',
            ]),
            'next_action_due_at' => now()->addDays($faker->numberBetween(1, 5)),
            'personal_form_token' => Str::random(40),
            'last_contacted_at' => null,
            'deleted_at' => null,
        ];
    }

    public function inStage(LeadStage $stage): static
    {
        return $this->state(function (array $attributes) use ($stage) {
            if (! $stage->isActive()) {
                return [
                    'stage' => $stage,
                    'next_action' => null,
                    'next_action_due_at' => null,
                ];
            }

            return [
                'stage' => $stage,
                'next_action' => $attributes['next_action'] ?? 'Follow up with prospect',
                'next_action_due_at' => $attributes['next_action_due_at'] ?? now()->addDays(2),
            ];
        });
    }

    public function overdue(): static
    {
        return $this->state(fn (array $attributes) => [
            'stage' => LeadStage::Contacted,
            'next_action' => 'Follow up overdue outreach',
            'next_action_due_at' => now()->subDays(fake()->numberBetween(1, 5)),
        ]);
    }

    public function closed(LeadStage $stage = LeadStage::Lost): static
    {
        return $this->state(fn (array $attributes) => [
            'stage' => $stage->isActive() ? LeadStage::Lost : $stage,
            'next_action' => null,
            'next_action_due_at' => null,
        ]);
    }

    public function doNotContact(): static
    {
        return $this->state(fn (array $attributes) => [
            'do_not_contact' => true,
        ]);
    }

    public function archived(): static
    {
        return $this->state(fn (array $attributes) => [
            'deleted_at' => now()->subDay(),
        ]);
    }

    public function ownedBy(User $user): static
    {
        return $this->state(fn (array $attributes) => [
            'owner_id' => $user->id,
        ]);
    }
}
