<?php

namespace App\Policies;

use App\Models\User;

class ResourceLeadPolicy
{
    /** Any visitor may leave their details to unlock downloads. */
    public function create(?User $user): bool
    {
        return true;
    }

    /** Lead details are personal data: SaaS admins only. */
    public function viewAny(User $user): bool
    {
        return $user->isAdmin();
    }
}
