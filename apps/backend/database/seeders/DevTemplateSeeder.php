<?php

namespace Database\Seeders;

use App\Enums\LeadStage;
use App\Models\Template;
use App\Models\User;
use Illuminate\Database\Seeder;

class DevTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->where('email', 'shahzad@sourcerade.test')->firstOrFail();

        $templates = [
            LeadStage::New->value => [
                'name' => 'Initial Outreach',
                'subject' => 'Candidate sourcing for {{company}}',
                'body' => "Hi {{first_name}},\n\nReaching out regarding upcoming staffing needs at {{company}}. Let me know if you are open to a quick chat.\n\nBest,\nSourcerade",
            ],
            LeadStage::Contacted->value => [
                'name' => 'First Follow-up',
                'subject' => 'Following up - {{company}}',
                'body' => "Hi {{first_name}},\n\nJust following up on my earlier note for {{company}}. Happy to share how we can help.\n\nBest,\nSourcerade",
            ],
            LeadStage::Replied->value => [
                'name' => 'Send Personal Form Link',
                'subject' => 'Your role details form - {{company}}',
                'body' => "Hi {{first_name}},\n\nThanks for replying, {{lead_name}}. Please share your role details for {{company}} using your personal link:\n{{form_link}}\n\nBest,\nSourcerade",
            ],
            LeadStage::FormSent->value => [
                'name' => 'Form Reminder',
                'subject' => 'Quick reminder: role form for {{company}}',
                'body' => "Hi {{first_name}},\n\nJust a quick reminder to complete the short role form for {{company}} here:\n{{form_link}}\n\nBest,\nSourcerade",
            ],
            LeadStage::FormFilled->value => [
                'name' => 'Form Received & Next Steps',
                'subject' => 'We received your role details - {{company}}',
                'body' => "Hi {{first_name}},\n\nThanks for submitting the form for {{company}}. We are reviewing the requirements and will follow up shortly.\n\nBest,\nSourcerade",
            ],
            LeadStage::DepositPaid->value => [
                'name' => 'Sourcing Kickoff',
                'subject' => 'Starting candidate sourcing for {{company}}',
                'body' => "Hi {{first_name}},\n\nThank you, {{lead_name}}. We have confirmed everything for {{company}} and are starting sourcing now.\n\nBest,\nSourcerade",
            ],
            LeadStage::Sourcing->value => [
                'name' => 'Sourcing Progress Update',
                'subject' => 'Sourcing update for {{company}}',
                'body' => "Hi {{first_name}},\n\nQuick update on {{company}}: our team is actively screening candidates and will share profiles soon.\n\nBest,\nSourcerade",
            ],
            LeadStage::CvsDelivered->value => [
                'name' => 'CV Shortlist Delivered',
                'subject' => 'Pre-screened CVs ready for {{company}}',
                'body' => "Hi {{first_name}},\n\nWe have delivered the pre-screened CVs for {{company}}. Please let us know which candidates you would like to interview.\n\nBest,\nSourcerade",
            ],
            LeadStage::Pilot->value => [
                'name' => 'Pilot Check-in',
                'subject' => 'Pilot check-in - {{company}}',
                'body' => "Hi {{first_name}},\n\nChecking in on how the pilot candidates are performing at {{company}}.\n\nBest,\nSourcerade",
            ],
            LeadStage::Won->value => [
                'name' => 'Welcome & Onboarding',
                'subject' => 'Next roles for {{company}}',
                'body' => "Hi {{first_name}},\n\nGreat working with {{company}}. Whenever you have another role, you can submit it here: {{form_link}}\n\nBest,\nSourcerade",
            ],
            LeadStage::Lost->value => [
                'name' => 'Close-out Confirmation',
                'subject' => 'Closing the loop - {{company}}',
                'body' => "Hi {{first_name}},\n\nThanks for your time, {{lead_name}}. We will close this out for now and wish {{company}} all the best.\n\nBest,\nSourcerade",
            ],
            LeadStage::Nurture->value => [
                'name' => 'Quarterly Check-in',
                'subject' => 'Checking in with {{company}}',
                'body' => "Hi {{first_name}},\n\nHope things are going well at {{company}}. If hiring picks up, your form link is always ready: {{form_link}}\n\nBest,\nSourcerade",
            ],
        ];

        foreach ($templates as $stage => $tpl) {
            Template::query()->firstOrCreate(
                [
                    'stage' => $stage,
                    'name' => $tpl['name'],
                ],
                [
                    'subject' => $tpl['subject'],
                    'body' => $tpl['body'],
                    'is_active' => true,
                    'created_by' => $admin->id,
                ]
            );
        }
    }
}
