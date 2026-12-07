<?php

namespace App\Actions\Billing;

use App\Enums\OrganizationSeatStatus;
use App\Enums\Tier;
use App\Models\Organization;
use App\Models\OrganizationSeat;
use App\Models\Subscription;
use App\Support\Tenancy\TenantContext;

class ApplyOrganizationSubscriptionEntitlements
{
    public function activate(Subscription $subscription): void
    {
        $organization = $subscription->organization()->with('owner')->firstOrFail();
        $this->withinOrganization($organization, function () use ($subscription, $organization): void {
            OrganizationSeat::query()->updateOrCreate(
                ['organization_id' => $organization->getKey(), 'user_id' => $organization->owner_id],
                [
                    'assigned_by' => $subscription->purchaser_user_id,
                    'status' => OrganizationSeatStatus::Active,
                    'activated_at' => now(),
                    'revoked_at' => null,
                ],
            );

            OrganizationSeat::query()
                ->where('status', OrganizationSeatStatus::Active)
                ->with('user')
                ->each(fn (OrganizationSeat $seat) => $seat->user?->update(['tier' => $subscription->tier]));
        });
    }

    public function deactivate(Subscription $subscription): void
    {
        $organization = $subscription->organization()->firstOrFail();
        $this->withinOrganization($organization, function (): void {
            OrganizationSeat::query()
                ->where('status', OrganizationSeatStatus::Active)
                ->with('user')
                ->each(function (OrganizationSeat $seat): void {
                    $seat->user?->update(['tier' => Tier::Free]);
                    $seat->update(['status' => OrganizationSeatStatus::Revoked, 'revoked_at' => now()]);
                });
        });
    }

    private function withinOrganization(Organization $organization, callable $callback): void
    {
        $context = app(TenantContext::class);
        $previous = $context->check() ? $context->organization() : null;
        $context->set($organization);

        try {
            $callback();
        } finally {
            $previous ? $context->set($previous) : $context->clear();
        }
    }
}
