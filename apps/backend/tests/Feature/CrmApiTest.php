<?php

namespace Tests\Feature;

use App\Enums\ActivityType;
use App\Enums\LeadStage;
use App\Enums\ReplyClassification;
use App\Models\Campaign;
use App\Models\FormSubmission;
use App\Models\Lead;
use App\Models\Reply;
use App\Models\Setting;
use App\Models\Template;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class CrmApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_unauthenticated_requests_are_rejected(): void
    {
        $this->getJson('/api/v1/dashboard')->assertStatus(401);
        $this->getJson('/api/v1/leads')->assertStatus(401);
        $this->getJson('/api/v1/campaigns')->assertStatus(401);
        $this->getJson('/api/v1/settings')->assertStatus(401);
    }

    public function test_inactive_user_cannot_login_or_access_crm_routes(): void
    {
        $inactive = User::factory()->inactive()->create([
            'password' => Hash::make('password'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $inactive->email,
            'password' => 'password',
        ])->assertStatus(422);

        Sanctum::actingAs($inactive);
        $this->getJson('/api/v1/dashboard')->assertStatus(403);
        $this->getJson('/api/v1/leads')->assertStatus(403);
    }

    public function test_admin_and_operator_authorization_for_campaigns_and_settings(): void
    {
        $admin = User::factory()->admin()->create();
        $operator = User::factory()->operator()->create();

        Sanctum::actingAs($operator);
        $this->postJson('/api/v1/campaigns', ['name' => 'Op Campaign'])->assertStatus(403);
        $this->getJson('/api/v1/settings')->assertStatus(403);
        $this->patchJson('/api/v1/settings', ['wise_link' => 'https://wise.com/pay/test'])->assertStatus(403);

        Sanctum::actingAs($admin);
        $this->postJson('/api/v1/campaigns', ['name' => 'Admin Campaign'])
            ->assertStatus(201)
            ->assertJsonPath('data.name', 'Admin Campaign');

        Setting::query()->create(['key' => 'notification_email', 'value' => 'test@example.test']);
        $this->getJson('/api/v1/settings')
            ->assertStatus(200)
            ->assertJsonPath('settings.notification_email', 'test@example.test');
        $this->patchJson('/api/v1/settings', ['wise_link' => 'https://wise.com/pay/test'])
            ->assertStatus(200)
            ->assertJsonPath('settings.wise_link', 'https://wise.com/pay/test');
    }

    public function test_dashboard_returns_real_database_metrics(): void
    {
        $admin = User::factory()->admin()->create();
        $campaign = Campaign::factory()->create(['created_by' => $admin->id]);
        Lead::factory()->inStage(LeadStage::New)->create(['campaign_id' => $campaign->id]);
        Lead::factory()->overdue()->create(['campaign_id' => $campaign->id]);
        Lead::factory()->closed(LeadStage::Won)->create(['campaign_id' => $campaign->id]);

        Sanctum::actingAs($admin);

        $this->getJson('/api/v1/dashboard')
            ->assertStatus(200)
            ->assertJsonPath('kpis.total_leads', 3)
            ->assertJsonPath('kpis.active_leads', 2)
            ->assertJsonPath('kpis.active_campaigns', 1)
            ->assertJsonPath('kpis.pending_follow_ups', 1)
            ->assertJsonPath('kpis.converted_leads', 1);
    }

    public function test_lead_crud_stage_change_activity_and_soft_delete(): void
    {
        $operator = User::factory()->operator()->create();
        $campaign = Campaign::factory()->create(['created_by' => $operator->id]);
        Sanctum::actingAs($operator);

        // Active lead without next_action fails validation
        $this->postJson('/api/v1/leads', [
            'campaign_id' => $campaign->id,
            'name' => 'Test Lead',
            'company' => 'Test Haulage',
            'email' => 'lead@example.test',
            'stage' => 'new',
        ])->assertStatus(422)->assertJsonValidationErrors(['next_action', 'next_action_due_at']);

        // Create valid lead
        $created = $this->postJson('/api/v1/leads', [
            'campaign_id' => $campaign->id,
            'name' => 'Test Lead',
            'company' => 'Test Haulage',
            'email' => 'lead@example.test',
            'stage' => 'new',
            'next_action' => 'Send intro email',
            'next_action_due_at' => now()->addDay()->toISOString(),
        ])->assertStatus(201);

        $leadId = $created->json('data.id');

        // Move stage and verify stage_change activity is recorded
        $this->patchJson("/api/v1/leads/{$leadId}", [
            'stage' => 'contacted',
            'next_action' => 'Follow up',
            'next_action_due_at' => now()->addDays(2)->toISOString(),
        ])->assertStatus(200)->assertJsonPath('data.stage', 'contacted');

        $this->assertDatabaseHas('activities', [
            'lead_id' => $leadId,
            'type' => ActivityType::StageChange->value,
        ]);

        // Soft delete
        $this->deleteJson("/api/v1/leads/{$leadId}")->assertStatus(200);
        $this->assertSoftDeleted('leads', ['id' => $leadId]);
    }

    public function test_reply_logging_classification_and_acknowledgement(): void
    {
        $operator = User::factory()->operator()->create();
        $lead = Lead::factory()->create();
        Sanctum::actingAs($operator);

        $reply = $this->postJson('/api/v1/replies', [
            'lead_id' => $lead->id,
            'subject' => 'Re: Drivers needed',
            'body' => 'Please send the form.',
            'classification' => ReplyClassification::Interested->value,
        ])->assertStatus(201);

        $replyId = $reply->json('data.id');

        $this->postJson("/api/v1/replies/{$replyId}/acknowledge")
            ->assertStatus(200)
            ->assertJsonPath('data.acknowledged_by', $operator->id);

        $this->patchJson("/api/v1/replies/{$replyId}", [
            'classification' => ReplyClassification::Question->value,
        ])->assertStatus(200)->assertJsonPath('data.classification', 'question');
    }

    public function test_public_form_submission_and_admin_update(): void
    {
        $lead = Lead::factory()->inStage(LeadStage::FormSent)->create();

        $this->getJson("/api/v1/public/form/{$lead->personal_form_token}")
            ->assertStatus(200)
            ->assertJsonPath('lead.email', $lead->email);

        // Invalid must_haves (> 5) rejected
        $this->postJson("/api/v1/public/form/{$lead->personal_form_token}", [
            'email' => $lead->email,
            'role' => 'HGV Class 1 Driver',
            'headcount' => 2,
            'location' => 'Birmingham B1',
            'must_haves' => ['1', '2', '3', '4', '5', '6'],
        ])->assertStatus(422)->assertJsonValidationErrors(['must_haves']);

        // Valid submit moves lead to form_filled
        $res = $this->postJson("/api/v1/public/form/{$lead->personal_form_token}", [
            'email' => $lead->email,
            'role' => 'HGV Class 1 Driver',
            'headcount' => 2,
            'location' => 'Birmingham B1',
            'must_haves' => ['CPC card', 'Tacho card'],
            'whatsapp' => '+447700900111',
            'whatsapp_consent' => true,
        ])->assertStatus(201);

        $this->assertDatabaseHas('leads', [
            'id' => $lead->id,
            'stage' => LeadStage::FormFilled->value,
        ]);

        $submissionId = $res->json('data.id');
        $operator = User::factory()->operator()->create();
        Sanctum::actingAs($operator);

        $this->patchJson("/api/v1/form-submissions/{$submissionId}", [
            'deposit_status' => 'paid',
            'deposit_amount' => 20.00,
            'cvs_sourced' => 5,
        ])->assertStatus(200)->assertJsonPath('data.deposit_status', 'paid');
    }

    public function test_template_crud_and_placeholder_validation_and_profile_update(): void
    {
        $operator = User::factory()->operator()->create(['password' => Hash::make('oldpass123')]);
        $lead = Lead::factory()->create();
        Sanctum::actingAs($operator);

        // Invalid placeholder rejected
        $this->postJson('/api/v1/templates', [
            'name' => 'Bad Template',
            'stage' => 'new',
            'subject' => 'Hi {{first_name}}',
            'body' => 'Price is {{unknown_var}}',
        ])->assertStatus(422)->assertJsonValidationErrors(['body']);

        // Valid template + render
        $tpl = $this->postJson('/api/v1/templates', [
            'name' => 'Intro',
            'stage' => 'new',
            'subject' => 'Hello {{company}}',
            'body' => 'Hi {{first_name}}, link: {{form_link}}',
        ])->assertStatus(201);

        $tplId = $tpl->json('data.id');
        $this->getJson("/api/v1/templates/{$tplId}/render/{$lead->id}")
            ->assertStatus(200)
            ->assertJsonPath('subject', "Hello {$lead->company}");

        // Profile update & password change
        $this->patchJson('/api/v1/profile', ['name' => 'Updated Name'])
            ->assertStatus(200)
            ->assertJsonPath('user.name', 'Updated Name');

        $this->patchJson('/api/v1/profile/password', [
            'current_password' => 'oldpass123',
            'password' => 'newpass123',
            'password_confirmation' => 'newpass123',
        ])->assertStatus(200);
    }
}
