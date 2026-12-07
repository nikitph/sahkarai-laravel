import { Head, Link, router, useForm } from '@inertiajs/react';
import { ExternalLink, FileUp, Trash2 } from 'lucide-react';
import type { FormEvent } from 'react';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type Resource = {
    id: number;
    slug: string;
    title: string;
    description: string | null;
    original_filename: string;
    size_bytes: number;
    has_cover: boolean;
    published: boolean;
    downloads_count: number;
    created_at: string;
};

function formatSize(bytes: number): string {
    return bytes >= 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function UploadForm() {
    const form = useForm<{
        title: string;
        description: string;
        file: File | null;
        cover: File | null;
        publish: boolean;
    }>({ title: '', description: '', file: null, cover: null, publish: true });

    const submit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const target = event.currentTarget;
        form.post('/ops/resources', {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                target.reset();
            },
        });
    };

    return (
        <Card className="rounded-2xl">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <FileUp className="size-4" /> Upload a PDF
                </CardTitle>
            </CardHeader>
            <CardContent>
                <form onSubmit={submit} className="grid gap-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title">Title</Label>
                        <Input
                            id="title"
                            value={form.data.title}
                            onChange={(e) =>
                                form.setData('title', e.target.value)
                            }
                            required
                        />
                        <InputError message={form.errors.title} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="description">
                            Short description (optional)
                        </Label>
                        <Textarea
                            id="description"
                            rows={3}
                            value={form.data.description}
                            onChange={(e) =>
                                form.setData('description', e.target.value)
                            }
                        />
                        <InputError message={form.errors.description} />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="file">PDF (up to 25 MB)</Label>
                            <Input
                                id="file"
                                type="file"
                                accept="application/pdf,.pdf"
                                onChange={(e) =>
                                    form.setData(
                                        'file',
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                                required
                            />
                            <InputError message={form.errors.file} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="cover">
                                Cover image (optional, up to 4 MB)
                            </Label>
                            <Input
                                id="cover"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={(e) =>
                                    form.setData(
                                        'cover',
                                        e.target.files?.[0] ?? null,
                                    )
                                }
                            />
                            <InputError message={form.errors.cover} />
                        </div>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={form.data.publish}
                            onChange={(e) =>
                                form.setData('publish', e.target.checked)
                            }
                            className="size-4 accent-indigo-600"
                        />
                        Publish on /resources immediately
                    </label>
                    <div>
                        <Button disabled={form.processing}>
                            {form.processing
                                ? `Uploading${form.progress ? ` ${form.progress.percentage}%` : '…'}`
                                : 'Upload'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}

export default function OpsResources({ resources }: { resources: Resource[] }) {
    return (
        <>
            <Head title="Resources" />
            <div className="mx-auto w-full max-w-6xl space-y-6 p-4 md:p-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-semibold">Resources</h1>
                        <p className="mt-2 text-muted-foreground">
                            PDFs on the public{' '}
                            <a
                                href="/resources"
                                target="_blank"
                                rel="noopener"
                                className="underline underline-offset-4"
                            >
                                /resources
                            </a>{' '}
                            page. Visitors leave their name, email and phone to
                            download.
                        </p>
                    </div>
                    <Button asChild variant="outline">
                        <Link href="/ops/leads">View leads</Link>
                    </Button>
                </div>

                <UploadForm />

                <Card className="rounded-2xl">
                    <CardContent className="divide-y p-0">
                        {resources.map((resource) => (
                            <div
                                key={resource.id}
                                className="flex flex-wrap items-center gap-4 p-5"
                            >
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="font-medium">
                                            {resource.title}
                                        </p>
                                        <Badge
                                            variant={
                                                resource.published
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                        >
                                            {resource.published
                                                ? 'Published'
                                                : 'Draft'}
                                        </Badge>
                                    </div>
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        {resource.original_filename} ·{' '}
                                        {formatSize(resource.size_bytes)}
                                        {resource.has_cover &&
                                            ' · cover'} ·{' '}
                                        {resource.downloads_count} download
                                        {resource.downloads_count === 1
                                            ? ''
                                            : 's'}{' '}
                                        · uploaded{' '}
                                        {new Date(
                                            resource.created_at,
                                        ).toLocaleDateString()}
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    {resource.published && (
                                        <Button
                                            asChild
                                            size="sm"
                                            variant="ghost"
                                        >
                                            <a
                                                href={`/resources/${resource.slug}/download`}
                                                aria-label={`Download ${resource.title}`}
                                            >
                                                <ExternalLink className="size-4" />
                                            </a>
                                        </Button>
                                    )}
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() =>
                                            router.patch(
                                                `/ops/resources/${resource.id}`,
                                                {
                                                    published:
                                                        !resource.published,
                                                },
                                                { preserveScroll: true },
                                            )
                                        }
                                    >
                                        {resource.published
                                            ? 'Unpublish'
                                            : 'Publish'}
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="ghost"
                                        aria-label={`Delete ${resource.title}`}
                                        onClick={() => {
                                            if (
                                                window.confirm(
                                                    `Delete "${resource.title}"? The PDF is removed for good; its download history goes with it.`,
                                                )
                                            ) {
                                                router.delete(
                                                    `/ops/resources/${resource.id}`,
                                                    { preserveScroll: true },
                                                );
                                            }
                                        }}
                                    >
                                        <Trash2 className="size-4 text-red-600" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                        {!resources.length && (
                            <p className="p-8 text-center text-sm text-muted-foreground">
                                No PDFs yet. Upload the first one above.
                            </p>
                        )}
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

OpsResources.layout = {
    breadcrumbs: [
        { title: 'Operations', href: '/ops' },
        { title: 'Resources', href: '/ops/resources' },
    ],
};
