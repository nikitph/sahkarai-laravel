import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowRight, Bell, CreditCard, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useT } from '@/lib/i18n';

export default function Dashboard({
    unreadNotifications,
}: {
    unreadNotifications: number;
}) {
    const { auth, product } = usePage().props;
    const t = useT();
    const firstName = auth.user.name.split(' ')[0];

    return (
        <>
            <Head title={t('dashboard')} />
            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 p-4 md:p-8">
                <motion.section
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative overflow-hidden rounded-[2rem] border border-indigo-400/20 bg-[radial-gradient(circle_at_top_right,_#5b5bd6,_#272759_58%,_#17172f)] p-7 text-white shadow-2xl shadow-indigo-950/20 md:p-10"
                >
                    <div className="absolute -top-20 -right-10 size-80 rounded-full bg-cyan-300/15 blur-3xl" />
                    <div className="relative max-w-3xl">
                        <Badge className="mb-5 border-white/15 bg-white/10 text-white hover:bg-white/10">
                            <Sparkles className="mr-1 size-3" /> The
                            intelligence layer for credit cooperatives
                        </Badge>
                        <h1 className="text-3xl font-semibold tracking-tight md:text-5xl">
                            {firstName}, {t('welcome').toLowerCase()}.
                        </h1>
                        <p className="mt-4 max-w-2xl text-sm leading-6 text-indigo-100/75 md:text-base">
                            New SahkarAI products are on their way. Your
                            account, organization and plan are ready for them.
                        </p>
                        {product?.tier === 'free' && (
                            <div className="mt-7">
                                <Button
                                    asChild
                                    variant="secondary"
                                    className="rounded-xl"
                                >
                                    <Link href="/billing">
                                        {t('upgrade')}{' '}
                                        <ArrowRight className="ml-1 size-4" />
                                    </Link>
                                </Button>
                            </div>
                        )}
                    </div>
                </motion.section>

                <section className="grid gap-4 sm:grid-cols-2">
                    {[
                        {
                            label: t('notifications'),
                            value: unreadNotifications,
                            icon: Bell,
                            tone: 'bg-amber-500/10 text-amber-600',
                        },
                        {
                            label: 'Current plan',
                            value: product?.tier.replace('_', ' ') ?? '—',
                            icon: CreditCard,
                            tone: 'bg-indigo-500/10 text-indigo-600',
                        },
                    ].map((item, index) => (
                        <motion.div
                            key={item.label}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.05 }}
                        >
                            <Card className="rounded-2xl border-border/60 shadow-sm">
                                <CardContent className="flex items-center gap-4 p-5">
                                    <span
                                        className={`grid size-11 place-items-center rounded-xl ${item.tone}`}
                                    >
                                        <item.icon className="size-5" />
                                    </span>
                                    <div>
                                        <p className="text-2xl font-semibold tracking-tight capitalize">
                                            {item.value}
                                        </p>
                                        <p className="text-sm text-muted-foreground">
                                            {item.label}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        </motion.div>
                    ))}
                </section>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Dashboard', href: '/dashboard' }],
};
