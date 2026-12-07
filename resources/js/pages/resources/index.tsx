import { Head, router, useForm } from '@inertiajs/react';
import {
    ArrowDownToLine,
    ChevronLeft,
    ChevronRight,
    FileText,
    LoaderCircle,
    Search,
} from 'lucide-react';
import {
    animate,
    AnimatePresence,
    motion,
    MotionConfig,
    useMotionValue,
} from 'motion/react';
import {
    useCallback,
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState,
} from 'react';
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

/** A CSS-drawn document for resources without a cover image. It sizes itself
 * from its frame's height, so it works in wide and tall frames alike. */
function PaperCover({ title }: { title: string }) {
    return (
        <div className="absolute inset-0 grid place-items-center bg-(--home-paper) bg-[radial-gradient(circle_at_25%_15%,#e0f2fe,transparent_55%),radial-gradient(circle_at_85%_95%,#d1fae5,transparent_50%)]">
            <div className="relative h-[76%] max-w-[70%]">
                <span
                    aria-hidden="true"
                    className="absolute inset-0 aspect-[3/4] h-full translate-x-[7%] rotate-[5deg] rounded-[6px] bg-white/70 shadow-[0_10px_30px_-18px_rgba(15,23,42,.3)] transition-transform duration-500 group-hover:rotate-[8deg]"
                />
                <div className="@container relative aspect-[3/4] h-full rotate-[-3deg] rounded-[6px] bg-white p-[10%] shadow-[0_22px_48px_-20px_rgba(15,23,42,.38),0_1px_2px_rgba(15,23,42,.08)] transition-transform duration-500 group-hover:rotate-0">
                    <span
                        aria-hidden="true"
                        className="absolute top-0 right-0 size-[16%] rounded-bl-[6px] bg-gradient-to-bl from-(--home-paper) to-white shadow-[-1px_1px_2px_rgba(15,23,42,.08)]"
                    />
                    <p className="home-mono text-[4.2cqw] tracking-[0.16em] text-(--home-faint) uppercase">
                        SahkarAI guide
                    </p>
                    <p className="home-serif mt-[8%] line-clamp-4 text-[10cqw] leading-[1.08] text-(--home-ink)">
                        {title}
                    </p>
                    <div className="mt-[12%] space-y-[5%]">
                        {[92, 78, 86, 54].map((width) => (
                            <span
                                key={width}
                                className="block h-[1.4cqw] rounded-full bg-(--home-line)"
                                style={{ width: `${width}%` }}
                            />
                        ))}
                    </div>
                    <span className="absolute bottom-[8%] left-[10%] flex gap-[2cqw]">
                        <span className="size-[3.4cqw] rounded-full bg-[#38bdf8]" />
                        <span className="size-[3.4cqw] rounded-full bg-[#34d399]" />
                    </span>
                </div>
            </div>
        </div>
    );
}

function Cover({ resource }: { resource: Resource }) {
    return resource.cover_url ? (
        <img
            src={resource.cover_url}
            alt=""
            loading="lazy"
            className="absolute inset-0 size-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
    ) : (
        <PaperCover title={resource.title} />
    );
}

const LONG_DATE = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
});

function publishedOn(resource: Resource, format = LONG_DATE): string {
    return resource.published_at
        ? format.format(new Date(resource.published_at))
        : '—';
}

function DownloadButton({
    resource,
    remembered,
    onRequest,
    compact = false,
}: {
    resource: Resource;
    remembered: boolean;
    onRequest: (resource: Resource) => void;
    compact?: boolean;
}) {
    const className = `inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-(--home-ink) font-medium text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--home-teal-type) ${
        compact
            ? 'size-9 sm:size-auto sm:px-4 sm:py-2 text-[13px]'
            : 'px-5 py-2.5 text-sm'
    }`;
    const label = (
        <>
            <ArrowDownToLine className="size-4" aria-hidden="true" />
            <span className={compact ? 'sr-only sm:not-sr-only' : undefined}>
                Download
            </span>
            <span className="sr-only"> {resource.title}</span>
        </>
    );

    return remembered ? (
        <a href={resource.download_url} className={className}>
            {label}
        </a>
    ) : (
        <button
            type="button"
            onClick={() => onRequest(resource)}
            className={className}
        >
            {label}
        </button>
    );
}

/* ------------------------------------------------------------------ */
/* Hover intent                                                         */
/* ------------------------------------------------------------------ */

/** Rest this long on a row before its details open. */
const OPEN_DELAY = 450;
/** Once details are open, moving to another row swaps them this quickly. */
const SWITCH_DELAY = 220;
/** Grace period for travelling from a row into its popover. */
const CLOSE_DELAY = 200;

type Peek = { resource: Resource; anchor: DOMRect; x: number };

/**
 * One timer for the whole table: every new hover cancels the pending one,
 * so only the row the pointer finally rests on opens (a trailing debounce).
 */
function usePeek() {
    const [peek, setPeek] = useState<Peek | null>(null);
    const openTimer = useRef<number | undefined>(undefined);
    const closeTimer = useRef<number | undefined>(undefined);

    const cancel = useCallback(() => {
        window.clearTimeout(openTimer.current);
        window.clearTimeout(closeTimer.current);
    }, []);

    const open = useCallback(
        (resource: Resource, row: HTMLElement, x: number) => {
            cancel();
            setPeek({ resource, anchor: row.getBoundingClientRect(), x });
        },
        [cancel],
    );

    const intend = useCallback(
        (resource: Resource, row: HTMLElement, x: number) => {
            cancel();

            if (peek?.resource.slug === resource.slug) {
                return;
            }

            openTimer.current = window.setTimeout(
                () => open(resource, row, x),
                peek ? SWITCH_DELAY : OPEN_DELAY,
            );
        },
        [cancel, open, peek],
    );

    const leave = useCallback(() => {
        cancel();
        closeTimer.current = window.setTimeout(
            () => setPeek(null),
            CLOSE_DELAY,
        );
    }, [cancel]);

    const close = useCallback(() => {
        cancel();
        setPeek(null);
    }, [cancel]);

    useEffect(() => cancel, [cancel]);

    return { peek, open, intend, leave, hold: cancel, close };
}

function PeekCard({
    peek,
    remembered,
    onRequest,
    onHold,
    onLeave,
    onClose,
}: {
    peek: Peek;
    remembered: boolean;
    onRequest: (resource: Resource) => void;
    onHold: () => void;
    onLeave: () => void;
    onClose: () => void;
}) {
    const ref = useRef<HTMLDivElement>(null);
    const { resource, anchor, x } = peek;

    // Sit below the row near the pointer; flip above when the viewport
    // runs out, and never spill past either edge.
    useLayoutEffect(() => {
        const card = ref.current;

        if (!card) {
            return;
        }

        const gap = 8;
        const margin = 12;
        const { width, height } = card.getBoundingClientRect();
        const below = anchor.bottom + gap;
        const top =
            below + height <= window.innerHeight - margin
                ? below
                : Math.max(margin, anchor.top - gap - height);
        const left = Math.min(
            Math.max(margin, x - 56),
            window.innerWidth - width - margin,
        );

        card.style.top = `${top}px`;
        card.style.left = `${left}px`;
    }, [anchor, x]);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) =>
            event.key === 'Escape' && onClose();
        const onPointer = (event: PointerEvent) => {
            const target = event.target as Element | null;

            if (
                !ref.current?.contains(target) &&
                !target?.closest('[data-peek-trigger]')
            ) {
                onClose();
            }
        };

        window.addEventListener('keydown', onKey);
        window.addEventListener('scroll', onClose, { passive: true });
        document.addEventListener('pointerdown', onPointer);

        return () => {
            window.removeEventListener('keydown', onKey);
            window.removeEventListener('scroll', onClose);
            document.removeEventListener('pointerdown', onPointer);
        };
    }, [onClose]);

    return (
        <motion.div
            ref={ref}
            id="resource-peek"
            role="dialog"
            aria-labelledby="resource-peek-title"
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.18, ease: EASE }}
            onPointerEnter={onHold}
            onPointerLeave={(event) =>
                event.pointerType !== 'touch' && onLeave()
            }
            className="fixed top-0 left-0 z-50 grid w-[min(460px,calc(100vw-24px))] grid-cols-[112px_1fr] gap-5 rounded-[24px] bg-(--home-card) p-4 shadow-[0_30px_80px_-30px_rgba(15,23,42,.45),0_0_0_1px_rgba(15,23,42,.06)]"
        >
            <div className="group relative aspect-[3/4] self-start overflow-hidden rounded-[14px]">
                <Cover resource={resource} />
            </div>
            <div className="flex min-w-0 flex-col py-1 pr-1">
                <p className="home-mono flex items-center gap-2 text-[10.5px] tracking-[0.14em] text-(--home-muted) uppercase">
                    <FileText className="size-3.5" aria-hidden="true" />
                    PDF · {formatSize(resource.size_bytes)}
                </p>
                <h3
                    id="resource-peek-title"
                    className="mt-2 text-lg leading-snug font-medium tracking-[-0.02em] text-balance text-(--home-ink)"
                >
                    {resource.title}
                </h3>
                {resource.description && (
                    <p className="mt-2 line-clamp-6 text-sm leading-[1.6]">
                        {resource.description}
                    </p>
                )}
                <p className="mt-3 text-xs text-(--home-muted)">
                    Published {publishedOn(resource)}
                </p>
                <div className="mt-4">
                    <DownloadButton
                        resource={resource}
                        remembered={remembered}
                        onRequest={onRequest}
                    />
                </div>
            </div>
        </motion.div>
    );
}

/* ------------------------------------------------------------------ */
/* Library table                                                        */
/* ------------------------------------------------------------------ */

type Sort = 'newest' | 'title';

const PAGE_SIZE = 20;

/** Page numbers with gaps: 1 … 4 5 6 … 12. */
function pageList(current: number, count: number): (number | null)[] {
    const pages = new Set([1, count, current - 1, current, current + 1]);
    const sorted = [...pages]
        .filter((page) => page >= 1 && page <= count)
        .sort((a, b) => a - b);

    return sorted.flatMap((page, index) =>
        index > 0 && page - sorted[index - 1] > 1 ? [null, page] : [page],
    );
}

function Pagination({
    page,
    count,
    onChange,
}: {
    page: number;
    count: number;
    onChange: (page: number) => void;
}) {
    const step =
        'inline-flex h-9 min-w-9 items-center justify-center rounded-full px-3 text-[13px] font-medium transition-colors disabled:pointer-events-none disabled:opacity-35';

    return (
        <nav aria-label="Pages" className="flex items-center gap-1">
            <button
                type="button"
                onClick={() => onChange(page - 1)}
                disabled={page === 1}
                className={`${step} text-(--home-ink) hover:bg-(--home-ground)`}
            >
                <ChevronLeft className="size-4" aria-hidden="true" />
                <span className="sr-only">Previous page</span>
            </button>
            {pageList(page, count).map((item, index) =>
                item === null ? (
                    <span
                        key={`gap-${index}`}
                        className="px-1 text-(--home-faint)"
                        aria-hidden="true"
                    >
                        …
                    </span>
                ) : (
                    <button
                        key={item}
                        type="button"
                        onClick={() => onChange(item)}
                        aria-current={item === page ? 'page' : undefined}
                        className={`${step} tabular-nums ${
                            item === page
                                ? 'bg-(--home-ink) text-white'
                                : 'text-(--home-body) hover:bg-(--home-ground)'
                        }`}
                    >
                        {item}
                    </button>
                ),
            )}
            <button
                type="button"
                onClick={() => onChange(page + 1)}
                disabled={page === count}
                className={`${step} text-(--home-ink) hover:bg-(--home-ground)`}
            >
                <ChevronRight className="size-4" aria-hidden="true" />
                <span className="sr-only">Next page</span>
            </button>
        </nav>
    );
}

function Library({
    resources,
    remembered,
    onRequest,
}: {
    resources: Resource[];
    remembered: boolean;
    onRequest: (resource: Resource) => void;
}) {
    const [query, setQuery] = useState('');
    const [sort, setSort] = useState<Sort>('newest');
    const [page, setPage] = useState(1);
    const top = useRef<HTMLDivElement>(null);
    const { peek, open, intend, leave, hold, close } = usePeek();

    // Numbers follow publication order, so a guide keeps its number
    // however the list is searched or sorted.
    const numbered = useMemo(
        () =>
            resources.map((resource, index) => ({
                resource,
                number: resources.length - index,
                haystack:
                    `${resource.title} ${resource.description ?? ''}`.toLowerCase(),
            })),
        [resources],
    );

    const rows = useMemo(() => {
        const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
        const matches = numbered.filter(({ haystack }) =>
            terms.every((term) => haystack.includes(term)),
        );

        return sort === 'title'
            ? [...matches].sort((a, b) =>
                  a.resource.title.localeCompare(b.resource.title),
              )
            : matches;
    }, [numbered, query, sort]);

    const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
    const current = Math.min(page, pageCount);
    const first = (current - 1) * PAGE_SIZE;
    const visible = rows.slice(first, first + PAGE_SIZE);

    const goTo = (next: number) => {
        close();
        setPage(next);
        top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const request = (resource: Resource) => {
        close();
        onRequest(resource);
    };

    const width = String(resources.length).length;

    return (
        <div
            ref={top}
            className="scroll-mt-28 rounded-[28px] bg-(--home-card) shadow-[0_1px_2px_rgba(15,23,42,.06)]"
        >
            <div className="flex flex-col gap-4 border-b border-(--home-line) p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <label className="relative block w-full sm:max-w-sm">
                    <span className="sr-only">Search guides</span>
                    <Search
                        className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-(--home-faint)"
                        aria-hidden="true"
                    />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => {
                            close();
                            setPage(1);
                            setQuery(event.target.value);
                        }}
                        placeholder="Search guides"
                        className="h-11 w-full rounded-full border border-(--home-line) bg-(--home-ground) pr-4 pl-10 text-[15px] text-(--home-ink) transition-colors outline-none placeholder:text-(--home-faint) focus:border-(--home-teal-type) focus:bg-white focus:ring-3 focus:ring-teal-600/15"
                    />
                </label>
                <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <p
                        className="home-mono text-[11px] tracking-[0.14em] text-(--home-muted) uppercase"
                        aria-live="polite"
                    >
                        {rows.length === resources.length
                            ? `${resources.length} guides`
                            : `${rows.length} of ${resources.length}`}
                    </p>
                    <div
                        role="group"
                        aria-label="Sort guides"
                        className="flex rounded-full bg-(--home-ground) p-1 text-[13px]"
                    >
                        {(
                            [
                                ['newest', 'Newest'],
                                ['title', 'A–Z'],
                            ] as const
                        ).map(([value, label]) => (
                            <button
                                key={value}
                                type="button"
                                aria-pressed={sort === value}
                                onClick={() => {
                                    setPage(1);
                                    setSort(value);
                                }}
                                className="rounded-full px-3.5 py-1.5 font-medium text-(--home-muted) transition-colors aria-pressed:bg-white aria-pressed:text-(--home-ink) aria-pressed:shadow-[0_1px_2px_rgba(15,23,42,.08)]"
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <table className="w-full border-collapse text-left">
                <thead className="home-mono text-[10.5px] tracking-[0.14em] text-(--home-faint) uppercase">
                    <tr>
                        <th
                            scope="col"
                            className="hidden py-3 pl-7 font-normal md:table-cell md:w-20"
                        >
                            No.
                        </th>
                        <th
                            scope="col"
                            className="py-3 pl-5 font-normal md:pl-0"
                        >
                            Guide
                        </th>
                        <th
                            scope="col"
                            className="hidden w-36 py-3 font-normal md:table-cell"
                        >
                            Published
                        </th>
                        <th
                            scope="col"
                            className="hidden w-24 py-3 font-normal md:table-cell"
                        >
                            Size
                        </th>
                        <th scope="col" className="w-px py-3 pr-5 sm:pr-7">
                            <span className="sr-only">Download</span>
                        </th>
                    </tr>
                </thead>
                <tbody
                    onPointerLeave={(event) =>
                        event.pointerType !== 'touch' && leave()
                    }
                >
                    {visible.map(({ resource, number }) => {
                        const active = peek?.resource.slug === resource.slug;

                        return (
                            <tr
                                key={resource.slug}
                                data-peek-trigger
                                data-active={active || undefined}
                                onPointerEnter={(event) =>
                                    event.pointerType !== 'touch' &&
                                    intend(
                                        resource,
                                        event.currentTarget,
                                        event.clientX,
                                    )
                                }
                                className="border-t border-(--home-line) transition-colors duration-200 hover:bg-(--home-ground)/70 data-active:bg-(--home-ground)"
                            >
                                <td className="home-mono hidden py-4 pl-7 align-top text-[12px] text-(--home-faint) tabular-nums md:table-cell">
                                    {String(number).padStart(
                                        Math.max(3, width),
                                        '0',
                                    )}
                                </td>
                                <td className="max-w-0 py-4 pr-4 pl-5 align-top md:pl-0">
                                    <button
                                        type="button"
                                        aria-expanded={active}
                                        aria-controls={
                                            active ? 'resource-peek' : undefined
                                        }
                                        onClick={(event) => {
                                            const row =
                                                event.currentTarget.closest(
                                                    'tr',
                                                );

                                            if (active) {
                                                close();
                                            } else if (row) {
                                                open(
                                                    resource,
                                                    row,
                                                    event.currentTarget.getBoundingClientRect()
                                                        .left + 56,
                                                );
                                            }
                                        }}
                                        className="block max-w-full cursor-default text-left text-[16px] leading-snug font-medium tracking-[-0.01em] text-(--home-ink) outline-none focus-visible:underline focus-visible:decoration-(--home-teal-type) focus-visible:underline-offset-4"
                                    >
                                        {resource.title}
                                    </button>
                                    {resource.description && (
                                        <p className="mt-1 truncate text-sm text-(--home-muted)">
                                            {resource.description}
                                        </p>
                                    )}
                                    <p className="home-mono mt-1.5 text-[10.5px] tracking-[0.12em] text-(--home-faint) uppercase md:hidden">
                                        {publishedOn(resource)} ·{' '}
                                        {formatSize(resource.size_bytes)}
                                    </p>
                                </td>
                                <td className="hidden py-4 pr-4 align-top text-sm whitespace-nowrap text-(--home-body) tabular-nums md:table-cell">
                                    {publishedOn(resource)}
                                </td>
                                <td className="hidden py-4 pr-4 align-top text-sm whitespace-nowrap text-(--home-body) tabular-nums md:table-cell">
                                    {formatSize(resource.size_bytes)}
                                </td>
                                <td className="py-3 pr-5 text-right align-top sm:pr-7">
                                    <DownloadButton
                                        resource={resource}
                                        remembered={remembered}
                                        onRequest={request}
                                        compact
                                    />
                                </td>
                            </tr>
                        );
                    })}
                    {rows.length === 0 && (
                        <tr className="border-t border-(--home-line)">
                            <td
                                colSpan={5}
                                className="px-7 py-14 text-center text-(--home-muted)"
                            >
                                No guides match “{query.trim()}”.
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>

            {rows.length > 0 && (
                <div className="flex flex-col items-center gap-3 border-t border-(--home-line) px-5 py-4 sm:flex-row sm:justify-between sm:px-7">
                    <p className="text-sm text-(--home-muted) tabular-nums">
                        Showing {first + 1}–{first + visible.length} of{' '}
                        {rows.length}
                    </p>
                    {pageCount > 1 && (
                        <Pagination
                            page={current}
                            count={pageCount}
                            onChange={goTo}
                        />
                    )}
                </div>
            )}

            <AnimatePresence>
                {peek && (
                    <PeekCard
                        key="peek"
                        peek={peek}
                        remembered={remembered}
                        onRequest={request}
                        onHold={hold}
                        onLeave={leave}
                        onClose={close}
                    />
                )}
            </AnimatePresence>
        </div>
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
                    <section className="mx-auto grid max-w-[1320px] items-center gap-12 px-6 pt-32 pb-16 lg:grid-cols-[1.2fr_0.8fr] lg:px-10 lg:pt-40">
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
                                className="mt-6 text-[clamp(2.6rem,5.6vw,4.9rem)] leading-[0.96] font-medium tracking-[-0.05em] text-balance text-(--home-ink)"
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
                            <Library
                                resources={resources}
                                remembered={lead !== null}
                                onRequest={setRequested}
                            />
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
