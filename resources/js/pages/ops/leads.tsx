import { Head, Link, router } from '@inertiajs/react';
import { Download, Search } from 'lucide-react';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type Lead = {
    id: number;
    name: string;
    email: string;
    phone: string;
    downloads: { title: string | null; at: string }[];
    first_seen: string;
};

export default function OpsLeads({
    q,
    leads,
    pagination,
}: {
    q: string;
    leads: Lead[];
    pagination: { total: number; previous: string | null; next: string | null };
}) {
    const [query, setQuery] = useState(q);
    const search = (event: FormEvent) => {
        event.preventDefault();
        router.get('/ops/leads', query ? { q: query } : {}, {
            preserveState: true,
        });
    };

    return (
        <>
            <Head title="Leads" />
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-semibold">Leads</h1>
                        <p className="mt-2 text-muted-foreground">
                            {pagination.total} people who downloaded a resource.
                            Personal data: handle with care.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <a href="/ops/leads/export">
                            <Download className="mr-1 size-4" /> Export CSV
                        </a>
                    </Button>
                </div>

                <form onSubmit={search} className="flex max-w-lg gap-2">
                    <Input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Name, email or phone"
                        aria-label="Search leads"
                    />
                    <Button aria-label="Search">
                        <Search className="size-4" />
                    </Button>
                </form>

                <Card className="rounded-2xl">
                    <CardContent className="overflow-x-auto p-0">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b text-xs text-muted-foreground uppercase">
                                <tr>
                                    <th className="px-5 py-3">Person</th>
                                    <th className="px-5 py-3">Phone</th>
                                    <th className="px-5 py-3">Downloads</th>
                                    <th className="px-5 py-3">First seen</th>
                                </tr>
                            </thead>
                            <tbody>
                                {leads.map((lead) => (
                                    <tr
                                        key={lead.id}
                                        className="border-b align-top last:border-0"
                                    >
                                        <td className="px-5 py-4">
                                            <p className="font-medium">
                                                {lead.name}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {lead.email}
                                            </p>
                                        </td>
                                        <td className="px-5 py-4 whitespace-nowrap">
                                            {lead.phone}
                                        </td>
                                        <td className="px-5 py-4">
                                            <ul className="space-y-1">
                                                {lead.downloads.map(
                                                    (download, index) => (
                                                        <li key={index}>
                                                            {download.title ??
                                                                'Deleted resource'}{' '}
                                                            <span className="text-xs text-muted-foreground">
                                                                {new Date(
                                                                    download.at,
                                                                ).toLocaleString()}
                                                            </span>
                                                        </li>
                                                    ),
                                                )}
                                                {!lead.downloads.length && (
                                                    <li className="text-muted-foreground">
                                                        None yet
                                                    </li>
                                                )}
                                            </ul>
                                        </td>
                                        <td className="px-5 py-4 whitespace-nowrap text-muted-foreground">
                                            {new Date(
                                                lead.first_seen,
                                            ).toLocaleDateString()}
                                        </td>
                                    </tr>
                                ))}
                                {!leads.length && (
                                    <tr>
                                        <td
                                            colSpan={4}
                                            className="px-5 py-10 text-center text-muted-foreground"
                                        >
                                            No leads yet.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </CardContent>
                </Card>

                {(pagination.previous || pagination.next) && (
                    <div className="flex justify-between">
                        {pagination.previous ? (
                            <Button asChild variant="outline" size="sm">
                                <Link href={pagination.previous}>Previous</Link>
                            </Button>
                        ) : (
                            <span />
                        )}
                        {pagination.next && (
                            <Button asChild variant="outline" size="sm">
                                <Link href={pagination.next}>Next</Link>
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </>
    );
}

OpsLeads.layout = {
    breadcrumbs: [
        { title: 'Operations', href: '/ops' },
        { title: 'Leads', href: '/ops/leads' },
    ],
};
