<?php

use App\Events\ConformancePing;
use App\Http\Controllers\Billing\BillingController;
use App\Http\Controllers\Billing\OrganizationBillingController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\InvitationController;
use App\Http\Controllers\MemberController;
use App\Http\Controllers\Notifications\NotificationController;
use App\Http\Controllers\Ops\OpsDashboardController;
use App\Http\Controllers\Ops\ResourceController as OpsResourceController;
use App\Http\Controllers\Ops\ResourceLeadController as OpsResourceLeadController;
use App\Http\Controllers\OrganizationController;
use App\Http\Controllers\ReadinessController;
use App\Http\Controllers\Resources\ResourceController;
use App\Http\Controllers\Resources\ResourceLeadController;
use App\Http\Controllers\Webhooks\RazorpayWebhookController;
use App\Jobs\AlwaysFails;
use App\Jobs\RecordOrganizationActivity;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::get('ready', ReadinessController::class)->name('ready');

Route::get('resources', [ResourceController::class, 'index'])->name('resources.index');
Route::post('resources/leads', [ResourceLeadController::class, 'store'])->middleware('throttle:10,1')->name('resources.leads.store');
Route::delete('resources/leads/current', [ResourceLeadController::class, 'destroy'])->name('resources.leads.forget');
Route::get('resources/{resource:slug}/download', [ResourceController::class, 'download'])->middleware('throttle:30,1')->name('resources.download');
Route::get('resources/{resource:slug}/cover', [ResourceController::class, 'cover'])->name('resources.cover');
Route::get('locale/{locale}', function (string $locale) {
    abort_unless(in_array($locale, ['en', 'hi', 'gu', 'mr'], true), 404);
    session(['locale' => $locale]);

    return back();
})->name('locale.update');
Route::post('webhooks/razorpay', RazorpayWebhookController::class)->name('webhooks.razorpay');
Route::get('organizations/{organization}/invitations/{token}', [InvitationController::class, 'accept'])->name('invitations.accept');

Route::get('conformance/sse', function () {
    return response()->stream(function (): void {
        for ($tick = 1; $tick <= 5; $tick++) {
            if (connection_aborted()) {
                Log::info('sse.client_disconnected', ['at_tick' => $tick]);

                return;
            }

            echo "event: tick\n";
            echo 'data: '.json_encode(['n' => $tick, 'ts' => now()->toIso8601String()])."\n\n";

            if (ob_get_level() > 0) {
                @ob_flush();
            }

            flush();
            usleep(250_000);
        }

        echo "event: done\n";
        echo "data: {\"ok\":true}\n\n";
        flush();
    }, 200, [
        'Content-Type' => 'text/event-stream',
        'Cache-Control' => 'no-cache',
        'X-Accel-Buffering' => 'no',
    ]);
})->name('conformance.sse');

Route::get('conformance/broadcast', function () {
    event(new ConformancePing('hello-from-sahkarai'));

    return ['broadcast' => 'sent'];
})->name('conformance.broadcast');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');
    Route::get('notifications', [NotificationController::class, 'index'])->name('notifications.index');
    Route::patch('notifications/read-all', [NotificationController::class, 'readAll'])->name('notifications.read-all');
    Route::patch('notifications/{notification}/read', [NotificationController::class, 'read'])->name('notifications.read');
    Route::get('billing', [BillingController::class, 'index'])->name('billing.index');
    Route::post('billing/subscribe', [BillingController::class, 'subscribe'])->name('billing.subscribe');
    Route::post('billing/cancel', [BillingController::class, 'cancel'])->name('billing.cancel');
    Route::post('billing/resume', [BillingController::class, 'resume'])->name('billing.resume');
    Route::get('billing/team', [OrganizationBillingController::class, 'index'])->name('billing.team.index');
    Route::post('billing/team', [OrganizationBillingController::class, 'store'])->name('billing.team.store');
    Route::post('organizations/{organization}/switch', [OrganizationController::class, 'switch'])->name('organizations.switch');

    Route::middleware('organization')->group(function () {
        Route::get('members', [MemberController::class, 'index'])->name('members.index');
        Route::post('members/invitations', [MemberController::class, 'store'])->name('members.invitations.store');
        Route::delete('members/invitations/{invitation}', [MemberController::class, 'destroyInvitation'])->name('members.invitations.destroy');
        Route::patch('members/{member}', [MemberController::class, 'update'])->name('members.update');
        Route::delete('members/{member}', [MemberController::class, 'destroy'])->name('members.destroy');
    });

    Route::middleware('admin')->prefix('ops')->name('ops.')->group(function () {
        Route::get('/', OpsDashboardController::class)->name('dashboard');
        Route::get('resources', [OpsResourceController::class, 'index'])->name('resources.index');
        Route::post('resources', [OpsResourceController::class, 'store'])->name('resources.store');
        Route::patch('resources/{resource}', [OpsResourceController::class, 'update'])->name('resources.update');
        Route::delete('resources/{resource}', [OpsResourceController::class, 'destroy'])->name('resources.destroy');
        Route::get('leads', [OpsResourceLeadController::class, 'index'])->name('leads.index');
        Route::get('leads/export', [OpsResourceLeadController::class, 'export'])->name('leads.export');
    });

    Route::post('conformance/queue', function () {
        abort_unless((bool) auth()->user()->current_organization_id, 422);
        RecordOrganizationActivity::dispatch((int) auth()->user()->current_organization_id, 'from-http');

        return ['dispatched' => true];
    })->name('conformance.queue');
    Route::post('conformance/queue/fail', function () {
        AlwaysFails::dispatch();

        return ['dispatched' => true];
    })->name('conformance.queue.fail');
});

require __DIR__.'/settings.php';
