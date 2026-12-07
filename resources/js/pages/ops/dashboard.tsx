import { Head, router } from '@inertiajs/react';
import { Gauge, Search, Users } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type Alert = {
    id: number;
    severity: string;
    title: string;
    details: string;
    created_at: string;
};
type User = {
    id: number;
    name: string;
    email: string;
    tier: string;
    role: string;
    subscription_status: string | null;
    last_activity: string | null;
    created_at: string;
};
export default function OpsDashboard({
    alerts,
    users,
}: {
    alerts: Alert[];
    users: User[];
}) {
    const [q, setQ] = useState('');
    const search = (e: FormEvent) => {
        e.preventDefault();
        router.get('/ops', { q }, { preserveState: true });
    };

    return (
        <>
            <Head title="Operations" />
            <div className="mx-auto w-full max-w-7xl p-4 md:p-8">
                <div className="mb-7">
                    <Badge variant="secondary" className="mb-3">
                        <Gauge className="mr-1 size-3" /> SaaS admin only
                    </Badge>
                    <h1 className="text-3xl font-semibold">
                        Operations control room
                    </h1>
                    <p className="mt-2 text-muted-foreground">
                        Billing and platform alerts, and user lookup.
                        Notification bodies are deliberately absent.
                    </p>
                </div>
                <Card className="rounded-2xl">
                    <CardHeader>
                        <CardTitle>Operational alerts</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {alerts.map((alert) => (
                            <div
                                key={alert.id}
                                className="rounded-xl border border-red-200 bg-red-50/40 p-4 dark:bg-red-950/10"
                            >
                                <div className="flex justify-between">
                                    <p className="font-medium">{alert.title}</p>
                                    <Badge variant="outline">
                                        {alert.severity}
                                    </Badge>
                                </div>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    {alert.details}
                                </p>
                            </div>
                        ))}
                        {!alerts.length && (
                            <p className="text-sm text-muted-foreground">
                                No active operational alerts.
                            </p>
                        )}
                    </CardContent>
                </Card>
                <Card className="mt-6 rounded-2xl">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Users className="size-5" /> User lookup
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={search}
                            className="mb-4 flex max-w-lg gap-2"
                        >
                            <Input
                                value={q}
                                onChange={(e) => setQ(e.target.value)}
                                placeholder="Name or email"
                            />
                            <Button>
                                <Search className="size-4" />
                            </Button>
                        </form>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b text-xs text-muted-foreground uppercase">
                                    <tr>
                                        <th className="py-2">User</th>
                                        <th>Tier</th>
                                        <th>Role</th>
                                        <th>Subscription</th>
                                        <th>Last activity</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {users.map((user) => (
                                        <tr
                                            key={user.id}
                                            className="border-b last:border-0"
                                        >
                                            <td className="py-3">
                                                <p className="font-medium">
                                                    {user.name}
                                                </p>
                                                <p className="text-xs text-muted-foreground">
                                                    {user.email}
                                                </p>
                                            </td>
                                            <td className="capitalize">
                                                {user.tier.replace('_', ' ')}
                                            </td>
                                            <td>{user.role}</td>
                                            <td>
                                                {user.subscription_status ??
                                                    'none'}
                                            </td>
                                            <td>
                                                {user.last_activity
                                                    ? new Date(
                                                          user.last_activity,
                                                      ).toLocaleString()
                                                    : '—'}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}
OpsDashboard.layout = { breadcrumbs: [{ title: 'Operations', href: '/ops' }] };
