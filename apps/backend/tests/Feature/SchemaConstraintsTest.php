<?php

namespace Tests\Feature;

use App\Enums\LeadStage;
use App\Enums\ReplyClassification;
use App\Models\Activity;
use App\Models\Campaign;
use App\Models\FormSubmission;
use App\Models\Lead;
use App\Models\Reply;
use App\Models\Template;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Tests\TestCase;

#[Group('pgsql')]
class SchemaConstraintsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        $_ENV['DB_CONNECTION'] = 'pgsql_testing';
        $_SERVER['DB_CONNECTION'] = 'pgsql_testing';
        unset($_ENV['DB_DATABASE'], $_SERVER['DB_DATABASE']);

        parent::setUp();
    }

    public function test_active_lead_requires_next_action_and_closed_or_archived_does_not(): void
    {
        $campaign = Campaign::factory()->create();

        // Active lead without next_action is rejected
        $this->expectException(QueryException::class);
        Lead::factory()->create([
            'campaign_id' => $campaign->id,
            'stage' => LeadStage::New,
            'next_action' => null,
            'next_action_due_at' => null,
        ]);
    }

    public function test_closed_and_archived_leads_are_accepted_without_next_action(): void
    {
        $campaign = Campaign::factory()->create();

        foreach ([LeadStage::Won, LeadStage::Lost, LeadStage::Nurture] as $stage) {
            $lead = Lead::factory()->closed($stage)->create(['campaign_id' => $campaign->id]);
            $this->assertNull($lead->next_action);
        }

        $archived = Lead::factory()->archived()->create([
            'campaign_id' => $campaign->id,
            'stage' => LeadStage::New,
            'next_action' => null,
            'next_action_due_at' => null,
        ]);

        $this->assertSoftDeleted($archived);
    }

    public function test_email_uniqueness_per_campaign_case_insensitive_and_soft_delete(): void
    {
        $campaign1 = Campaign::factory()->create();
        $campaign2 = Campaign::factory()->create();

        $lead1 = Lead::factory()->create([
            'campaign_id' => $campaign1->id,
            'email' => 'Prospect@Example.Test',
        ]);

        // Same email in another campaign is accepted
        $lead2 = Lead::factory()->create([
            'campaign_id' => $campaign2->id,
            'email' => 'prospect@example.test',
        ]);
        $this->assertNotSame($lead1->id, $lead2->id);

        // Same email (different case) twice in one campaign is rejected
        try {
            DB::table('leads')->insert([
                'campaign_id' => $campaign1->id,
                'name' => 'Duplicate Lead',
                'company' => 'Dup Co',
                'email' => 'PROSPECT@example.test',
                'stage' => 'new',
                'tags' => '[]',
                'do_not_contact' => false,
                'next_action' => 'Follow up',
                'next_action_due_at' => now()->addDay(),
                'personal_form_token' => str_repeat('a', 40),
            ]);
            $this->fail('Expected duplicate email in same campaign to be rejected.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        // Same email after first lead is soft-deleted is accepted
        $lead1->delete();
        $reimported = Lead::factory()->create([
            'campaign_id' => $campaign1->id,
            'email' => 'prospect@example.test',
        ]);
        $this->assertNotSame($lead1->id, $reimported->id);
    }

    public function test_duplicate_personal_form_token_is_rejected(): void
    {
        $campaign = Campaign::factory()->create();
        Lead::factory()->create([
            'campaign_id' => $campaign->id,
            'personal_form_token' => 'unique-token-1234567890',
        ]);

        $this->expectException(QueryException::class);
        Lead::factory()->create([
            'campaign_id' => $campaign->id,
            'personal_form_token' => 'unique-token-1234567890',
        ]);
    }

    public function test_reply_and_form_submission_reject_mismatched_campaign_id(): void
    {
        $campaign1 = Campaign::factory()->create();
        $campaign2 = Campaign::factory()->create();
        $lead = Lead::factory()->create(['campaign_id' => $campaign1->id]);

        try {
            Reply::factory()->create([
                'lead_id' => $lead->id,
                'campaign_id' => $campaign2->id,
            ]);
            $this->fail('Expected reply with mismatched campaign_id to be rejected.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        $this->expectException(QueryException::class);
        FormSubmission::factory()->create([
            'lead_id' => $lead->id,
            'campaign_id' => $campaign2->id,
        ]);
    }

    public function test_form_submission_constraints_reject_invalid_data(): void
    {
        $lead = Lead::factory()->create();

        // 6 must-haves rejected
        try {
            FormSubmission::factory()->for($lead)->create([
                'must_haves' => ['1', '2', '3', '4', '5', '6'],
            ]);
            $this->fail('Expected 6 must-haves to be rejected.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        // headcount = 0 rejected
        try {
            FormSubmission::factory()->for($lead)->create(['headcount' => 0]);
            $this->fail('Expected headcount = 0 to be rejected.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        // whatsapp_consent = true without whatsapp number rejected
        try {
            FormSubmission::factory()->for($lead)->create([
                'whatsapp' => null,
                'whatsapp_consent' => true,
            ]);
            $this->fail('Expected consent without whatsapp number to be rejected.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        // deposit_status = 'paid' without deposit_amount rejected
        $this->expectException(QueryException::class);
        FormSubmission::factory()->for($lead)->create([
            'deposit_status' => 'paid',
            'deposit_amount' => null,
        ]);
    }

    public function test_reply_acknowledgement_pair_constraint(): void
    {
        $user = User::factory()->create();
        $lead = Lead::factory()->create();

        // Only acknowledged_by set
        try {
            Reply::factory()->for($lead)->create([
                'acknowledged_by' => $user->id,
                'acknowledged_at' => null,
            ]);
            $this->fail('Expected reply with only acknowledged_by to be rejected.');
        } catch (QueryException) {
            $this->assertTrue(true);
        }

        // Only acknowledged_at set
        $this->expectException(QueryException::class);
        Reply::factory()->for($lead)->create([
            'acknowledged_by' => null,
            'acknowledged_at' => now(),
        ]);
    }

    public function test_invalid_enum_values_are_rejected(): void
    {
        $user = User::factory()->create();
        $campaign = Campaign::factory()->create(['created_by' => $user->id]);
        $lead = Lead::factory()->create(['campaign_id' => $campaign->id]);

        $cases = [
            fn () => DB::table('users')->where('id', $user->id)->update(['role' => 'superadmin']),
            fn () => DB::table('leads')->where('id', $lead->id)->update(['stage' => 'invalid_stage']),
            fn () => DB::table('activities')->insert([
                'lead_id' => $lead->id,
                'type' => 'invalid_type',
                'body' => 'test',
            ]),
            fn () => DB::table('replies')->insert([
                'lead_id' => $lead->id,
                'campaign_id' => $campaign->id,
                'classification' => 'spam',
                'received_at' => now(),
            ]),
            fn () => DB::table('form_submissions')->insert([
                'lead_id' => $lead->id,
                'campaign_id' => $campaign->id,
                'email' => $lead->email,
                'role' => 'Driver',
                'headcount' => 1,
                'location' => 'London',
                'deposit_status' => 'refunded',
            ]),
        ];

        foreach ($cases as $insert) {
            try {
                $insert();
                $this->fail('Expected invalid enum value to be rejected.');
            } catch (QueryException) {
                $this->assertTrue(true);
            }
        }
    }

    public function test_all_factories_and_states_create_valid_rows(): void
    {
        $admin = User::factory()->admin()->create();
        $operator = User::factory()->operator()->create();
        $inactive = User::factory()->inactive()->create();

        $campaign = Campaign::factory()->fromManyReach('999001')->create(['created_by' => $admin->id]);
        Campaign::factory()->paused()->create(['created_by' => $admin->id]);
        Campaign::factory()->completed()->create(['created_by' => $admin->id]);

        $activeLead = Lead::factory()->inStage(LeadStage::FormSent)->ownedBy($operator)->create(['campaign_id' => $campaign->id]);
        $overdueLead = Lead::factory()->overdue()->create(['campaign_id' => $campaign->id]);
        $closedLead = Lead::factory()->closed(LeadStage::Won)->create(['campaign_id' => $campaign->id]);
        $dncLead = Lead::factory()->doNotContact()->create(['campaign_id' => $campaign->id]);
        $archivedLead = Lead::factory()->archived()->create(['campaign_id' => $campaign->id]);

        Activity::factory()->note()->for($activeLead)->create();
        Activity::factory()->stageChange(LeadStage::New, LeadStage::FormSent)->for($activeLead)->create();
        Activity::factory()->email()->for($activeLead)->create();
        Activity::factory()->call()->for($activeLead)->create();
        Activity::factory()->task()->for($activeLead)->create();
        Activity::factory()->system('reply_logged', ['reply_id' => 1])->for($activeLead)->create();

        Reply::factory()->unacknowledged()->for($activeLead)->create();
        Reply::factory()->acknowledgedBy($operator)->classified(ReplyClassification::Question)->for($activeLead)->create();
        Reply::factory()->chased()->for($activeLead)->create();
        Reply::factory()->escalated()->for($activeLead)->create();

        FormSubmission::factory()->for($activeLead)->create();
        FormSubmission::factory()->depositRequested()->for($activeLead)->create();
        FormSubmission::factory()->depositPaid()->withWhatsapp()->for($activeLead)->create();

        Template::factory()->forStage(LeadStage::FormSent)->create(['created_by' => $admin->id]);
        Template::factory()->inactive()->create(['created_by' => $admin->id]);

        $this->assertFalse($inactive->is_active);
        $this->assertTrue($dncLead->do_not_contact);
        $this->assertSoftDeleted($archivedLead);
        $this->assertTrue($overdueLead->next_action_due_at->isPast());
        $this->assertNull($closedLead->next_action);
    }
}
