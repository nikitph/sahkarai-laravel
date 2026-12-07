import { Head, router, useForm } from '@inertiajs/react';
import { ArrowDownToLine, FileText, LoaderCircle } from 'lucide-react';
import { animate, motion, MotionConfig, useMotionValue } from 'motion/react';
import { useEffect, useState } from 'react';
import type { FormEvent, InputHTMLAttributes } from 'react';
import HalftoneMorph from '@/components/home/halftone-morph';
import {
    Accent,
    EASE,
    Reveal,
    SiteFooter,
    SiteHeader,
    Tag,
} from '@/components/home/site';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogTitle,
} from '@/components/ui/dialog';

type Resource = {
    slug: string;
    title: string;
    description: string | null;
    size_bytes: number;
    published_at: string | null;
    cover_url: string | null;
    download_url: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatSize(bytes: number): string {
    return bytes >= 1024 * 1024
        ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
        : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function phoneDigits(value: string): number {
    return value.replace(/\D/g, '').length;
}

/** A CSS-drawn page for resources without a cover image. */
function PaperCover({ title }: { title: string }) {
    return (
        <div className="absolute inset-0 grid place-items-center bg-(--home-paper) bg-[radial-gradient(circle_at_30%_20%,#e0f2fe,transparent_55%),radial-gradient(circle_at_80%_90%,#d1fae5,transparent_50%)]">
            <div className="relative aspect-[3/4] w-[46%] rotate-[-3deg] rounded-[6px] bg-white p-[9%] shadow-[0_18px_40px_-18px_rgba(15,23,42,.35),0_1px_2px_rgba(15,23,42,.08)] transition-transform duration-500 group-hover:rotate-0">
                <span
                    aria-hidden="true"
                    className="absolute top-0 right-0 size-[18%] rounded-bl-[6px] bg-gradient-to-bl from-(--home-paper) to-white shadow-[-1px_1px_2px_rgba(15,23,42,.08)]"
                />
                <p className="home-serif line-clamp-4 text-[clamp(0.8rem,1.4vw,1.05rem)] leading-[1.15] text-(--home-ink)">
                    {title}
                </p>
                <div className="mt-[12%] space-y-[6%]">
                    {[92, 78, 86, 54].map((width) => (
                        <span
                            key={width}
                            className="block h-[3px] rounded-full bg-(--home-line)"
                            style={{ width: `${width}%` }}
                        />
                    ))}
                </div>
                <span className="absolute bottom-[8%] left-[9%] flex gap-1">
                    <span className="size-1.5 rounded-full bg-[#38bdf8]" />
                    <span className="size-1.5 rounded-full bg-[#34d399]" />
                </span>
            </div>
        </div>
    );
}

function ResourceCard({
    resource,
    index,
    remembered,
    onRequest,
}: {
    resource: Resource;
    index: number;
    remembered: boolean;
    onRequest: (resource: Resource) => void;
}) {
    const action = (
        <>
            <ArrowDownToLine className="size-4" aria-hidden="true" />
            Download
        </>
    );
    const buttonClass =
        'inline-flex items-center gap-2 rounded-full bg-(--home-ink) px-5 py-2.5 text-sm font-medium text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--home-teal-type)';

    return (
        <motion.article
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{
                duration: 0.7,
                delay: (index % 3) * 0.08,
                ease: EASE,
            }}
            className="group flex flex-col overflow-hidden rounded-[28px] bg-(--home-card) shadow-[0_1px_2px_rgba(15,23,42,.06)] transition-shadow duration-500 hover:shadow-[0_24px_60px_-30px_rgba(15,23,42,.35)]"
        >
            <div className="relative aspect-[4/3] overflow-hidden">
                {resource.cover_url ? (
                    <img
                        src={resource.cover_url}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                ) : (
                    <PaperCover title={resource.title} />
                )}
            </div>
            <div className="flex flex-1 flex-col p-7">
                <p className="home-mono flex items-center gap-2 text-[11px] tracking-[0.14em] text-(--home-muted) uppercase">
                    <FileText className="size-3.5" aria-hidden="true" />
                    PDF · {formatSize(resource.size_bytes)}
                </p>
                <h2 className="mt-3 text-xl leading-snug font-medium tracking-[-0.02em] text-balance text-(--home-ink)">
                    {resource.title}
                </h2>
                {resource.description && (
                    <p className="mt-3 text-[15px] leading-[1.6]">
                        {resource.description}
                    </p>
                )}
                <div className="mt-auto pt-7">
                    {remembered ? (
                        <a href={resource.download_url} className={buttonClass}>
                            {action}
                        </a>
                    ) : (
                        <button
                            type="button"
                            onClick={() => onRequest(resource)}
                            className={buttonClass}
                        >
                            {action}
                        </button>
                    )}
                </div>
            </div>
        </motion.article>
    );
}

function Field({
    id,
    label,
    error,
    ...input
}: {
    id: string;
    label: string;
    error?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
    return (
        <div>
            <label
                htmlFor={id}
                className="text-sm font-medium text-(--home-ink)"
            >
                {label}
            </label>
            <input
                id={id}
                name={id}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${id}-error` : undefined}
                className="mt-1.5 block h-11 w-full rounded-xl border border-(--home-line) bg-white px-3.5 text-[15px] text-(--home-ink) transition-colors outline-none placeholder:text-(--home-faint) focus:border-(--home-teal-type) focus:ring-3 focus:ring-teal-600/15 aria-invalid:border-red-400"
                {...input}
            />
            {error && (
                <p id={`${id}-error`} className="mt-1.5 text-sm text-red-600">
                    {error}
                </p>
            )}
        </div>
    );
}

function LeadDialog({
    resource,
    onClose,
}: {
    resource: Resource | null;
    onClose: () => void;
}) {
    const form = useForm({ name: '', email: '', phone: '' });
    const ready =
        form.data.name.trim().length >= 2 &&
        EMAIL.test(form.data.email.trim()) &&
        phoneDigits(form.data.phone) >= 10 &&
        phoneDigits(form.data.phone) <= 15;

    const submit = (event: FormEvent) => {
        event.preventDefault();

        if (!resource || !ready) {
            return;
        }

        const target = resource.download_url;
        form.post('/resources/leads', {
            preserveScroll: true,
            onSuccess: () => {
                onClose();
                window.location.href = target;
            },
        });
    };

    return (
        <Dialog
            open={resource !== null}
            onOpenChange={(open) => !open && onClose()}
        >
            <DialogContent className="sahkar-home rounded-[28px] border-0 bg-(--home-card) p-8 text-(--home-body) shadow-[0_40px_120px_-40px_rgba(15,23,42,.5)] sm:max-w-md">
                <Tag>Free download</Tag>
                <DialogTitle className="mt-1 text-2xl leading-tight font-medium tracking-[-0.03em] text-(--home-ink)">
                    {resource?.title}
                </DialogTitle>
                <DialogDescription className="text-[15px] leading-[1.6] text-(--home-body)">
                    Tell us who you are and the download unlocks. We'll remember
                    you on this device for 30 days.
                </DialogDescription>
                <form onSubmit={submit} className="mt-2 space-y-4" noValidate>
                    <Field
                        id="name"
                        label="Name"
                        autoComplete="name"
                        value={form.data.name}
                        onChange={(e) => form.setData('name', e.target.value)}
                        error={form.errors.name}
                        required
                    />
                    <Field
                        id="email"
                        label="Email"
                        type="email"
                        autoComplete="email"
                        value={form.data.email}
                        onChange={(e) => form.setData('email', e.target.value)}
                        error={form.errors.email}
                        required
                    />
                    <Field
                        id="phone"
                        label="Phone"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="+91 98765 43210"
                        value={form.data.phone}
                        onChange={(e) => form.setData('phone', e.target.value)}
                        error={form.errors.phone}
                        required
                    />
                    <button
                        type="submit"
                        disabled={!ready || form.processing}
                        className="mt-2 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-(--home-ink) text-[15px] font-medium text-white transition-[transform,opacity] enabled:hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-35"
                    >
                        {form.processing ? (
                            <LoaderCircle
                                className="size-4 animate-spin"
                                aria-hidden="true"
                            />
                        ) : (
                            <ArrowDownToLine
                                className="size-4"
                                aria-hidden="true"
                            />
                        )}
                        Download PDF
                    </button>
                    <p className="text-xs leading-[1.6] text-(--home-muted)">
                        SahkarAI uses these details to follow up with you about
                        our work with cooperatives.
                    </p>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function HeroVisual() {
    const progress = useMotionValue(0);

    useEffect(() => {
        const controls = animate(progress, 1, {
            duration: 18,
            ease: 'easeInOut',
            repeat: Infinity,
            repeatType: 'reverse',
        });

        return () => controls.stop();
    }, [progress]);

    return (
        <div className="relative aspect-[5/4] overflow-hidden rounded-[32px] bg-(--home-card) shadow-[0_1px_2px_rgba(15,23,42,.06)]">
            <HalftoneMorph
                shapes={['compliance', 'taxation', 'security', 'capacity']}
                progress={progress}
                pitch={10}
                fit={0.72}
                className="absolute inset-0 size-full"
            />
        </div>
    );
}

export default function Resources({
    resources,
    lead,
}: {
    resources: Resource[];
    lead: { name: string } | null;
}) {
    const [requested, setRequested] = useState<Resource | null>(() => {
        if (typeof window === 'undefined') {
            return null;
        }

        const slug = new URLSearchParams(window.location.search).get(
            'download',
        );

        return resources.find((resource) => resource.slug === slug) ?? null;
    });

    return (
        <MotionConfig reducedMotion="user">
            <Head title="Resources">
                <meta
                    name="description"
                    content="Free PDF guides from SahkarAI on compliance, taxation, cybersecurity and capacity-building for India's credit cooperatives."
                />
            </Head>

            <div className="sahkar-home min-h-screen antialiased selection:bg-sky-200">
                <SiteHeader />
                <main>
                    <section className="mx-auto grid max-w-[1320px] items-center gap-12 px-6 pt-36 pb-20 lg:grid-cols-[1.15fr_0.85fr] lg:px-10 lg:pt-44">
                        <div>
                            <motion.div
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.7, ease: EASE }}
                            >
                                <Tag>Resources</Tag>
                            </motion.div>
                            <motion.h1
                                initial={{ opacity: 0, y: 28 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.9,
                                    delay: 0.08,
                                    ease: EASE,
                                }}
                                className="mt-6 text-[clamp(2.8rem,6.4vw,5.6rem)] leading-[0.96] font-medium tracking-[-0.05em] text-balance text-(--home-ink)"
                            >
                                Guides for the people who run{' '}
                                <Accent>cooperatives.</Accent>
                            </motion.h1>
                            <motion.p
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.8,
                                    delay: 0.18,
                                    ease: EASE,
                                }}
                                className="mt-7 max-w-[52ch] text-lg leading-[1.6]"
                            >
                                Practical PDFs on compliance, taxation,
                                cybersecurity and capacity-building. Free to
                                download: tell us who you are and the file is
                                yours.
                            </motion.p>
                            {lead && (
                                <motion.p
                                    initial={{ opacity: 0 }}
                                    animate={{ opacity: 1 }}
                                    transition={{ delay: 0.3 }}
                                    className="mt-6 text-sm text-(--home-muted)"
                                >
                                    Downloading as{' '}
                                    <span className="font-medium text-(--home-ink)">
                                        {lead.name}
                                    </span>
                                    .{' '}
                                    <button
                                        type="button"
                                        onClick={() =>
                                            router.delete(
                                                '/resources/leads/current',
                                                { preserveScroll: true },
                                            )
                                        }
                                        className="underline underline-offset-4 hover:text-(--home-ink)"
                                    >
                                        Not you?
                                    </button>
                                </motion.p>
                            )}
                        </div>
                        <Reveal delay={0.15}>
                            <HeroVisual />
                        </Reveal>
                    </section>

                    <section
                        aria-label="Downloads"
                        className="mx-auto max-w-[1320px] px-6 pb-28 lg:px-10 lg:pb-36"
                    >
                        {resources.length > 0 ? (
                            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                                {resources.map((resource, index) => (
                                    <ResourceCard
                                        key={resource.slug}
                                        resource={resource}
                                        index={index}
                                        remembered={lead !== null}
                                        onRequest={setRequested}
                                    />
                                ))}
                            </div>
                        ) : (
                            <Reveal>
                                <div className="rounded-[28px] bg-(--home-card) px-8 py-20 text-center shadow-[0_1px_2px_rgba(15,23,42,.06)]">
                                    <p className="text-2xl font-medium tracking-[-0.03em] text-(--home-ink)">
                                        The first guides are on their way.
                                    </p>
                                    <p className="mt-3 text-(--home-muted)">
                                        Check back soon.
                                    </p>
                                </div>
                            </Reveal>
                        )}
                    </section>
                </main>
                <SiteFooter />
            </div>

            <LeadDialog
                resource={requested}
                onClose={() => setRequested(null)}
            />
        </MotionConfig>
    );
}
