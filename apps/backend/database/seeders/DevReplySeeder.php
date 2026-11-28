<?php

namespace Database\Seeders;

use App\Enums\ReplyChannel;
use App\Enums\ReplyClassification;
use App\Models\Lead;
use App\Models\Reply;
use App\Models\User;
use Illuminate\Database\Seeder;

class DevReplySeeder extends Seeder
{
    public function run(): void
    {
        if (Reply::query()->exists()) {
            return;
        }

        $operator = User::query()->where('email', 'aiman@sourcerade.test')->firstOrFail();

        $liam = Lead::query()->where('email', 'liam.carter@thames-logistics.test')->firstOrFail();
        $amelia = Lead::query()->where('email', 'amelia.ward@northern-fleet.test')->firstOrFail();
        $george = Lead::query()->where('email', 'george.turner@pennine-dist.test')->firstOrFail();
        $charlotte = Lead::query()->where('email', 'charlotte.hughes@apex-warehouse.test')->firstOrFail();
        $oliver = Lead::query()->where('email', 'oliver.bennett@midlands-haulage.test')->firstOrFail();
        $noah = Lead::query()->where('email', 'noah.phillips@kent-freight.test')->firstOrFail();

        $replies = [
            // 1. Fresh unacknowledged (received minutes ago)
            [
                'lead' => $liam,
                'subject' => 'Re: HGV driver sourcing for Thames Valley',
                'body' => 'Hi, yes we are looking for Class 1 drivers next month. Can you send the form?',
                'classification' => ReplyClassification::Interested,
                'received_at' => now()->subMinutes(10),
            ],
            // 2. Unacknowledged for several hours with chase_sent_at set
            [
                'lead' => $charlotte,
                'subject' => 'Re: Warehouse staff support',
                'body' => 'How does the 14-working-day guarantee work for night shift warehouse operatives?',
                'classification' => ReplyClassification::Question,
                'received_at' => now()->subHours(3),
                'chase_sent_at' => now()->subHour(),
            ],
            // 3. Unacknowledged for over a day with chase and escalation set
            [
                'lead' => $oliver,
                'subject' => 'Re: Midlands Haulage driver requirements',
                'body' => 'Interested in discussing 4 HGV Class 1 roles in Birmingham.',
                'classification' => ReplyClassification::Interested,
                'received_at' => now()->subDay(),
                'chase_sent_at' => now()->subHours(22),
                'escalated_at' => now()->subHours(20),
            ],
            // 4. Acknowledged with first_action_at
            [
                'lead' => $amelia,
                'subject' => 'Re: Northern Fleet Recruitment',
                'body' => 'Please send over the application link so I can fill in the role details.',
                'classification' => ReplyClassification::Interested,
                'received_at' => now()->subHours(6),
                'acknowledged_by' => $operator->id,
                'acknowledged_at' => now()->subHours(5),
                'first_action_at' => now()->subHours(4),
            ],
            // 5. Out of office
            [
                'lead' => $george,
                'subject' => 'Automatic reply: Out of Office',
                'body' => 'I am currently out of the office until Monday with limited email access.',
                'classification' => ReplyClassification::OutOfOffice,
                'received_at' => now()->subHours(2),
            ],
            // 6. Bounce
            [
                'lead' => $noah,
                'subject' => 'Mail delivery failed: returning message to sender',
                'body' => '550 5.1.1 User unknown in virtual alias table.',
                'classification' => ReplyClassification::Bounce,
                'received_at' => now()->subHours(4),
            ],
        ];

        foreach ($replies as $item) {
            /** @var Lead $lead */
            $lead = $item['lead'];

            Reply::query()->create([
                'lead_id' => $lead->id,
                'campaign_id' => $lead->campaign_id,
                'channel' => ReplyChannel::Email,
                'subject' => $item['subject'],
                'body' => $item['body'],
                'classification' => $item['classification'],
                'received_at' => $item['received_at'],
                'acknowledged_by' => $item['acknowledged_by'] ?? null,
                'acknowledged_at' => $item['acknowledged_at'] ?? null,
                'first_action_at' => $item['first_action_at'] ?? null,
                'chase_sent_at' => $item['chase_sent_at'] ?? null,
                'escalated_at' => $item['escalated_at'] ?? null,
            ]);
        }
    }
}
