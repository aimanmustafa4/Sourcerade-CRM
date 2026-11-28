<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call(SettingsSeeder::class);

        if (app()->environment(['local', 'testing'])) {
            $this->call([
                DevUserSeeder::class,
                CampaignSeeder::class,
                DevLeadSeeder::class,
                DevReplySeeder::class,
                DevFormSubmissionSeeder::class,
                DevTemplateSeeder::class,
            ]);
        }
    }
}
