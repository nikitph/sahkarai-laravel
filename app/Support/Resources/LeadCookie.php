<?php

namespace App\Support\Resources;

use App\Models\ResourceLead;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cookie;

/**
 * Remembers which lead a browser belongs to, so downloads skip the form for
 * 30 days. The value is the lead ID inside Laravel's encrypted cookie, so a
 * visitor cannot forge someone else's identity.
 */
class LeadCookie
{
    public const NAME = 'sahkar_resource_lead';

    public const MINUTES = 60 * 24 * 30;

    public function resolve(Request $request): ?ResourceLead
    {
        $id = $request->cookie(self::NAME);

        return is_string($id) && ctype_digit($id) ? ResourceLead::query()->find((int) $id) : null;
    }

    public function remember(ResourceLead $lead): void
    {
        Cookie::queue(Cookie::make(self::NAME, (string) $lead->getKey(), self::MINUTES, null, null, null, true, false, 'lax'));
    }

    public function forget(): void
    {
        Cookie::expire(self::NAME);
    }
}
