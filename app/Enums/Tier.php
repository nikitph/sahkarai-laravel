<?php

namespace App\Enums;

/**
 * Paid plan levels. Their product entitlements belonged to the retired
 * circulars product and will be redefined with the new domain; billing still
 * sells, renews and downgrades these tiers.
 */
enum Tier: string
{
    case Free = 'free';
    case Tier1 = 'tier_1';
    case Tier2 = 'tier_2';
    case Tier3 = 'tier_3';

    public function rank(): int
    {
        return match ($this) {
            self::Free => 0,
            self::Tier1 => 1,
            self::Tier2 => 2,
            self::Tier3 => 3,
        };
    }
}
