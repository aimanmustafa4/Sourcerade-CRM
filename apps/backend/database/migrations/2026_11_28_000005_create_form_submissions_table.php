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
        Schema::create('form_submissions', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('lead_id');
            $table->unsignedBigInteger('campaign_id');
            $table->string('email', 255);
            $table->string('role', 255);
            $table->integer('headcount');
            $table->string('location', 255);
            $table->date('start_date')->nullable();
            $table->string('shift', 255)->nullable();
            $table->string('pay_band', 100)->nullable();
            $table->jsonb('must_haves')->default(DB::raw("'[]'::jsonb"));
            $table->string('whatsapp', 50)->nullable();
            $table->boolean('whatsapp_consent')->default(false);
            $table->string('deposit_status', 20)->default('not_requested');
            $table->decimal('deposit_amount', 8, 2)->nullable();
            $table->integer('cvs_required')->default(10);
            $table->integer('cvs_sourced')->default(0);
            $table->integer('cvs_delivered')->default(0);
            $table->timestampTz('submitted_at')->useCurrent();
            $table->timestampsTz();
        });

        DB::statement('ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_lead_campaign_fk FOREIGN KEY (lead_id, campaign_id) REFERENCES leads (id, campaign_id) ON DELETE RESTRICT');
        DB::statement('ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_headcount_check CHECK (headcount > 0)');
        DB::statement("ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_must_haves_check CHECK (jsonb_typeof(must_haves) = 'array' AND jsonb_array_length(must_haves) <= 5)");
        DB::statement("ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_deposit_status_check CHECK (deposit_status IN ('not_requested', 'requested', 'paid'))");
        DB::statement('ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_deposit_amount_check CHECK (deposit_amount IS NULL OR deposit_amount >= 0)');
        DB::statement("ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_deposit_amount_required CHECK (deposit_status = 'not_requested' OR deposit_amount IS NOT NULL)");
        DB::statement('ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_whatsapp_consent_check CHECK (whatsapp_consent = false OR whatsapp IS NOT NULL)');
        DB::statement('ALTER TABLE form_submissions ADD CONSTRAINT form_submissions_cv_counts_check CHECK (cvs_required >= 0 AND cvs_sourced >= 0 AND cvs_delivered >= 0)');

        DB::statement('CREATE INDEX form_submissions_lead_idx ON form_submissions (lead_id)');
        DB::statement('CREATE INDEX form_submissions_campaign_idx ON form_submissions (campaign_id, submitted_at DESC)');
        DB::statement('CREATE INDEX form_submissions_deposit_idx ON form_submissions (deposit_status)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('form_submissions');
    }
};
