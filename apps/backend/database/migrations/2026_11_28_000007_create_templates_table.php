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
        Schema::create('templates', function (Blueprint $table) {
            $table->id();
            $table->string('name', 255);
            $table->string('stage', 30);
            $table->string('subject', 255);
            $table->text('body');
            $table->boolean('is_active')->default(true);
            $table->foreignId('created_by')->constrained('users')->restrictOnDelete();
            $table->timestampsTz();
        });

        DB::statement("ALTER TABLE templates ADD CONSTRAINT templates_stage_check CHECK (stage IN ('new', 'contacted', 'replied', 'form_sent', 'form_filled', 'deposit_paid', 'sourcing', 'cvs_delivered', 'pilot', 'won', 'lost', 'nurture'))");
        DB::statement('CREATE INDEX templates_stage_active_idx ON templates (stage, is_active)');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('templates');
    }
};
