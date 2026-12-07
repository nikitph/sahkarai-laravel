import { Head, router } from '@inertiajs/react';
import { Bell, CheckCheck } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useT } from '@/lib/i18n';

type Notice = {
    id: string;
    title: string;
    body: string;
    type: string;
    read_at: string | null;
    created_at: string;
};
export default function Notifications({
    notifications,
}: {
    notifications: { data: Notice[] };
}) {
    const t = useT();

    return (
        <>
            <Head title={t('notifications')} />
            <div className="mx-auto w-full max-w-4xl p-4 md:p-8">
                <main>
                    <div className="mb-6 flex items-end justify-between">
                        <div>
                            <Badge variant="secondary" className="mb-3">
                                <Bell className="mr-1 size-3" /> Account updates
                            </Badge>
                            <h1 className="text-3xl font-semibold">
                                {t('notifications')}
                            </h1>
                        </div>
                        <Button
                            variant="outline"
                            onClick={() =>
                                router.patch('/notifications/read-all')
                            }
                        >
                            <CheckCheck className="mr-1 size-4" /> Mark all read
                        </Button>
                    </div>
                    <div className="space-y-3">
                        {notifications.data.map((n) => (
                            <Card
                                key={n.id}
                                className={`rounded-2xl ${!n.read_at ? 'border-indigo-300 bg-indigo-50/30 dark:bg-indigo-950/10' : ''}`}
                            >
                                <CardContent className="flex gap-4 p-5">
                                    <span
                                        className={`mt-1 size-2 shrink-0 rounded-full ${n.read_at ? 'bg-muted' : 'bg-indigo-500 ring-4 ring-indigo-500/10'}`}
                                    />
                                    <div className="flex-1">
                                        <div className="flex items-start justify-between gap-3">
                                            <h2 className="font-semibold">
                                                {n.title}
                                            </h2>
                                            <span className="text-xs whitespace-nowrap text-muted-foreground">
                                                {new Date(
                                                    n.created_at,
                                                ).toLocaleString()}
                                            </span>
                                        </div>
                                        <p className="mt-1 text-sm text-muted-foreground">
                                            {n.body}
                                        </p>
                                        <div className="mt-3 flex gap-2">
                                            {!n.read_at && (
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() =>
                                                        router.patch(
                                                            `/notifications/${n.id}/read`,
                                                        )
                                                    }
                                                >
                                                    Mark read
                                                </Button>
                                            )}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                        {!notifications.data.length && (
                            <div className="rounded-2xl border border-dashed p-12 text-center text-sm text-muted-foreground">
                                You are all caught up.
                            </div>
                        )}
                    </div>
                </main>
            </div>
        </>
    );
}
Notifications.layout = {
    breadcrumbs: [{ title: 'Notifications', href: '/notifications' }],
};
