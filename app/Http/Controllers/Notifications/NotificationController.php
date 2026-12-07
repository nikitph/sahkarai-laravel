<?php

namespace App\Http\Controllers\Notifications;

use App\Http\Controllers\Controller;
use App\Models\ProductNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController extends Controller
{
    public function index(Request $request): Response
    {
        $this->authorize('viewAny', ProductNotification::class);

        return Inertia::render('notifications/index', [
            'notifications' => $request->user()->productNotifications()->latest()->paginate(20),
        ]);
    }

    public function read(Request $request, ProductNotification $notification): RedirectResponse
    {
        $this->authorize('update', $notification);
        $notification->update(['read_at' => now()]);

        return back();
    }

    public function readAll(Request $request): RedirectResponse
    {
        $this->authorize('viewAny', ProductNotification::class);
        $request->user()->productNotifications()->whereNull('read_at')->update(['read_at' => now()]);

        return back();
    }
}
