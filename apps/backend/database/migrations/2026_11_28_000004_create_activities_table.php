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
        Schema::create('activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained('leads')->restrictOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('type', 20);
            $table->text('body');
            $table->string('next_action', 500)->nullable();
            $table->timestampTz('next_action_due_at')->nullable();
            $table->boolean('is_overdue_snapshot')->default(false);
            $table->jsonb('meta')->nullable();
            $table->timestampsTz();
        });

        DB::statement("ALTER TABLE activities ADD CONSTRAINT activities_type_check CHECK (type IN ('note', 'stage_change', 'email', 'call', 'task', 'system'))");
        DB::statement('CREATE INDEX activities_lead_timeline_idx ON activities (lead_id, created_at DESC)');
        DB::statement('CREATE INDEX activities_type_idx ON activities (type)');
        DB::statement("CREATE INDEX activities_system_event_idx ON activities (lead_id, (meta ->> 'event')) WHERE type = 'system'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('activities');
    }
};
