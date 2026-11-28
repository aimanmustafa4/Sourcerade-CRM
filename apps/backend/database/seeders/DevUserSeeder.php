<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DevUserSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->firstOrCreate(
            ['email' => 'shahzad@sourcerade.test'],
            [
                'name' => 'Shahzad Farooq',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'role' => UserRole::Admin,
                'is_active' => true,
            ]
        );

        User::query()->firstOrCreate(
            ['email' => 'aiman@sourcerade.test'],
            [
                'name' => 'Aiman Mustafa',
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
                'role' => UserRole::Operator,
                'is_active' => true,
            ]
        );
    }
}
