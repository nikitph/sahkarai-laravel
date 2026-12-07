<?php

namespace App\Policies;

use App\Models\ResourceFile;
use App\Models\User;
use Illuminate\Auth\Access\Response;

class ResourceFilePolicy
{
    public function viewAny(?User $user): bool
    {
        return true;
    }

    /** Drafts do not exist for anyone but admins. */
    public function download(?User $user, ResourceFile $resource): Response
    {
        return $resource->isPublished() || $user?->isAdmin()
            ? Response::allow()
            : Response::denyAsNotFound();
    }

    public function manage(User $user): bool
    {
        return $user->isAdmin();
    }
}
