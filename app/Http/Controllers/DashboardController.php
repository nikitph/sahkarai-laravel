<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response|RedirectResponse
    {
        $user = $request->user();
        if ($user->isAdmin()) {
            return to_route('ops.dashboard');
        }

        return Inertia::render('dashboard', [
            'unreadNotifications' => $user->productNotifications()->whereNull('read_at')->count(),
            'subscription' => $user->subscription,
        ]);
    }
}
