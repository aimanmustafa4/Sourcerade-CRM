<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('campaigns')->restrictOnDelete();
            $table->string('first_name', 255)->nullable();
            $table->string('last_name', 255)->nullable();
            $table->string('name', 255);
            $table->string('company', 255);
            $table->string('email', 255);
            $table->string('phone', 50)->nullable();
            $table->string('website', 255)->nullable();
            $table->string('industry', 100)->nullable();
            $table->string('source', 100)->nullable();
            $table->foreignId('owner_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('stage', 30)->default('new');
            $table->decimal('value', 12, 2)->nullable();
            $table->jsonb('tags')->default(DB::raw("'[]'::jsonb"));
            $table->boolean('do_not_contact')->default(false);
            $table->string('next_action', 500)->nullable();
            $table->timestampTz('next_action_due_at')->nullable();
            $table->string('personal_form_token', 64);
            $table->timestampTz('last_contacted_at')->nullable();
            $table->softDeletesTz();
            $table->timestampsTz();

            $table->unique('personal_form_token', 'leads_personal_form_token_unique');
            $table->unique(['id', 'campaign_id'], 'leads_id_campaign_unique');
        });

        DB::statement("ALTER TABLE leads ADD CONSTRAINT leads_stage_check CHECK (stage IN ('new', 'contacted', 'replied', 'form_sent', 'form_filled', 'deposit_paid', 'sourcing', 'cvs_delivered', 'pilot', 'won', 'lost', 'nurture'))");
        DB::statement("ALTER TABLE leads ADD CONSTRAINT leads_tags_is_array CHECK (jsonb_typeof(tags) = 'array')");
        DB::statement('ALTER TABLE leads ADD CONSTRAINT leads_value_non_negative CHECK (value IS NULL OR value >= 0)');
        DB::statement("ALTER TABLE leads ADD CONSTRAINT leads_active_requires_next_action CHECK (stage IN ('won', 'lost', 'nurture') OR deleted_at IS NOT NULL OR (next_action IS NOT NULL AND next_action_due_at IS NOT NULL))");

        DB::statement('CREATE UNIQUE INDEX leads_campaign_email_unique ON leads (campaign_id, lower(email)) WHERE deleted_at IS NULL');
        DB::statement('CREATE INDEX leads_email_idx ON leads (lower(email))');
        DB::statement('CREATE INDEX leads_campaign_stage_idx ON leads (campaign_id, stage)');
        DB::statement('CREATE INDEX leads_owner_idx ON leads (owner_id)');
        DB::statement('CREATE INDEX leads_tags_gin_idx ON leads USING gin (tags)');
        DB::statement('CREATE INDEX leads_do_not_contact_idx ON leads (do_not_contact) WHERE do_not_contact');
        DB::statement("CREATE INDEX leads_overdue_scan_idx ON leads (next_action_due_at) WHERE deleted_at IS NULL AND stage NOT IN ('won', 'lost', 'nurture')");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('leads');
    }
};
