<?php

namespace Database\Seeders;

use App\Enums\DepositStatus;
use App\Models\FormSubmission;
use App\Models\Lead;
use Illuminate\Database\Seeder;

class DevFormSubmissionSeeder extends Seeder
{
    public function run(): void
    {
        if (FormSubmission::query()->exists()) {
            return;
        }

        $formFilled = Lead::query()->where('email', 'george.turner@pennine-dist.test')->firstOrFail();
        $depositPaid = Lead::query()->where('email', 'freya.brooks@severn-freight.test')->firstOrFail();
        $sourcing = Lead::query()->where('email', 'harry.powell@clyde-supply.test')->firstOrFail();
        $cvsDelivered = Lead::query()->where('email', 'isla.cooper@mersey-drivers.test')->firstOrFail();

        $submissions = [
            // 1. not_requested
            [
                'lead' => $formFilled,
                'role' => 'Warehouse Operative',
                'headcount' => 4,
                'location' => 'Leeds LS11',
                'start_date' => now()->addDays(10)->toDateString(),
                'shift' => 'Days (06:00-14:00)',
                'pay_band' => '£13.50 - £14.50/hr',
                'must_haves' => ['Right to work in UK', 'Safety boots'],
                'whatsapp' => '+44 7700 900201',
                'whatsapp_consent' => true,
                'deposit_status' => DepositStatus::NotRequested,
                'deposit_amount' => null,
                'cvs_required' => 10,
                'cvs_sourced' => 0,
                'cvs_delivered' => 0,
                'submitted_at' => now()->subDay(),
            ],
            // 2. requested (£20.00)
            [
                'lead' => $depositPaid,
                'role' => 'HGV Class 1 Driver',
                'headcount' => 2,
                'location' => 'Bristol BS11',
                'start_date' => now()->addDays(7)->toDateString(),
                'shift' => 'Monday to Friday Days',
                'pay_band' => '£18.50/hr',
                'must_haves' => ['Valid Class 1 licence', 'CPC card', 'Digital tachograph card'],
                'whatsapp' => '+44 7700 900202',
                'whatsapp_consent' => true,
                'deposit_status' => DepositStatus::Requested,
                'deposit_amount' => 20.00,
                'cvs_required' => 10,
                'cvs_sourced' => 0,
                'cvs_delivered' => 0,
                'submitted_at' => now()->subHours(18),
            ],
            // 3. paid (£20.00) with CV counts 10 / 6 / 0
            [
                'lead' => $sourcing,
                'role' => 'Forklift Counterbalance Driver',
                'headcount' => 3,
                'location' => 'Glasgow G51',
                'start_date' => now()->addDays(14)->toDateString(),
                'shift' => '4 on 4 off',
                'pay_band' => '£15.00/hr',
                'must_haves' => ['RTITB Counterbalance certificate', '2 years warehouse experience'],
                'whatsapp' => null,
                'whatsapp_consent' => false,
                'deposit_status' => DepositStatus::Paid,
                'deposit_amount' => 20.00,
                'cvs_required' => 10,
                'cvs_sourced' => 6,
                'cvs_delivered' => 0,
                'submitted_at' => now()->subDays(2),
            ],
            // 4. paid (£20.00) with delivered CV counts
            [
                'lead' => $cvsDelivered,
                'role' => 'HGV Class 2 Driver',
                'headcount' => 2,
                'location' => 'Liverpool L3',
                'start_date' => now()->addDays(5)->toDateString(),
                'shift' => 'Days (07:00-16:00)',
                'pay_band' => '£16.50/hr',
                'must_haves' => ['Valid Class 2 licence', 'Max 6 penalty points', 'CPC card'],
                'whatsapp' => '+44 7700 900204',
                'whatsapp_consent' => true,
                'deposit_status' => DepositStatus::Paid,
                'deposit_amount' => 20.00,
                'cvs_required' => 10,
                'cvs_sourced' => 10,
                'cvs_delivered' => 10,
                'submitted_at' => now()->subDays(4),
            ],
        ];

        foreach ($submissions as $item) {
            /** @var Lead $lead */
            $lead = $item['lead'];

            FormSubmission::query()->create([
                'lead_id' => $lead->id,
                'campaign_id' => $lead->campaign_id,
                'email' => $lead->email,
                'role' => $item['role'],
                'headcount' => $item['headcount'],
                'location' => $item['location'],
                'start_date' => $item['start_date'],
                'shift' => $item['shift'],
                'pay_band' => $item['pay_band'],
                'must_haves' => $item['must_haves'],
                'whatsapp' => $item['whatsapp'],
                'whatsapp_consent' => $item['whatsapp_consent'],
                'deposit_status' => $item['deposit_status'],
                'deposit_amount' => $item['deposit_amount'],
                'cvs_required' => $item['cvs_required'],
                'cvs_sourced' => $item['cvs_sourced'],
                'cvs_delivered' => $item['cvs_delivered'],
                'submitted_at' => $item['submitted_at'],
            ]);
        }
    }
}
