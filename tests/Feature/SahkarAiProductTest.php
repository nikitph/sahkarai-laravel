<?php

namespace Tests\Feature;

use App\Actions\Billing\ProcessRazorpayWebhook;
use App\Ai\Agents\ProviderProbeAgent;
use App\Contracts\Billing\BillingGateway;
use App\Enums\SubscriptionStatus;
use App\Enums\Tier;
use App\Events\ProductNotificationCreated;
use App\Jobs\Account\PurgeExpiredAccounts;
use App\Jobs\Billing\ApplyPendingSubscriptionChanges;
use App\Jobs\Billing\ReconcileSubscriptions;
use App\Models\AuditEvent;
use App\Models\ProductNotification;
use App\Models\ReconciliationDrift;
use App\Models\Subscription;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Mockery;
use Tests\TestCase;

class SahkarAiProductTest extends TestCase
{
    use RefreshDatabase;

    public function test_registration_creates_a_free_individual_account_without_an_organization(): void
    {
        Notification::fake();
        $this->post(route('register.store'), [
            'name' => 'Asha Member', 'email' => 'asha@example.test', 'locale' => 'gu',
            'password' => 'password', 'password_confirmation' => 'password',
        ])->assertRedirect(route('dashboard'));

        $user = User::where('email', 'asha@example.test')->firstOrFail();
        $this->assertSame(Tier::Free, $user->tier);
        $this->assertSame('gu', $user->locale->value);
        $this->assertNull($user->email_verified_at);
        $this->assertNull($user->current_organization_id);
        $this->assertDatabaseHas('subscriptions', ['user_id' => $user->id, 'tier' => 'free', 'status' => 'free']);
        Notification::assertNothingSent();
    }

    public function test_signed_and_idempotent_razorpay_webhook_activates_the_tier(): void
    {
        config(['sahkarai.razorpay.webhook_secret' => 'test-secret']);
        $user = User::factory()->create();
        Subscription::create([
            'user_id' => $user->id, 'provider_subscription_id' => 'sub_123',
            'tier' => Tier::Tier2, 'status' => SubscriptionStatus::Pending,
        ]);
        $payload = [
            'event' => 'subscription.charged',
            'payload' => ['subscription' => ['entity' => [
                'id' => 'sub_123', 'status' => 'active', 'current_start' => now()->timestamp, 'current_end' => now()->addMonth()->timestamp,
            ]]],
        ];
        $body = json_encode($payload);
        $signature = hash_hmac('sha256', $body, 'test-secret');

        foreach ([1, 2] as $attempt) {
            $this->call('POST', route('webhooks.razorpay'), server: [
                'CONTENT_TYPE' => 'application/json', 'HTTP_X_RAZORPAY_SIGNATURE' => $signature,
                'HTTP_X_RAZORPAY_EVENT_ID' => 'evt_123',
            ], content: $body)->assertOk();
        }

        $this->assertSame(Tier::Tier2, $user->refresh()->tier);
        $this->assertDatabaseCount('processed_webhooks', 1);
    }

    public function test_razorpay_webhook_rejects_missing_configuration_and_invalid_signatures(): void
    {
        $payload = ['event' => 'subscription.activated', 'payload' => []];
        $body = json_encode($payload, JSON_THROW_ON_ERROR);

        config(['sahkarai.razorpay.webhook_secret' => null]);
        $this->call('POST', route('webhooks.razorpay'), server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_RAZORPAY_SIGNATURE' => hash_hmac('sha256', $body, ''),
        ], content: $body)->assertServiceUnavailable();

        config(['sahkarai.razorpay.webhook_secret' => 'configured-secret']);
        $this->call('POST', route('webhooks.razorpay'), server: [
            'CONTENT_TYPE' => 'application/json',
        ], content: $body)->assertUnauthorized();
        $this->call('POST', route('webhooks.razorpay'), server: [
            'CONTENT_TYPE' => 'application/json',
            'HTTP_X_RAZORPAY_SIGNATURE' => 'invalid',
        ], content: $body)->assertUnauthorized();

        $this->assertDatabaseCount('processed_webhooks', 0);
    }

    public function test_razorpay_lifecycle_failures_apply_the_contract(): void
    {
        Notification::fake();
        $cases = [
            ['subscription.activated', SubscriptionStatus::Active, Tier::Tier1],
            ['subscription.halted', SubscriptionStatus::Halted, Tier::Tier2],
            ['subscription.cancelled', SubscriptionStatus::Cancelled, Tier::Free],
            ['subscription.completed', SubscriptionStatus::Completed, Tier::Free],
        ];

        foreach ($cases as $index => [$event, $expectedStatus, $expectedTier]) {
            $startingTier = $event === 'subscription.activated' ? Tier::Free : Tier::Tier2;
            $user = User::factory()->create(['tier' => $startingTier]);
            $subscription = $user->subscription()->create([
                'provider_subscription_id' => "sub_lifecycle_{$index}",
                'tier' => $event === 'subscription.activated' ? Tier::Tier1 : Tier::Tier2,
                'status' => $event === 'subscription.activated' ? SubscriptionStatus::Pending : SubscriptionStatus::Active,
                'current_period_end' => now()->addMonth(),
            ]);
            app(ProcessRazorpayWebhook::class)->handle("lifecycle_evt_{$index}", [
                'event' => $event,
                'payload' => ['subscription' => ['entity' => ['id' => $subscription->provider_subscription_id]]],
            ]);

            $this->assertSame($expectedStatus, $subscription->refresh()->status);
            $this->assertSame($expectedTier, $user->refresh()->tier);
        }

        $failedUser = User::factory()->tier2()->create();
        $failedSubscription = $failedUser->subscription()->create([
            'provider_subscription_id' => 'sub_failed_payment',
            'tier' => Tier::Tier2,
            'status' => SubscriptionStatus::Active,
            'current_period_end' => now()->addMonth(),
        ]);
        app(ProcessRazorpayWebhook::class)->handle('payment_failed_evt', [
            'event' => 'payment.failed',
            'payload' => ['payment' => ['entity' => ['subscription_id' => $failedSubscription->provider_subscription_id]]],
        ]);
        $this->assertSame(Tier::Tier2, $failedUser->refresh()->tier);
        $this->assertDatabaseHas('product_notifications', ['user_id' => $failedUser->id, 'type' => 'billing_failed']);
        $this->assertDatabaseHas('notification_deliveries', ['user_id' => $failedUser->id, 'channel' => 'in_app', 'status' => 'delivered']);
        $this->assertDatabaseHas('notification_deliveries', ['user_id' => $failedUser->id, 'channel' => 'email', 'status' => 'queued']);
    }

    public function test_live_provider_verifier_contract_is_repeatable_with_provider_fakes(): void
    {
        config([
            'ai.providers.deepseek.key' => 'deepseek-test-key',
            'sahkarai.ai.provider' => 'deepseek',
            'sahkarai.ai.model' => 'deepseek-chat',
            'sahkarai.razorpay.key_id' => 'rzp_test_key',
            'sahkarai.razorpay.key_secret' => 'rzp_test_secret',
            'sahkarai.razorpay.webhook_secret' => 'webhook_test_secret',
            'sahkarai.razorpay.plans.tier_1' => 'plan_tier_1',
            'sahkarai.razorpay.plans.tier_2' => 'plan_tier_2',
            'sahkarai.razorpay.plans.tier_3' => 'plan_tier_3',
        ]);
        ProviderProbeAgent::fake(['Provider conformance is working.'])->preventStrayPrompts();
        Http::fake([
            '*/plans/plan_tier_1' => Http::response([
                'id' => 'plan_tier_1', 'period' => 'monthly', 'interval' => 1,
                'item' => ['currency' => 'INR', 'amount' => 99900],
            ]),
            '*/plans/plan_tier_2' => Http::response([
                'id' => 'plan_tier_2', 'period' => 'monthly', 'interval' => 1,
                'item' => ['currency' => 'INR', 'amount' => 149900],
            ]),
            '*/plans/plan_tier_3' => Http::response([
                'id' => 'plan_tier_3', 'period' => 'monthly', 'interval' => 1,
                'item' => ['currency' => 'INR', 'amount' => 249900],
            ]),
        ]);

        $this->artisan('sahkarai:providers:verify')->assertSuccessful();
        Http::assertSentCount(3);
    }

    public function test_new_paid_subscription_launches_checkout_without_granting_access(): void
    {
        config(['sahkarai.razorpay.key_id' => 'rzp_test_key']);
        $user = User::factory()->create();
        $gateway = Mockery::mock(BillingGateway::class);
        $gateway->shouldReceive('createSubscription')
            ->once()
            ->withArgs(fn (User $candidate, Tier $tier) => $candidate->is($user) && $tier === Tier::Tier1)
            ->andReturn(['id' => 'sub_checkout_1', 'status' => 'created']);
        $this->app->instance(BillingGateway::class, $gateway);

        $this->actingAs($user)->post(route('billing.subscribe'), ['tier' => 'tier_1'])
            ->assertRedirect()
            ->assertSessionHas('razorpay_checkout', [
                'key' => 'rzp_test_key',
                'subscription_id' => 'sub_checkout_1',
                'tier' => 'tier_1',
                'name' => $user->name,
                'email' => $user->email,
            ]);

        $this->assertSame(Tier::Free, $user->refresh()->tier);
        $this->assertDatabaseHas('subscriptions', [
            'user_id' => $user->id,
            'provider_subscription_id' => 'sub_checkout_1',
            'tier' => 'free',
            'pending_tier' => 'tier_1',
            'status' => 'pending',
        ]);
    }

    public function test_admin_user_lookup_returns_subscription_and_last_activity(): void
    {
        $admin = User::factory()->admin()->create();
        $user = User::factory()->tier2()->create(['email' => 'lookup@example.test']);
        $user->subscription()->create([
            'tier' => Tier::Tier2,
            'status' => SubscriptionStatus::Active,
            'current_period_start' => now()->subMonth(),
            'current_period_end' => now()->addMonth(),
        ]);

        $this->actingAs($admin)->get(route('ops.dashboard', ['q' => 'lookup@example.test']))
            ->assertInertia(fn ($page) => $page
                ->where('users.0.email', 'lookup@example.test')
                ->where('users.0.tier', 'tier_2')
                ->where('users.0.subscription_status', 'active')
                ->has('users.0.last_activity'));
    }

    public function test_saas_admin_dashboard_entry_redirects_to_operations(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->get(route('dashboard'))
            ->assertRedirect(route('ops.dashboard'));
    }

    public function test_expired_account_purge_removes_personal_data_and_anonymizes_audit_history(): void
    {
        $user = User::factory()->tier2()->create();
        $notification = ProductNotification::create([
            'user_id' => $user->id,
            'type' => 'billing_failed',
            'title' => 'Private notification',
            'body' => 'Private body',
        ]);
        $audit = AuditEvent::create([
            'actor_id' => $user->id,
            'event' => 'profile.updated',
            'metadata' => ['email' => $user->email],
        ]);
        $user->update(['hard_delete_at' => now()->subSecond()]);
        $user->delete();

        (new PurgeExpiredAccounts)->handle();

        $this->assertDatabaseMissing('users', ['id' => $user->id]);
        $this->assertDatabaseMissing('product_notifications', ['id' => $notification->id]);
        $this->assertDatabaseHas('audit_events', ['id' => $audit->id, 'actor_id' => null]);
        $this->assertSame(['actor_anonymized' => true], $audit->refresh()->metadata);
    }

    public function test_account_deletion_immediately_cancels_provider_billing_and_sets_the_grace_window(): void
    {
        Notification::fake();
        Carbon::setTestNow('2026-05-15 10:00:00');
        $user = User::factory()->tier2()->create();
        $subscription = $user->subscription()->create([
            'provider_subscription_id' => 'sub_delete_now',
            'tier' => Tier::Tier2,
            'status' => SubscriptionStatus::Active,
        ]);
        $gateway = Mockery::mock(BillingGateway::class);
        $gateway->expects('cancel')->withArgs(fn ($actual, $atCycleEnd) => $actual->is($subscription) && $atCycleEnd === false)
            ->andReturn(['id' => 'sub_delete_now', 'status' => 'cancelled']);
        $this->app->instance(BillingGateway::class, $gateway);

        $this->actingAs($user)->delete(route('profile.destroy'), ['password' => 'password'])
            ->assertRedirect(route('home'));

        $deleted = User::withTrashed()->findOrFail($user->id);
        $this->assertTrue($deleted->trashed());
        $this->assertSame('2026-06-14 10:00:00', $deleted->hard_delete_at?->format('Y-m-d H:i:s'));
        $this->assertGuest();
        Carbon::setTestNow();
    }

    public function test_notification_centre_read_actions_are_owner_scoped_and_read_all_is_complete(): void
    {
        $alice = User::factory()->tier1()->create();
        $bob = User::factory()->tier1()->create();
        $first = ProductNotification::create([
            'user_id' => $alice->id, 'type' => 'billing_failed', 'title' => 'First', 'body' => 'First update.',
        ]);
        $second = ProductNotification::create([
            'user_id' => $alice->id, 'type' => 'billing_failed', 'title' => 'Second', 'body' => 'Second update.',
        ]);
        $foreign = ProductNotification::create([
            'user_id' => $bob->id, 'type' => 'billing_failed', 'title' => 'Private', 'body' => 'Bob update.',
        ]);

        $this->actingAs($alice)->patch(route('notifications.read', $foreign))->assertForbidden();
        $this->assertNull($foreign->refresh()->read_at);

        $this->actingAs($alice)->patch(route('notifications.read', $first))->assertRedirect();
        $this->assertNotNull($first->refresh()->read_at);
        $this->assertNull($second->refresh()->read_at);

        $this->actingAs($alice)->patch(route('notifications.read-all'))->assertRedirect();
        $this->assertNotNull($second->refresh()->read_at);
        $this->assertNull($foreign->refresh()->read_at);
    }

    public function test_product_notifications_broadcast_only_on_the_owners_private_channel(): void
    {
        config()->set('sahkarai.realtime', [
            'key' => 'browser-key',
            'host' => 'ws.example.test',
            'port' => 443,
            'scheme' => 'https',
        ]);
        $user = User::factory()->tier1()->create();
        $notification = ProductNotification::create([
            'user_id' => $user->id,
            'type' => 'billing_failed',
            'title' => 'Payment needs attention',
            'body' => 'Your renewal payment failed.',
            'data' => ['subscription_id' => 42],
        ]);
        $event = new ProductNotificationCreated($notification);

        $this->assertSame("private-App.Models.User.{$user->id}", $event->broadcastOn()[0]->name);
        $this->assertSame('product.notification.created', $event->broadcastAs());
        $this->assertSame($notification->id, $event->broadcastWith()['id']);
        $this->assertSame(['subscription_id' => 42], $event->broadcastWith()['data']);

        $this->actingAs($user)->get(route('dashboard'))
            ->assertInertia(fn ($page) => $page
                ->where('realtime.key', 'browser-key')
                ->where('realtime.host', 'ws.example.test')
                ->where('realtime.port', 443)
                ->where('realtime.scheme', 'https'));
    }

    public function test_deferred_downgrade_can_be_resumed_or_applied_at_the_anniversary(): void
    {
        Carbon::setTestNow('2026-05-15 10:00:00');
        $user = User::factory()->tier2()->create();
        $subscription = $user->subscription()->create([
            'provider_subscription_id' => 'sub_deferred',
            'tier' => Tier::Tier2,
            'status' => SubscriptionStatus::Active,
            'current_period_start' => Carbon::parse('2026-05-01'),
            'current_period_end' => Carbon::parse('2026-06-01'),
        ]);
        $gateway = Mockery::mock(BillingGateway::class);
        $gateway->expects('changePlan')->withArgs(fn ($actual, $tier, $atCycleEnd) => $actual->is($subscription)
            && $tier === Tier::Tier1 && $atCycleEnd)->andReturn(['id' => 'sub_deferred', 'scheduled' => true]);
        $this->app->instance(BillingGateway::class, $gateway);

        $this->actingAs($user)->post(route('billing.subscribe'), ['tier' => 'tier_1'])->assertSessionHasNoErrors();
        $this->assertSame(Tier::Tier2, $user->refresh()->tier);
        $this->assertSame(Tier::Tier1, $subscription->refresh()->pending_tier);
        $this->assertTrue($subscription->cancel_at->equalTo(Carbon::parse('2026-06-01')));

        $resumeGateway = Mockery::mock(BillingGateway::class);
        $resumeGateway->expects('changePlan')->withArgs(fn ($actual, $tier, $atCycleEnd) => $actual->is($subscription)
            && $tier === Tier::Tier2 && ! $atCycleEnd)->andReturn(['id' => 'sub_deferred', 'scheduled' => false]);
        $this->app->instance(BillingGateway::class, $resumeGateway);
        $this->actingAs($user)->post(route('billing.resume'))->assertSessionHasNoErrors();
        $this->assertNull($subscription->refresh()->pending_tier);

        $subscription->update(['pending_tier' => Tier::Tier1, 'cancel_at' => Carbon::parse('2026-06-01')]);
        Carbon::setTestNow('2026-06-01 00:00:00');
        Notification::fake();
        (new ApplyPendingSubscriptionChanges)->handle();
        (new ApplyPendingSubscriptionChanges)->handle();

        $this->assertSame(Tier::Tier1, $user->refresh()->tier);
        $this->assertSame(Tier::Tier1, $subscription->refresh()->tier);
        $this->assertNull($subscription->pending_tier);
        $this->assertDatabaseHas('product_notifications', ['user_id' => $user->id, 'type' => 'billing_downgraded']);
        $this->assertDatabaseHas('notification_deliveries', ['user_id' => $user->id, 'channel' => 'in_app', 'status' => 'delivered']);
        $this->assertDatabaseHas('notification_deliveries', ['user_id' => $user->id, 'channel' => 'email', 'status' => 'queued']);
        $this->assertSame(1, ProductNotification::query()->where('user_id', $user->id)->where('type', 'billing_downgraded')->count());
        $this->assertSame(2, $user->productNotifications()->firstOrFail()->deliveries()->count());
    }

    public function test_billing_transition_worker_ignores_soft_deleted_accounts(): void
    {
        $user = User::factory()->tier2()->create(['hard_delete_at' => now()->addDays(30)]);
        $subscription = $user->subscription()->create([
            'provider_subscription_id' => 'sub_deleted_user',
            'tier' => Tier::Tier2,
            'status' => SubscriptionStatus::Halted,
            'current_period_end' => now()->subMinute(),
        ]);
        $user->delete();

        (new ApplyPendingSubscriptionChanges)->handle();

        $this->assertSame(SubscriptionStatus::Halted, $subscription->refresh()->status);
        $this->assertSame(Tier::Tier2, $subscription->tier);
        $this->assertDatabaseMissing('product_notifications', ['user_id' => $user->id]);
    }

    public function test_reconciliation_records_provider_drift_and_exposes_an_ops_alert(): void
    {
        $user = User::factory()->tier1()->create();
        $subscription = $user->subscription()->create([
            'provider_subscription_id' => 'sub_drift',
            'tier' => Tier::Tier1,
            'status' => SubscriptionStatus::Cancelled,
        ]);
        $gateway = Mockery::mock(BillingGateway::class);
        $gateway->expects('fetchSubscription')->withArgs(fn ($actual) => $actual->is($subscription))
            ->andReturn(['id' => 'sub_drift', 'status' => 'active']);

        (new ReconcileSubscriptions)->handle($gateway);

        $drift = ReconciliationDrift::sole();
        $this->assertSame('cancelled', $drift->local_value);
        $this->assertSame('active', $drift->provider_value);
        $this->assertDatabaseHas('ops_alerts', ['type' => 'subscription_drift', 'severity' => 'warning']);
    }

    public function test_signed_restore_works_only_inside_the_deletion_window(): void
    {
        $user = User::factory()->create(['hard_delete_at' => now()->addDays(30)]);
        $user->delete();
        $restoreUrl = URL::temporarySignedRoute('account.restore', now()->addHour(), ['user' => $user->id]);

        $this->get($restoreUrl)->assertRedirect(route('dashboard'));
        $this->assertAuthenticatedAs($user->refresh());
        $this->assertNull($user->deleted_at);
        $this->assertNull($user->hard_delete_at);

        auth()->logout();
        $expired = User::factory()->create(['hard_delete_at' => now()->subSecond()]);
        $expired->delete();
        $expiredUrl = URL::temporarySignedRoute('account.restore', now()->addHour(), ['user' => $expired->id]);
        $this->get($expiredUrl)->assertGone();
    }
}
