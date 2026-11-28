<?php

namespace Database\Seeders;

use App\Enums\CampaignStatus;
use App\Models\Campaign;
use App\Models\User;
use Illuminate\Database\Seeder;

class CampaignSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->where('email', 'shahzad@sourcerade.test')->firstOrFail();

        Campaign::query()->firstOrCreate(
            ['source' => 'ManyReach', 'external_ref' => '130095'],
            [
                'name' => 'Campaign 3A',
                'status' => CampaignStatus::Active,
                'created_by' => $admin->id,
            ]
        );
    }
}
