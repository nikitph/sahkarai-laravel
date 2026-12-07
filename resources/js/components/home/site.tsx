import { Link, usePage } from '@inertiajs/react';
import { motion, useMotionValueEvent, useScroll } from 'motion/react';
import { useState } from 'react';
import type { ReactNode } from 'react';
import AsciiField from '@/components/home/ascii-field';

/*
 * The public site's shared chrome and type helpers: used by the homepage and
 * the resources page so both read as one site. Pages render inside
 * `.sahkar-home`, which carries the light-only tokens.
 */

export const EASE = [0.22, 1, 0.36, 1] as const;

export const NAV = [
    { href: '/#products', label: 'Products' },
    { href: '/#about', label: 'About us' },
    { href: '/#news', label: 'News' },
    { href: '/resources', label: 'Resources' },
];

export function Tag({ children }: { children: ReactNode }) {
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

export function Accent({ children }: { children: ReactNode }) {
    return (
        <span className="home-serif bg-gradient-to-r from-[#0284c7] via-[#0d9488] to-[#059669] bg-clip-text pr-[0.06em] text-transparent">
            {children}
        </span>
    );
}

export function Reveal({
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

export function SiteHeader() {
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

export function SiteFooter() {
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
