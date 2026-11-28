<?php

namespace Database\Seeders;

use App\Models\Setting;
use Illuminate\Database\Seeder;

class SettingsSeeder extends Seeder
{
    /**
     * Seed the four baseline settings keys without overwriting existing values.
     */
    public function run(): void
    {
        $defaults = [
            'notification_email' => 'shahzad.ai.assistant@gmail.com',
            'form_url' => 'https://sourcerade.com/apply',
            'wise_link' => null,
            'smtp_from_address' => null,
        ];

        foreach ($defaults as $key => $value) {
            Setting::query()->firstOrCreate(
                ['key' => $key],
                ['value' => $value]
            );
        }
    }
}
