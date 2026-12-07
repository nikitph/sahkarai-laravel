import { Head, Link, router } from '@inertiajs/react';
import {
    Bot,
    Check,
    Crown,
    FileText,
    ShieldCheck,
    SlidersHorizontal,
    Sparkles,
} from 'lucide-react';
import { useEffect } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useT } from '@/lib/i18n';

type Subscription = {
    tier: string;
    status: string;
    pending_tier: string | null;
    current_period_end: string | null;
    cancel_at: string | null;
    provider_subscription_id: string | null;
};
type Checkout = {
    key: string;
    subscription_id: string;
    tier: string;
    name: string;
    email: string;
} | null;

declare global {
    interface Window {
        Razorpay?: new (options: Record<string, unknown>) => {
            open: () => void;
            on: (event: string, callback: () => void) => void;
        };
    }
}

export default function Billing({
    subscription,
    plans,
    checkout,
    teamBillingEnabled,
}: {
    subscription: Subscription;
    plans: Record<string, { monthly_price: number }>;
    checkout: Checkout;
    teamBillingEnabled: boolean;
}) {
    const t = useT();

    useEffect(() => {
        if (!checkout) {
            return;
        }

        const openCheckout = () => {
            if (!window.Razorpay) {
                toast.error('Unable to load Razorpay Checkout. Please retry.');

                return;
            }

            const modal = new window.Razorpay({
                key: checkout.key,
                subscription_id: checkout.subscription_id,
                name: 'SahkarAI',
                description: `${checkout.tier.replace('_', ' ')} monthly subscription`,
                prefill: { name: checkout.name, email: checkout.email },
                theme: { color: '#4f46e5' },
                handler: () => {
                    toast.success(
                        'Payment received. Access will activate after secure webhook confirmation.',
                    );
                },
                modal: {
                    ondismiss: () =>
                        toast.info(
                            'Checkout closed. Your current plan is unchanged.',
                        ),
                },
            });

            modal.on('payment.failed', () =>
                toast.error(
                    'Payment was not completed. Your current plan is unchanged.',
                ),
            );
            modal.open();
        };

        const existing = document.querySelector<HTMLScriptElement>(
            'script[data-razorpay-checkout]',
        );

        if (existing) {
            if (window.Razorpay) {
                openCheckout();
            } else {
                existing.addEventListener('load', openCheckout, { once: true });
            }

            return;
        }

        const script = document.createElement('script');

        script.src = 'https://checkout.razorpay.com/v1/checkout.js';
        script.async = true;
        script.dataset.razorpayCheckout = 'true';
        script.addEventListener('load', openCheckout, { once: true });
        script.addEventListener(
            'error',
            () =>
                toast.error('Unable to load Razorpay Checkout. Please retry.'),
            { once: true },
        );

        document.head.appendChild(script);
    }, [checkout]);

    // Plan features belonged to the retired circulars product and will be
    // redefined with SahkarAI's new products.
    const tiers = [
        {
            id: 'free',
            name: 'Free',
            icon: FileText,
            description: 'Get started with SahkarAI.',
            features: [] as string[],
        },
        {
            id: 'tier_1',
            name: 'Insight',
            icon: Sparkles,
            description: 'For individual members.',
            features: [] as string[],
        },
        {
            id: 'tier_2',
            name: 'Intelligence',
            icon: Bot,
            description: 'For teams that rely on SahkarAI every day.',
            features: [] as string[],
        },
        {
            id: 'tier_3',
            name: 'Personalized',
            icon: SlidersHorizontal,
            description: 'SahkarAI shaped around how you work.',
            features: [] as string[],
        },
    ];

    return (
        <>
            <Head title={t('billing')} />
            <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
                <div className="mx-auto mb-9 max-w-2xl text-center">
                    <Badge variant="secondary" className="mb-3">
                        <Crown className="mr-1 size-3" /> Simple, transparent
                        plans
                    </Badge>
                    <h1 className="text-3xl font-semibold md:text-4xl">
                        Choose your plan
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        Plan features are being refreshed as SahkarAI's new
                        products launch.
                    </p>
                    {teamBillingEnabled && (
                        <Button variant="outline" className="mt-5" asChild>
                            <Link href="/billing/team">
                                Buy 2–25 seats for your organization
                            </Link>
                        </Button>
                    )}
                </div>
                {subscription.cancel_at && (
                    <div className="mx-auto mb-6 max-w-3xl rounded-xl border border-amber-300 bg-amber-50 p-4 text-center text-sm dark:bg-amber-950/20">
                        Your plan is scheduled to change to{' '}
                        {subscription.pending_tier?.replace('_', ' ')} on{' '}
                        {new Date(subscription.cancel_at).toLocaleDateString()}.
                        <Button
                            variant="link"
                            size="sm"
                            onClick={() => router.post('/billing/resume')}
                        >
                            Keep current plan
                        </Button>
                    </div>
                )}
                {subscription.status === 'pending' &&
                    subscription.pending_tier && (
                        <div className="mx-auto mb-6 max-w-3xl rounded-xl border border-sky-200 bg-sky-50 p-4 text-center text-sm text-sky-950 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-100">
                            Razorpay checkout for{' '}
                            {subscription.pending_tier.replace('_', ' ')} is
                            pending. Your current plan and access remain
                            unchanged until a signed payment webhook confirms
                            activation.
                        </div>
                    )}
                {subscription.tier === 'tier_1' && (
                    <div className="mx-auto mb-6 max-w-3xl rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-center text-sm text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-100">
                        Upgrading to Intelligence is prorated for the remainder
                        of your current billing cycle and takes effect after
                        Razorpay confirms payment.
                    </div>
                )}
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {tiers.map((tier) => {
                        const current = subscription.tier === tier.id;
                        const price = plans[tier.id].monthly_price / 100;

                        return (
                            <Card
                                key={tier.id}
                                className={`relative rounded-3xl ${tier.id === 'tier_2' ? 'border-teal-400 shadow-xl shadow-teal-500/10' : 'border-border/60'}`}
                            >
                                {tier.id === 'tier_2' && (
                                    <Badge className="absolute -top-3 left-1/2 -translate-x-1/2">
                                        Most popular
                                    </Badge>
                                )}
                                <CardHeader>
                                    <span
                                        className={`mb-3 grid size-11 place-items-center rounded-xl ${tier.id === 'tier_2' ? 'bg-teal-600 text-white' : 'bg-muted'}`}
                                    >
                                        <tier.icon className="size-5" />
                                    </span>
                                    <CardTitle className="text-xl">
                                        {tier.name}
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground">
                                        {tier.description}
                                    </p>
                                    <p className="pt-3">
                                        <span className="text-3xl font-semibold">
                                            ₹{price.toLocaleString('en-IN')}
                                        </span>
                                        <span className="text-sm text-muted-foreground">
                                            {' '}
                                            / month
                                        </span>
                                    </p>
                                </CardHeader>
                                <CardContent>
                                    <ul className="mb-7 space-y-3">
                                        {tier.features.map((f) => (
                                            <li
                                                key={f}
                                                className="flex gap-2 text-sm"
                                            >
                                                <Check className="size-4 shrink-0 text-emerald-600" />{' '}
                                                {f}
                                            </li>
                                        ))}
                                    </ul>
                                    {current ? (
                                        <Button
                                            className="w-full"
                                            variant="outline"
                                            disabled
                                        >
                                            <ShieldCheck className="mr-1 size-4" />{' '}
                                            Current plan
                                        </Button>
                                    ) : tier.id === 'free' ? (
                                        <Button
                                            className="w-full"
                                            variant="outline"
                                            onClick={() =>
                                                subscription.provider_subscription_id &&
                                                router.post('/billing/cancel')
                                            }
                                        >
                                            Cancel paid plan
                                        </Button>
                                    ) : (
                                        <Button
                                            className="w-full"
                                            onClick={() =>
                                                router.post(
                                                    '/billing/subscribe',
                                                    { tier: tier.id },
                                                )
                                            }
                                        >
                                            {subscription.tier === 'free'
                                                ? 'Choose'
                                                : 'Change to'}{' '}
                                            {tier.name}
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
                <p className="mt-8 text-center text-xs text-muted-foreground">
                    Payments and subscription lifecycle are handled by Razorpay.
                    Prices include product access; applicable taxes may be
                    added.
                </p>
            </div>
        </>
    );
}
Billing.layout = {
    breadcrumbs: [{ title: 'Plans & billing', href: '/billing' }],
};
