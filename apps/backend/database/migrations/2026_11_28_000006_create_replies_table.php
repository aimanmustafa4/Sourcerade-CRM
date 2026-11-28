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
        Schema::create('replies', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('lead_id');
            $table->unsignedBigInteger('campaign_id');
            $table->string('channel', 20)->default('email');
            $table->string('subject', 255)->nullable();
            $table->text('body')->nullable();
            $table->string('classification', 20);
            $table->timestampTz('received_at');
            $table->foreignId('acknowledged_by')->nullable()->constrained('users')->restrictOnDelete();
            $table->timestampTz('acknowledged_at')->nullable();
            $table->timestampTz('first_action_at')->nullable();
            $table->timestampTz('chase_sent_at')->nullable();
            $table->timestampTz('escalated_at')->nullable();
            $table->timestampsTz();
        });

        DB::statement('ALTER TABLE replies ADD CONSTRAINT replies_lead_campaign_fk FOREIGN KEY (lead_id, campaign_id) REFERENCES leads (id, campaign_id) ON DELETE RESTRICT');
        DB::statement("ALTER TABLE replies ADD CONSTRAINT replies_channel_check CHECK (channel IN ('email'))");
        DB::statement("ALTER TABLE replies ADD CONSTRAINT replies_classification_check CHECK (classification IN ('interested', 'question', 'not_interested', 'out_of_office', 'bounce'))");
        DB::statement('ALTER TABLE replies ADD CONSTRAINT replies_ack_pair_check CHECK ((acknowledged_by IS NULL) = (acknowledged_at IS NULL))');

        DB::statement('CREATE INDEX replies_lead_idx ON replies (lead_id)');
        DB::statement('CREATE INDEX replies_campaign_received_idx ON replies (campaign_id, received_at DESC)');
        DB::statement('CREATE INDEX replies_classification_idx ON replies (classification)');
        DB::statement("CREATE INDEX replies_pending_ack_idx ON replies (received_at) WHERE acknowledged_at IS NULL AND classification NOT IN ('out_of_office', 'bounce')");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('replies');
    }
};
