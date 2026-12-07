<?php

namespace App\Http\Controllers\Ops;

use App\Http\Controllers\Controller;
use App\Models\OpsAlert;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class OpsDashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        return Inertia::render('ops/dashboard', [
            'alerts' => OpsAlert::query()->whereNull('resolved_at')->latest()->limit(25)->get(),
            'users' => User::query()
                ->with('subscription:id,user_id,status')
                ->when($request->string('q')->toString(), function ($query, string $q): void {
                    $query->where(fn ($query) => $query->where('email', 'like', "%{$q}%")->orWhere('name', 'like', "%{$q}%"));
                })
                ->limit(20)
                ->get(['id', 'name', 'email', 'tier', 'role', 'created_at', 'updated_at'])
                ->map(fn (User $user): array => [
                    ...$user->only(['id', 'name', 'email', 'tier', 'role', 'created_at']),
                    'subscription_status' => $user->subscription?->status->value,
                    'last_activity' => $user->updated_at?->toISOString(),
                ]),
        ]);
    }
}
