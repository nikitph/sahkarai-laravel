import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import {
    AnimatePresence,
    motion,
    MotionConfig,
    useMotionValueEvent,
    useScroll,
    useTransform,
} from 'motion/react';
import type { MotionValue } from 'motion/react';
import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import AnimatedMark from '@/components/home/animated-mark';
import AsciiField from '@/components/home/ascii-field';
import HalftoneMorph from '@/components/home/halftone-morph';
import type { ShapeName } from '@/components/home/halftone-shapes';

/*
 * The SahkarAI homepage. Light only. The mark's geometry, the lockup and the
 * five-stop ramp come from the shipped sahkar-visuals artwork; the motion,
 * the ASCII field and the halftone silhouettes are this page's own. Copy
 * follows the claim guardrails in sahkar-visuals/promo/BRIEF.md.
 */

type NewsItem = {
    id: number;
    title: string;
    reference_number: string | null;
    published_at: string | null;
    source_url: string | null;
};

type NewsChannel = {
    key: string;
    label: string;
    tracked: boolean;
    items: NewsItem[];
};

const EASE = [0.22, 1, 0.36, 1] as const;

const MISSION =
    "SahkarAI is the intelligence layer for India's credit cooperatives, simplifying compliance, taxation, cybersecurity and capacity-building.";

const PILLARS: Array<{ name: string; line: string; shape: ShapeName }> = [
    {
        name: 'Compliance',
        line: 'Regulation, read down to what it asks of you.',
        shape: 'compliance',
    },
    {
        name: 'Taxation',
        line: 'GST and income tax, made legible.',
        shape: 'taxation',
    },
    {
        name: 'Cybersecurity',
        line: "Protection for the systems members' money runs on.",
        shape: 'security',
    },
    {
        name: 'Capacity-building',
        line: 'People who can carry the work forward.',
        shape: 'capacity',
    },
];

const PRODUCTS: Array<{
    name: string;
    kicker: string;
    copy: string;
    shape: ShapeName;
}> = [
    {
        name: 'LOS',
        kicker: 'Loan origination system',
        copy: "Loan origination for credit cooperatives — the path from a member's application to a sanction decision.",
        shape: 'loans',
    },
    {
        name: 'Online audit',
        kicker: 'Audit',
        copy: 'Audit work for credit cooperatives, carried out and followed up online rather than on paper.',
        shape: 'audit',
    },
    {
        name: 'Video generation',
        kicker: 'Explainers',
        copy: 'Short explainer videos, generated from the material cooperative staff and members need to understand.',
        shape: 'video',
    },
    {
        name: 'Education and training',
        kicker: 'Capacity-building',
        copy: 'Learning for the boards, staff and members who run credit cooperatives.',
        shape: 'education',
    },
];

const NAV = [
    { href: '#products', label: 'Products' },
    { href: '#about', label: 'About us' },
    { href: '#news', label: 'News' },
];

const dateFormat = new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
});

function formatDate(value: string | null): string | null {
    return value ? dateFormat.format(new Date(`${value}T00:00:00Z`)) : null;
}

function Tag({ children }: { children: ReactNode }) {
    return (
        <p className="home-mono flex items-center gap-3 text-[11.5px] font-medium tracking-[0.14em] text-(--home-muted) uppercase">
            <span aria-hidden="true" className="flex gap-1">
                <span className="size-1.5 rounded-full bg-[#38bdf8]" />
                <span className="size-1.5 rounded-full bg-[#34d399]" />
            </span>
            {children}
        </p>
    );
}

function Accent({ children }: { children: ReactNode }) {
    return (
        <span className="home-serif bg-gradient-to-r from-[#0284c7] via-[#0d9488] to-[#059669] bg-clip-text pr-[0.06em] text-transparent">
            {children}
        </span>
    );
}

function Reveal({
    children,
    delay = 0,
    className,
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.8, delay, ease: EASE }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

function Header() {
    const { auth } = usePage().props;
    const { scrollY } = useScroll();
    const [scrolled, setScrolled] = useState(false);

    useMotionValueEvent(scrollY, 'change', (value) => setScrolled(value > 24));

    return (
        <motion.header
            initial={{ y: -24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.1, ease: EASE }}
            className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-500 ${
                scrolled
                    ? 'bg-(--home-ground)/80 shadow-[0_1px_0_var(--home-line)] backdrop-blur-xl'
                    : 'bg-transparent'
            }`}
        >
            <nav className="mx-auto flex h-18 max-w-[1320px] items-center justify-between gap-6 px-6 lg:px-10">
                <Link
                    href="/"
                    aria-label="SahkarAI — home"
                    className="shrink-0"
                >
                    <img
                        src="/brand/sahkarai-mark.svg"
                        alt=""
                        width={478}
                        height={324}
                        className="h-auto w-12"
                    />
                </Link>
                <div className="hidden items-center gap-1 rounded-full bg-(--home-card)/70 p-1 text-[14.5px] shadow-[inset_0_0_0_1px_var(--home-line)] backdrop-blur md:flex">
                    {NAV.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            className="rounded-full px-4 py-1.5 text-(--home-body) transition-colors hover:bg-(--home-paper) hover:text-(--home-ink)"
                        >
                            {item.label}
                        </a>
                    ))}
                </div>
                <Link
                    href={auth.user ? '/dashboard' : '/login'}
                    className="rounded-full bg-(--home-ink) px-5 py-2.5 text-sm font-medium text-white transition-transform hover:-translate-y-0.5"
                >
                    {auth.user ? 'Dashboard' : 'Sign in'}
                </Link>
            </nav>
        </motion.header>
    );
}

const HEADLINE: Array<{ word: string; accent?: boolean }> = [
    { word: "India's" },
    { word: 'credit' },
    { word: 'cooperatives,' },
    { word: 'with' },
    { word: 'an' },
    { word: 'intelligence', accent: true },
    { word: 'layer.' },
];

function Hero() {
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start start', 'end start'],
    });
    const contentY = useTransform(scrollYProgress, [0, 1], [0, -140]);
    const contentOpacity = useTransform(scrollYProgress, [0.15, 0.7], [1, 0]);
    const fieldScale = useTransform(scrollYProgress, [0, 1], [1, 1.18]);

    return (
        <section
            ref={ref}
            className="relative flex min-h-[100svh] items-center overflow-hidden pt-18"
        >
            <motion.div
                style={{ scale: fieldScale }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 0.38 }}
                transition={{ duration: 1.6, ease: 'easeOut' }}
                className="absolute inset-0"
            >
                <AsciiField
                    scenes={['crossing']}
                    interactive
                    cell={16}
                    gain={1.15}
                    className="size-full"
                />
            </motion.div>
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_80%_46%_at_50%_56%,var(--home-ground)_40%,transparent_100%)] md:bg-[radial-gradient(ellipse_44%_40%_at_50%_54%,var(--home-ground)_25%,transparent_100%)]"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-(--home-ground)"
            />

            <motion.div
                style={{ y: contentY, opacity: contentOpacity }}
                className="relative mx-auto flex max-w-5xl flex-col items-center px-6 text-center"
            >
                <AnimatedMark
                    unwind={scrollYProgress}
                    className="w-[min(190px,44vw)]"
                />
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.7, duration: 0.7, ease: EASE }}
                    className="mt-10"
                >
                    <Tag>The intelligence layer</Tag>
                </motion.div>
                <h1 className="mt-6 text-[clamp(2.7rem,6.6vw,6rem)] leading-[0.98] font-medium tracking-[-0.05em] text-balance text-(--home-ink)">
                    {HEADLINE.map(({ word, accent }, index) => (
                        <span
                            key={word}
                            className="inline-block overflow-hidden pb-[0.1em] align-bottom"
                        >
                            <motion.span
                                initial={{ y: '110%' }}
                                animate={{ y: 0 }}
                                transition={{
                                    delay: 1.8 + index * 0.07,
                                    duration: 0.9,
                                    ease: EASE,
                                }}
                                className="inline-block"
                            >
                                {accent ? <Accent>{word}</Accent> : word}
                            </motion.span>
                            {index < HEADLINE.length - 1 && ' '}
                        </span>
                    ))}
                </h1>
                <motion.p
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 2.4, duration: 0.8, ease: EASE }}
                    className="mt-8 max-w-[54ch] text-lg leading-[1.6] md:text-xl"
                >
                    SahkarAI simplifies compliance, taxation, cybersecurity and
                    capacity-building for the cooperatives that lend.
                </motion.p>
                <motion.div
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 2.6, duration: 0.8, ease: EASE }}
                    className="mt-10 flex flex-wrap justify-center gap-3"
                >
                    <a
                        href="#products"
                        className="group inline-flex items-center gap-2 rounded-full bg-(--home-ink) px-7 py-3.5 font-medium text-white shadow-[0_12px_30px_-12px_rgba(15,23,42,.5)]"
                    >
                        See the products
                        <ArrowRight
                            aria-hidden="true"
                            className="size-4 transition-transform group-hover:translate-x-1"
                        />
                    </a>
                    <a
                        href="#news"
                        className="inline-flex items-center gap-2 rounded-full bg-(--home-card)/80 px-7 py-3.5 font-medium text-(--home-ink) shadow-[inset_0_0_0_1px_var(--home-line)] backdrop-blur"
                    >
                        Latest from the regulators
                    </a>
                </motion.div>
            </motion.div>

            <motion.a
                href="#pillars"
                aria-label="Scroll to what SahkarAI simplifies"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, y: [0, 8, 0] }}
                transition={{
                    opacity: { delay: 3, duration: 0.6 },
                    y: {
                        delay: 3,
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                    },
                }}
                className="absolute bottom-8 left-1/2 -ml-5 hidden size-10 place-items-center rounded-full bg-(--home-card) text-(--home-ink) shadow-[inset_0_0_0_1px_var(--home-line)] md:grid"
            >
                <ArrowDown aria-hidden="true" className="size-4" />
            </motion.a>
        </section>
    );
}

function Marquee() {
    const words = [
        ...PILLARS.map((pillar) => pillar.name),
        'PACS',
        'UCBs',
        'DCCBs',
        'StCBs',
    ];
    const row = [...words, ...words];

    return (
        <div
            aria-hidden="true"
            className="overflow-hidden border-y border-(--home-line) bg-(--home-card) py-7"
        >
            <div className="home-marquee flex w-max items-center gap-10 text-[clamp(1.8rem,3.4vw,3rem)] font-medium tracking-[-0.04em] whitespace-nowrap text-(--home-ink)">
                {[...row, ...row].map((word, index) => (
                    <span key={index} className="flex items-center gap-10">
                        <span
                            className={
                                index % 2
                                    ? 'home-serif text-(--home-teal-type)'
                                    : ''
                            }
                        >
                            {word}
                        </span>
                        <span className="flex gap-1.5">
                            <span className="size-2.5 rounded-full bg-[#38bdf8]" />
                            <span className="size-2.5 rounded-full bg-[#34d399]" />
                        </span>
                    </span>
                ))}
            </div>
        </div>
    );
}

function Pillars() {
    const ref = useRef<HTMLElement>(null);
    const { scrollYProgress } = useScroll({
        target: ref,
        offset: ['start start', 'end end'],
    });
    const [active, setActive] = useState(0);

    useMotionValueEvent(scrollYProgress, 'change', (value) =>
        setActive(
            Math.min(PILLARS.length - 1, Math.floor(value * PILLARS.length)),
        ),
    );

    return (
        <section
            id="pillars"
            ref={ref}
            aria-label="What SahkarAI simplifies"
            style={{ height: `${PILLARS.length * 90 + 30}vh` }}
            className="relative"
        >
            <div className="sticky top-0 flex h-[100svh] items-center overflow-hidden pt-18">
                <div className="mx-auto grid w-full max-w-[1320px] items-center gap-8 px-6 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16 lg:px-10">
                    <div className="order-2 lg:order-1">
                        <Tag>What we simplify</Tag>
                        <ol className="mt-8 space-y-1">
                            {PILLARS.map((pillar, index) => {
                                const on = index === active;

                                return (
                                    <li key={pillar.name}>
                                        <div className="flex items-baseline gap-5">
                                            <span className="home-mono w-7 text-xs text-(--home-faint)">
                                                {String(index + 1).padStart(
                                                    2,
                                                    '0',
                                                )}
                                            </span>
                                            <motion.span
                                                animate={{
                                                    opacity: on ? 1 : 0.22,
                                                    x: on ? 0 : -6,
                                                }}
                                                transition={{
                                                    duration: 0.5,
                                                    ease: EASE,
                                                }}
                                                className={`text-[clamp(2.1rem,4.8vw,4.2rem)] leading-[1.06] tracking-[-0.045em] text-(--home-ink) ${on ? 'font-medium' : 'font-normal'}`}
                                            >
                                                {pillar.name}
                                            </motion.span>
                                        </div>
                                        <AnimatePresence initial={false}>
                                            {on && (
                                                <motion.p
                                                    initial={{
                                                        height: 0,
                                                        opacity: 0,
                                                    }}
                                                    animate={{
                                                        height: 'auto',
                                                        opacity: 1,
                                                    }}
                                                    exit={{
                                                        height: 0,
                                                        opacity: 0,
                                                    }}
                                                    transition={{
                                                        duration: 0.45,
                                                        ease: EASE,
                                                    }}
                                                    className="overflow-hidden pl-12 text-lg leading-[1.6] md:text-xl"
                                                >
                                                    <span className="block pt-2 pb-4">
                                                        {pillar.line}
                                                    </span>
                                                </motion.p>
                                            )}
                                        </AnimatePresence>
                                    </li>
                                );
                            })}
                        </ol>
                        <div className="mt-8 ml-12 h-1 max-w-xs overflow-hidden rounded-full bg-(--home-line)">
                            <motion.div
                                style={{ scaleX: scrollYProgress }}
                                className="h-full origin-left rounded-full bg-gradient-to-r from-[#38bdf8] via-[#0d9488] to-[#34d399]"
                            />
                        </div>
                    </div>
                    <div className="relative order-1 h-[40svh] overflow-hidden rounded-[28px] bg-(--home-card) shadow-[0_1px_2px_rgba(15,23,42,.06),0_30px_80px_-40px_rgba(15,23,42,.25)] lg:order-2 lg:h-[72svh]">
                        <HalftoneMorph
                            shapes={PILLARS.map((pillar) => pillar.shape)}
                            progress={scrollYProgress}
                            pitch={11}
                            fit={0.74}
                            className="absolute inset-0 size-full"
                        />
                        <span className="home-mono absolute top-5 left-6 rounded-full bg-(--home-ground)/90 px-3 py-1 text-[11px] font-medium tracking-[0.12em] text-(--home-ink) uppercase backdrop-blur">
                            {String(active + 1).padStart(2, '0')} ·{' '}
                            {PILLARS[active].name}
                        </span>
                    </div>
                </div>
            </div>
        </section>
    );
}

function ProductCard({
    product,
    index,
}: {
    product: (typeof PRODUCTS)[number];
    index: number;
}) {
    return (
        <motion.article
            initial={{ opacity: 0, y: 60 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.9, ease: EASE }}
            style={{ top: `calc(6rem + ${index * 1.4}rem)` }}
            className="sticky grid min-h-[30rem] overflow-hidden rounded-[28px] bg-(--home-card) shadow-[0_1px_2px_rgba(15,23,42,.06),0_-20px_60px_-30px_rgba(15,23,42,.18)] lg:min-h-[34rem] lg:grid-cols-[1fr_1.1fr]"
        >
            <div className="flex flex-col p-8 lg:p-12">
                <div className="flex items-center justify-between gap-4">
                    <span className="home-mono text-xs text-(--home-faint)">
                        {String(index + 1).padStart(2, '0')} /{' '}
                        {String(PRODUCTS.length).padStart(2, '0')}
                    </span>
                    <span className="home-mono rounded-full bg-(--home-paper) px-3 py-1 text-[11px] font-medium tracking-[0.12em] text-(--home-muted) uppercase">
                        {product.kicker}
                    </span>
                </div>
                <h3 className="mt-auto pt-12 text-[clamp(2.3rem,4.6vw,4rem)] leading-[1] font-medium tracking-[-0.045em] text-balance text-(--home-ink)">
                    {product.name}
                </h3>
                <p className="mt-5 max-w-[46ch] text-lg leading-[1.6]">
                    {product.copy}
                </p>
            </div>
            <div className="relative min-h-[18rem] bg-[linear-gradient(180deg,#f8fbfd_0%,#f1f6fa_60%,#eef7f2_100%)]">
                <HalftoneMorph
                    shapes={[product.shape]}
                    pitch={9}
                    fit={0.66}
                    className="absolute inset-0 size-full"
                />
            </div>
        </motion.article>
    );
}

function Products() {
    return (
        <section
            id="products"
            className="relative scroll-mt-16 bg-(--home-paper) py-28 lg:py-36"
        >
            <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
                <div className="grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
                    <Reveal>
                        <Tag>Products</Tag>
                        <h2 className="mt-5 max-w-3xl text-[clamp(2.6rem,5.8vw,5rem)] leading-[0.98] font-medium tracking-[-0.05em] text-balance text-(--home-ink)">
                            One layer. <Accent>Four products.</Accent>
                        </h2>
                    </Reveal>
                    <Reveal delay={0.1}>
                        <p className="max-w-sm text-lg leading-[1.6]">
                            Each takes one part of the work a credit cooperative
                            carries.
                        </p>
                    </Reveal>
                </div>
                <div className="mt-16 space-y-8 pb-8">
                    {PRODUCTS.map((product, index) => (
                        <ProductCard
                            key={product.name}
                            product={product}
                            index={index}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
}

function Word({
    children,
    progress,
    range,
}: {
    children: string;
    progress: MotionValue<number>;
    range: [number, number];
}) {
    const opacity = useTransform(progress, range, [0.16, 1]);

    return (
        <motion.span style={{ opacity }} className="inline">
            {children}{' '}
        </motion.span>
    );
}

const ABOUT =
    'Sahkar means cooperation. Two people, one ribbon, crossing once in the middle — and meeting where the work of a cooperative is done.';

function About() {
    const sectionRef = useRef<HTMLElement>(null);
    const textRef = useRef<HTMLDivElement>(null);
    const { scrollYProgress: section } = useScroll({
        target: sectionRef,
        offset: ['start end', 'end start'],
    });
    const { scrollYProgress: text } = useScroll({
        target: textRef,
        offset: ['start 0.85', 'end 0.4'],
    });
    const imageScale = useTransform(section, [0, 1], [1.14, 1]);
    const imageY = useTransform(section, [0, 1], ['-4%', '4%']);
    const words = ABOUT.split(' ');

    return (
        <section
            id="about"
            ref={sectionRef}
            className="relative scroll-mt-16 overflow-hidden"
        >
            <div className="relative min-h-[118svh] lg:min-h-[128svh]">
                <motion.img
                    src="/images/home/village-dawn.webp"
                    alt="A village at dawn: fields, trees and a cooperative building, with a blue path and a green path crossing on their way to it."
                    width={1672}
                    height={941}
                    loading="lazy"
                    style={{ scale: imageScale, y: imageY }}
                    className="absolute inset-0 size-full object-cover object-[50%_80%]"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[60%] bg-gradient-to-b from-(--home-ground) via-(--home-ground)/70 to-transparent"
                />

                <div className="relative mx-auto max-w-[1320px] px-6 pt-28 lg:px-10 lg:pt-36">
                    <Tag>About us</Tag>
                    <div
                        ref={textRef}
                        className="mt-8 max-w-5xl text-[clamp(2.1rem,4.6vw,4.1rem)] leading-[1.05] font-medium tracking-[-0.045em] text-(--home-ink)"
                    >
                        {words.map((word, index) => (
                            <Word
                                key={index}
                                progress={text}
                                range={[
                                    index / words.length,
                                    (index + 1) / words.length,
                                ]}
                            >
                                {word}
                            </Word>
                        ))}
                    </div>
                </div>

                <div className="absolute inset-x-0 bottom-8 lg:bottom-12">
                    <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
                        <Reveal className="max-w-xl rounded-[24px] bg-white/75 p-6 shadow-[0_20px_60px_-30px_rgba(15,23,42,.4)] backdrop-blur-xl md:p-8">
                            <p className="text-lg leading-[1.6] text-(--home-ink)">
                                {MISSION}
                            </p>
                            {import.meta.env.DEV && (
                                <p className="mt-5 rounded-xl border border-dashed border-amber-500 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                                    Draft (shown in development only): team,
                                    location and history to come.
                                </p>
                            )}
                        </Reveal>
                    </div>
                </div>
            </div>
        </section>
    );
}

function News({ channels }: { channels: NewsChannel[] }) {
    const [active, setActive] = useState(channels[0]?.key ?? '');
    const channel = channels.find((candidate) => candidate.key === active);

    return (
        <section
            id="news"
            className="relative scroll-mt-16 bg-(--home-paper) py-28 lg:py-36"
        >
            <div className="mx-auto max-w-[1320px] px-6 lg:px-10">
                <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
                    <Reveal>
                        <Tag>News</Tag>
                        <h2 className="mt-5 text-[clamp(2.6rem,5.8vw,5rem)] leading-[0.98] font-medium tracking-[-0.05em] text-balance text-(--home-ink)">
                            What the regulators <Accent>published.</Accent>
                        </h2>
                        <p className="mt-6 max-w-[50ch] text-lg leading-[1.6]">
                            The latest publications in the SahkarAI archive, by
                            source. Each links to the original on the
                            regulator's own site.
                        </p>
                    </Reveal>
                    <Reveal delay={0.1}>
                        <div className="relative aspect-[16/11] overflow-hidden rounded-[28px] bg-(--home-card) shadow-[0_1px_2px_rgba(15,23,42,.06)]">
                            <HalftoneMorph
                                shapes={['news']}
                                pitch={9}
                                fit={0.7}
                                className="absolute inset-0 size-full"
                            />
                        </div>
                    </Reveal>
                </div>

                <Reveal className="mt-14">
                    <div className="overflow-hidden rounded-[28px] bg-(--home-card) shadow-[0_1px_2px_rgba(15,23,42,.06)]">
                        <div
                            role="tablist"
                            aria-label="Regulator"
                            className="flex gap-1 overflow-x-auto border-b border-(--home-line) p-2"
                        >
                            {channels.map((candidate) => {
                                const selected = candidate.key === active;

                                return (
                                    <button
                                        key={candidate.key}
                                        type="button"
                                        role="tab"
                                        id={`news-tab-${candidate.key}`}
                                        aria-selected={selected}
                                        aria-controls={`news-panel-${candidate.key}`}
                                        onClick={() => setActive(candidate.key)}
                                        className={`relative shrink-0 rounded-full px-5 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-(--home-teal-type) ${
                                            selected
                                                ? 'text-white'
                                                : 'text-(--home-muted) hover:text-(--home-ink)'
                                        }`}
                                    >
                                        {selected && (
                                            <motion.span
                                                layoutId="news-tab"
                                                transition={{
                                                    type: 'spring',
                                                    stiffness: 400,
                                                    damping: 34,
                                                }}
                                                className="absolute inset-0 rounded-full bg-(--home-ink)"
                                            />
                                        )}
                                        <span className="relative">
                                            {candidate.label}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>

                        {channel && (
                            <div
                                role="tabpanel"
                                id={`news-panel-${channel.key}`}
                                aria-labelledby={`news-tab-${channel.key}`}
                                className="min-h-56 px-6 py-2 md:px-8"
                            >
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={channel.key}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, y: -6 }}
                                        transition={{
                                            duration: 0.3,
                                            ease: EASE,
                                        }}
                                    >
                                        {channel.items.length > 0 ? (
                                            <ul>
                                                {channel.items.map(
                                                    (item, index) => (
                                                        <motion.li
                                                            key={item.id}
                                                            initial={{
                                                                opacity: 0,
                                                                x: -10,
                                                            }}
                                                            animate={{
                                                                opacity: 1,
                                                                x: 0,
                                                            }}
                                                            transition={{
                                                                delay:
                                                                    index *
                                                                    0.05,
                                                                duration: 0.4,
                                                                ease: EASE,
                                                            }}
                                                            className="group grid gap-2 border-b border-(--home-line) py-5 last:border-b-0 md:grid-cols-[9rem_1fr_auto] md:items-baseline md:gap-6"
                                                        >
                                                            <span className="home-mono text-xs text-(--home-muted)">
                                                                {formatDate(
                                                                    item.published_at,
                                                                ) ?? '—'}
                                                            </span>
                                                            <span>
                                                                <span className="font-medium text-(--home-ink)">
                                                                    {item.title}
                                                                </span>
                                                                {item.reference_number && (
                                                                    <span className="mt-1 block text-sm text-(--home-muted)">
                                                                        {
                                                                            item.reference_number
                                                                        }
                                                                    </span>
                                                                )}
                                                            </span>
                                                            {item.source_url && (
                                                                <a
                                                                    href={
                                                                        item.source_url
                                                                    }
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-flex items-center gap-1 text-sm font-medium text-(--home-sky-type) underline-offset-4 hover:underline"
                                                                >
                                                                    Original
                                                                    <ArrowUpRight
                                                                        aria-hidden="true"
                                                                        className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                                                    />
                                                                    <span className="sr-only">
                                                                        {' '}
                                                                        (opens
                                                                        the
                                                                        regulator's
                                                                        site)
                                                                    </span>
                                                                </a>
                                                            )}
                                                        </motion.li>
                                                    ),
                                                )}
                                            </ul>
                                        ) : (
                                            <p className="py-12 text-(--home-muted)">
                                                {channel.tracked
                                                    ? `No ${channel.label} publications in the archive yet.`
                                                    : `${channel.label} circulars are not in the archive yet.`}
                                            </p>
                                        )}
                                    </motion.div>
                                </AnimatePresence>
                            </div>
                        )}
                    </div>
                </Reveal>
            </div>
        </section>
    );
}

function Footer() {
    return (
        <footer className="relative overflow-hidden">
            <div className="relative h-[clamp(12rem,28vw,20rem)] opacity-35">
                <AsciiField
                    scenes={['crossing']}
                    cell={12}
                    gain={0.9}
                    className="absolute inset-0 size-full"
                />
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-(--home-ground) via-transparent to-(--home-ground)"
                />
            </div>
            <div className="mx-auto flex max-w-[1320px] flex-col gap-8 px-6 pb-12 md:flex-row md:items-center md:justify-between lg:px-10">
                <img
                    src="/brand/sahkarai-lockup-paper.svg"
                    alt="SahkarAI"
                    width={478}
                    height={442}
                    className="h-auto w-28"
                />
                <p className="max-w-md text-sm leading-[1.6] text-(--home-muted)">
                    General information only — not legal, tax, compliance or
                    other professional advice.
                </p>
                <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm whitespace-nowrap text-(--home-muted)">
                    {NAV.map((item) => (
                        <a
                            key={item.href}
                            href={item.href}
                            className="hover:text-(--home-ink)"
                        >
                            {item.label}
                        </a>
                    ))}
                    <Link href="/login" className="hover:text-(--home-ink)">
                        Sign in
                    </Link>
                </div>
            </div>
        </footer>
    );
}

export default function Welcome({ news }: { news: NewsChannel[] }) {
    return (
        <MotionConfig reducedMotion="user">
            <Head title="The intelligence layer for India's credit cooperatives">
                <meta name="description" content={MISSION} />
            </Head>

            <div className="sahkar-home min-h-screen antialiased selection:bg-sky-200">
                <Header />
                <main>
                    <Hero />
                    <Marquee />
                    <Pillars />
                    <Products />
                    <About />
                    <News channels={news} />
                </main>
                <Footer />
            </div>
        </MotionConfig>
    );
}
