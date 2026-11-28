<?php

namespace Database\Factories;

use App\Enums\DepositStatus;
use App\Models\FormSubmission;
use App\Models\Lead;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<FormSubmission>
 */
class FormSubmissionFactory extends Factory
{
    public function definition(): array
    {
        $faker = fake('en_GB');

        return [
            'lead_id' => Lead::factory(),
            'campaign_id' => fn (array $attributes) => Lead::query()->findOrFail($attributes['lead_id'])->campaign_id,
            'email' => fn (array $attributes) => Lead::query()->findOrFail($attributes['lead_id'])->email,
            'role' => $faker->randomElement(['HGV Class 1 Driver', 'HGV Class 2 Driver', 'Warehouse Operative', 'Forklift Counterbalance Driver']),
            'headcount' => $faker->numberBetween(1, 8),
            'location' => $faker->city() . ' ' . $faker->postcode(),
            'start_date' => now()->addWeeks(2)->toDateString(),
            'shift' => $faker->randomElement(['Days (06:00-14:00)', 'Nights (22:00-06:00)', '4 on 4 off']),
            'pay_band' => $faker->randomElement(['£14.50 - £16.00/hr', '£18.00 - £20.00/hr', '£38,000 - £42,000/yr']),
            'must_haves' => $faker->randomElements([
                'Valid CPC card',
                'Digital tachograph card',
                'Max 6 penalty points',
                '2 years UK experience',
                'Forklift RTITB certificate',
            ], $faker->numberBetween(1, 5)),
            'whatsapp' => null,
            'whatsapp_consent' => false,
            'deposit_status' => DepositStatus::NotRequested,
            'deposit_amount' => null,
            'cvs_required' => 10,
            'cvs_sourced' => 0,
            'cvs_delivered' => 0,
            'submitted_at' => now(),
        ];
    }

    public function depositRequested(): static
    {
        return $this->state(fn (array $attributes) => [
            'deposit_status' => DepositStatus::Requested,
            'deposit_amount' => 20.00,
        ]);
    }

    public function depositPaid(): static
    {
        return $this->state(fn (array $attributes) => [
            'deposit_status' => DepositStatus::Paid,
            'deposit_amount' => 20.00,
        ]);
    }

    public function withWhatsapp(): static
    {
        return $this->state(fn (array $attributes) => [
            'whatsapp' => '+44 7700 ' . fake('en_GB')->numerify('900###'),
            'whatsapp_consent' => true,
        ]);
    }
}
