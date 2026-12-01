<?php

namespace App\Policies;

use App\Enums\UserRole;
use App\Models\Campaign;
use App\Models\User;

class CampaignPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->is_active;
    }

    public function view(User $user, Campaign $campaign): bool
    {
        return $user->is_active;
    }

    public function create(User $user): bool
    {
        return $user->is_active && $user->role === UserRole::Admin;
    }

    public function update(User $user, Campaign $campaign): bool
    {
        return $user->is_active && $user->role === UserRole::Admin;
    }

    public function delete(User $user, Campaign $campaign): bool
    {
        return $user->is_active && $user->role === UserRole::Admin;
    }
}
