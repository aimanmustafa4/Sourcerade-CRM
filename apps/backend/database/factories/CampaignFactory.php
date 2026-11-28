<?php

namespace Database\Factories;

use App\Enums\CampaignStatus;
use App\Models\Campaign;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Campaign>
 */
class CampaignFactory extends Factory
{
    public function definition(): array
    {
        $faker = fake('en_GB');

        return [
            'name' => 'Campaign ' . strtoupper($faker->unique()->bothify('?#')),
            'source' => 'ManyReach',
            'external_ref' => (string) $faker->unique()->numberBetween(100000, 999999),
            'status' => CampaignStatus::Active,
            'created_by' => User::factory(),
        ];
    }

    public function paused(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => CampaignStatus::Paused,
        ]);
    }

    public function completed(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => CampaignStatus::Completed,
        ]);
    }

    public function fromManyReach(?string $externalRef = null): static
    {
        return $this->state(fn (array $attributes) => [
            'source' => 'ManyReach',
            'external_ref' => $externalRef ?? (string) fake()->unique()->numberBetween(100000, 999999),
        ]);
    }
}
