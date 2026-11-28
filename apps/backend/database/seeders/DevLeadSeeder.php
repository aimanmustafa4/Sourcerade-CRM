<?php

namespace Database\Seeders;

use App\Enums\ActivityType;
use App\Enums\LeadStage;
use App\Models\Activity;
use App\Models\Campaign;
use App\Models\Lead;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DevLeadSeeder extends Seeder
{
    public function run(): void
    {
        $campaign = Campaign::query()->where('external_ref', '130095')->firstOrFail();
        $admin = User::query()->where('email', 'shahzad@sourcerade.test')->firstOrFail();
        $operator = User::query()->where('email', 'aiman@sourcerade.test')->firstOrFail();

        $leads = [
            [
                'first_name' => 'Oliver',
                'last_name' => 'Bennett',
                'company' => 'Midlands Haulage Ltd',
                'email' => 'oliver.bennett@midlands-haulage.test',
                'stage' => LeadStage::New,
                'owner_id' => $operator->id,
                'tags' => ['hgv', 'uk-midlands'],
                'next_action' => 'Send initial outreach email',
                'next_action_due_at' => now()->addDays(2),
            ],
            [
                'first_name' => 'Charlotte',
                'last_name' => 'Hughes',
                'company' => 'Apex Warehouse Staffing',
                'email' => 'charlotte.hughes@apex-warehouse.test',
                'stage' => LeadStage::Contacted,
                'owner_id' => $operator->id,
                'tags' => ['warehouse', 'agency'],
                'next_action' => 'Follow up on initial email',
                'next_action_due_at' => now()->subDays(2), // overdue
                'last_contacted_at' => now()->subDays(4),
            ],
            [
                'first_name' => 'Liam',
                'last_name' => 'Carter',
                'company' => 'Thames Valley Logistics',
                'email' => 'liam.carter@thames-logistics.test',
                'stage' => LeadStage::Replied,
                'owner_id' => $operator->id,
                'tags' => ['hgv', 'priority'],
                'next_action' => 'Acknowledge reply and send form link',
                'next_action_due_at' => now()->subHours(5), // overdue
                'last_contacted_at' => now()->subDays(2),
            ],
            [
                'first_name' => 'Amelia',
                'last_name' => 'Ward',
                'company' => 'Northern Fleet Recruitment',
                'email' => 'amelia.ward@northern-fleet.test',
                'stage' => LeadStage::FormSent,
                'owner_id' => $operator->id,
                'tags' => ['hgv', 'agency'],
                'next_action' => 'Chase form completion',
                'next_action_due_at' => now()->addDay(),
                'last_contacted_at' => now()->subDay(),
            ],
            [
                'first_name' => 'George',
                'last_name' => 'Turner',
                'company' => 'Pennine Distribution Group',
                'email' => 'george.turner@pennine-dist.test',
                'stage' => LeadStage::FormFilled,
                'owner_id' => $admin->id,
                'tags' => ['warehouse'],
                'next_action' => 'Confirm role fillability and request deposit',
                'next_action_due_at' => now()->addDay(),
                'last_contacted_at' => now()->subDay(),
            ],
            [
                'first_name' => 'Freya',
                'last_name' => 'Brooks',
                'company' => 'Severn Freight Solutions',
                'email' => 'freya.brooks@severn-freight.test',
                'stage' => LeadStage::DepositPaid,
                'owner_id' => $operator->id,
                'tags' => ['hgv', 'priority'],
                'next_action' => 'Kick off candidate sourcing',
                'next_action_due_at' => now()->addHours(12),
                'last_contacted_at' => now()->subHours(18),
            ],
            [
                'first_name' => 'Harry',
                'last_name' => 'Powell',
                'company' => 'Clyde Supply Chain Ltd',
                'email' => 'harry.powell@clyde-supply.test',
                'stage' => LeadStage::Sourcing,
                'owner_id' => $operator->id,
                'tags' => ['warehouse', 'scotland'],
                'next_action' => 'Deliver remaining pre-screened CVs',
                'next_action_due_at' => now()->addDays(3),
                'last_contacted_at' => now()->subDays(2),
            ],
            [
                'first_name' => 'Isla',
                'last_name' => 'Cooper',
                'company' => 'Mersey Driver Agency',
                'email' => 'isla.cooper@mersey-drivers.test',
                'stage' => LeadStage::CvsDelivered,
                'owner_id' => $admin->id,
                'tags' => ['hgv', 'agency'],
                'next_action' => 'Review candidate shortlist with client',
                'next_action_due_at' => now()->subDay(), // overdue
                'last_contacted_at' => now()->subDays(3),
            ],
            [
                'first_name' => 'Jack',
                'last_name' => 'Richardson',
                'company' => 'East Anglia Haulage',
                'email' => 'jack.richardson@ea-haulage.test',
                'stage' => LeadStage::Pilot,
                'owner_id' => $admin->id,
                'tags' => ['hgv'],
                'next_action' => 'Schedule pilot review call',
                'next_action_due_at' => now()->addDays(4),
                'last_contacted_at' => now()->subDays(2),
            ],
            [
                'first_name' => 'Sophia',
                'last_name' => 'Bailey',
                'company' => 'Yorkshire Logistics Partners',
                'email' => 'sophia.bailey@yorks-logistics.test',
                'stage' => LeadStage::Won,
                'owner_id' => $admin->id,
                'tags' => ['warehouse', 'retainer'],
                'next_action' => null,
                'next_action_due_at' => null,
                'last_contacted_at' => now()->subDays(5),
            ],
            [
                'first_name' => 'Noah',
                'last_name' => 'Phillips',
                'company' => 'Kent Port Freight Ltd',
                'email' => 'noah.phillips@kent-freight.test',
                'stage' => LeadStage::Lost,
                'owner_id' => $operator->id,
                'tags' => ['hgv'],
                'next_action' => null,
                'next_action_due_at' => null,
                'last_contacted_at' => now()->subDays(7),
            ],
            [
                'first_name' => 'Mia',
                'last_name' => 'Evans',
                'company' => 'Bristol Cold Storage',
                'email' => 'mia.evans@bristol-cold.test',
                'stage' => LeadStage::Nurture,
                'owner_id' => $operator->id,
                'tags' => ['warehouse'],
                'next_action' => null,
                'next_action_due_at' => null,
                'last_contacted_at' => now()->subDays(6),
            ],
            [
                'first_name' => 'Arthur',
                'last_name' => 'Mason',
                'company' => 'Tyne Fleet Services',
                'email' => 'arthur.mason@tyne-fleet.test',
                'stage' => LeadStage::Contacted,
                'owner_id' => $operator->id,
                'tags' => ['hgv'],
                'do_not_contact' => true,
                'next_action' => 'Do not contact - opted out',
                'next_action_due_at' => now()->addDays(7),
                'last_contacted_at' => now()->subDays(3),
            ],
            [
                'first_name' => 'Evelyn',
                'last_name' => 'Morris',
                'company' => 'Avon Transport Group',
                'email' => 'evelyn.morris@avon-transport.test',
                'stage' => LeadStage::FormSent,
                'owner_id' => $admin->id,
                'tags' => ['hgv'],
                'next_action' => 'Follow up on form link',
                'next_action_due_at' => now()->subDays(3), // overdue
                'last_contacted_at' => now()->subDays(5),
            ],
            [
                'first_name' => 'Leo',
                'last_name' => 'Watson',
                'company' => 'Archived Freight Co',
                'email' => 'leo.watson@archived-freight.test',
                'stage' => LeadStage::New,
                'owner_id' => null,
                'tags' => [],
                'next_action' => null,
                'next_action_due_at' => null,
                'deleted_at' => now()->subDays(2), // archived (soft-deleted)
            ],
        ];

        foreach ($leads as $data) {
            $lead = Lead::withTrashed()->firstOrCreate(
                [
                    'campaign_id' => $campaign->id,
                    'email' => $data['email'],
                ],
                [
                    'first_name' => $data['first_name'],
                    'last_name' => $data['last_name'],
                    'name' => "{$data['first_name']} {$data['last_name']}",
                    'company' => $data['company'],
                    'phone' => '+44 7700 900123',
                    'industry' => 'Logistics & Recruitment',
                    'source' => 'ManyReach',
                    'owner_id' => $data['owner_id'],
                    'stage' => $data['stage'],
                    'tags' => $data['tags'],
                    'do_not_contact' => $data['do_not_contact'] ?? false,
                    'next_action' => $data['next_action'],
                    'next_action_due_at' => $data['next_action_due_at'],
                    'personal_form_token' => Str::random(40),
                    'last_contacted_at' => $data['last_contacted_at'] ?? null,
                    'deleted_at' => $data['deleted_at'] ?? null,
                ]
            );

            if ($lead->wasRecentlyCreated) {
                Activity::query()->create([
                    'lead_id' => $lead->id,
                    'user_id' => $data['owner_id'] ?? $admin->id,
                    'type' => ActivityType::Note,
                    'body' => "Lead imported into Campaign 3A for {$lead->company}.",
                    'next_action' => $lead->next_action,
                    'next_action_due_at' => $lead->next_action_due_at,
                    'is_overdue_snapshot' => false,
                ]);

                if ($data['stage'] !== LeadStage::New) {
                    Activity::query()->create([
                        'lead_id' => $lead->id,
                        'user_id' => $data['owner_id'] ?? $admin->id,
                        'type' => ActivityType::StageChange,
                        'body' => "Stage moved from New to {$data['stage']->label()}.",
                        'next_action' => $lead->next_action,
                        'next_action_due_at' => $lead->next_action_due_at,
                        'is_overdue_snapshot' => $lead->next_action_due_at?->isPast() ?? false,
                        'meta' => [
                            'from' => LeadStage::New->value,
                            'to' => $data['stage']->value,
                        ],
                    ]);
                }
            }
        }
    }
}
