import type { MotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import { SHAPES } from './halftone-shapes';
import type { ShapeName } from './halftone-shapes';

/*
 * Recognisable silhouettes printed as a halftone — the identity's image
 * direction — on an offset dot grid, coloured along the brand ramp. One
 * shared pool of dots: they assemble from scatter when first seen, breathe,
 * catch a passing shimmer, shy away from the cursor, and swirl from one
 * shape to the next as a scroll-linked progress moves.
 */

const STOPS: Array<[number, [number, number, number]]> = [
    [0, [2, 132, 199]],
    [0.25, [14, 165, 233]],
    [0.45, [13, 148, 136]],
    [0.65, [16, 185, 129]],
    [1, [5, 150, 105]],
];
const BUCKETS = 20;
const COLORS = Array.from({ length: BUCKETS }, (_, b) => {
    const t = b / (BUCKETS - 1);

    for (let i = 0; i < STOPS.length - 1; i++) {
        const [t0, c0] = STOPS[i];
        const [t1, c1] = STOPS[i + 1];

        if (t <= t1) {
            const f = (t - t0) / (t1 - t0);

            return `rgb(${c0.map((a, j) => Math.round(a + (c1[j] - a) * f)).join(',')})`;
        }
    }

    return 'rgb(5,150,105)';
});
const MASK = 200;

type Target = { x: number; y: number; r: number; c: number };

function rng(seed: number) {
    return () => {
        seed = (seed + 0x6d2b79f5) | 0;
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const masks = new Map<ShapeName, Uint8ClampedArray>();

function mask(name: ShapeName): Uint8ClampedArray {
    const cached = masks.get(name);

    if (cached) {
        return cached;
    }

    const canvas = document.createElement('canvas');
    canvas.width = MASK;
    canvas.height = MASK;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#fff';
    SHAPES[name](ctx);
    const data = ctx.getImageData(0, 0, MASK, MASK).data;
    const alpha = new Uint8ClampedArray(MASK * MASK);

    for (let i = 0; i < alpha.length; i++) {
        alpha[i] = data[i * 4 + 3];
    }

    masks.set(name, alpha);

    return alpha;
}

function coverage(
    alpha: Uint8ClampedArray,
    mx: number,
    my: number,
    spread: number,
) {
    let sum = 0;
    let n = 0;

    for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
            const x = Math.round(mx + dx * spread);
            const y = Math.round(my + dy * spread);

            if (x >= 0 && y >= 0 && x < MASK && y < MASK) {
                sum += alpha[y * MASK + x];
            }

            n++;
        }
    }

    return sum / (n * 255);
}

function targetsFor(
    name: ShapeName,
    w: number,
    h: number,
    pitch: number,
    fit: number,
): Target[] {
    const alpha = mask(name);
    const size = Math.min(w, h) * fit;
    const ox = (w - size) / 2;
    const oy = (h - size) / 2;
    const scale = MASK / size;
    const out: Target[] = [];

    for (let row = 0, y = pitch / 2; y < h; row++, y += pitch * 0.866) {
        for (let x = pitch / 2 + (row % 2 ? pitch / 2 : 0); x < w; x += pitch) {
            const mx = (x - ox) * scale;
            const my = (y - oy) * scale;

            if (mx < -2 || my < -2 || mx > MASK + 2 || my > MASK + 2) {
                continue;
            }

            const cov = coverage(alpha, mx, my, pitch * scale * 0.33);

            if (cov > 0.08) {
                out.push({
                    x,
                    y,
                    r: pitch * 0.44 * Math.sqrt(cov),
                    c: Math.min(
                        1,
                        Math.max(
                            0,
                            0.88 * ((x - ox) / size) + 0.12 * ((y - oy) / size),
                        ),
                    ),
                });
            }
        }
    }

    const cx = w / 2;
    const cy = h / 2;
    out.sort(
        (a, b) =>
            Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx),
    );

    return out;
}

export default function HalftoneMorph({
    shapes,
    progress,
    pitch = 9,
    fit = 0.78,
    className,
}: {
    shapes: ShapeName[];
    progress?: MotionValue<number>;
    pitch?: number;
    fit?: number;
    className?: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const key = shapes.join(',');

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas) {
            return;
        }

        const ctx = canvas.getContext('2d')!;
        const names = key.split(',') as ShapeName[];
        const reduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        let w = 0;
        let h = 0;
        let dpr = 1;
        let sets: Target[][] = [];
        let count = 0;
        let seeds: Float32Array = new Float32Array(0);
        let scatter: Float32Array = new Float32Array(0);
        let assembleStart = -1;
        let visible = false;
        let raf = 0;
        let last = 0;
        const start = performance.now();
        const pointer = { x: -9999, y: -9999 };

        const build = () => {
            const rect = canvas.getBoundingClientRect();
            w = rect.width;
            h = rect.height;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.floor(w * dpr));
            canvas.height = Math.max(1, Math.floor(h * dpr));
            const p = Math.max(5, Math.min(pitch, Math.min(w, h) / 40));
            sets = names.map((name) => targetsFor(name, w, h, p, fit));
            count = Math.max(...sets.map((set) => set.length));
            const random = rng(count + names.length * 7919);
            seeds = new Float32Array(count);
            scatter = new Float32Array(count * 2);

            for (let i = 0; i < count; i++) {
                seeds[i] = random();
                scatter[i * 2] = random() * w;
                scatter[i * 2 + 1] = random() * h;
            }

            draw(performance.now());
        };

        const at = (set: Target[], i: number): Target => {
            if (i < set.length) {
                return set[i];
            }

            const twin = set[Math.floor((i * 2654435761) % set.length)] ?? {
                x: w / 2,
                y: h / 2,
                r: 0,
                c: 0.45,
            };

            return { ...twin, r: 0 };
        };

        const scrub = () => {
            if (names.length === 1 || !progress) {
                return { a: 0, b: 0, mix: 0 };
            }

            const s = Math.max(
                0,
                Math.min(names.length - 1, progress.get() * names.length - 0.5),
            );
            const a = Math.floor(s);
            const f = s - a;

            return {
                a,
                b: Math.min(names.length - 1, a + 1),
                mix: Math.max(0, Math.min(1, (f - 0.2) / 0.6)),
            };
        };

        const ease = (v: number) =>
            v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;

        function draw(now: number) {
            if (!count) {
                return;
            }

            const t = reduced ? 0 : (now - start) / 1000;
            const { a, b, mix } = scrub();
            const assemble =
                reduced || assembleStart < 0
                    ? reduced
                        ? 1
                        : 0
                    : Math.min(1, (now - assembleStart) / 1800);
            const sweep = ((t * 0.18) % 1.6) - 0.3;
            const paths: Path2D[] = Array.from(
                { length: BUCKETS },
                () => new Path2D(),
            );

            for (let i = 0; i < count; i++) {
                const seed = seeds[i];
                const from = at(sets[a], i);
                const to = at(sets[b], i);
                const local = ease(
                    Math.max(0, Math.min(1, (mix - seed * 0.35) / 0.65)),
                );
                let x = from.x + (to.x - from.x) * local;
                let y = from.y + (to.y - from.y) * local;
                let r = from.r + (to.r - from.r) * local;
                const c = from.c + (to.c - from.c) * local;

                if (local > 0 && local < 1) {
                    const swirl = Math.sin(local * Math.PI) * (40 + seed * 60);
                    const angle =
                        Math.atan2(y - h / 2, x - w / 2) + Math.PI / 2;
                    x += Math.cos(angle) * swirl;
                    y += Math.sin(angle) * swirl;
                }

                const gather = ease(
                    Math.max(0, Math.min(1, (assemble - seed * 0.4) / 0.6)),
                );
                x = scatter[i * 2] + (x - scatter[i * 2]) * gather;
                y = scatter[i * 2 + 1] + (y - scatter[i * 2 + 1]) * gather;
                r *= 0.35 + 0.65 * gather;

                if (!reduced) {
                    r *=
                        0.84 +
                        0.16 * Math.sin(t * 1.7 - (x + y) * 0.018 + seed * 2);
                    const band = (x / w + y / h) / 2 - sweep;
                    r *= 1 + 0.16 * Math.exp(-((band / 0.05) ** 2));
                    const dx = x - pointer.x;
                    const dy = y - pointer.y;
                    const d = Math.hypot(dx, dy);

                    if (d < 90 && d > 0.01) {
                        const push = (1 - d / 90) ** 2 * 26;
                        x += (dx / d) * push;
                        y += (dy / d) * push;
                        r *= 1 + (1 - d / 90) * 0.5;
                    }
                }

                if (r < 0.35) {
                    continue;
                }

                const bucket = Math.round(
                    Math.max(0, Math.min(1, c)) * (BUCKETS - 1),
                );
                paths[bucket].moveTo(x + r, y);
                paths[bucket].arc(x, y, r, 0, Math.PI * 2);
            }

            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            ctx.clearRect(0, 0, w, h);

            for (let bucket = 0; bucket < BUCKETS; bucket++) {
                ctx.fillStyle = COLORS[bucket];
                ctx.fill(paths[bucket]);
            }
        }

        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);

            if (now - last < 16) {
                return;
            }

            last = now;
            draw(now);
        };

        const ro = new ResizeObserver(build);
        ro.observe(canvas);
        const io = new IntersectionObserver(
            ([entry]) => {
                visible = entry.isIntersecting;

                if (visible && assembleStart < 0) {
                    assembleStart = performance.now();
                }

                if (visible && !reduced && !raf) {
                    raf = requestAnimationFrame(loop);
                } else if (!visible) {
                    cancelAnimationFrame(raf);
                    raf = 0;
                }
            },
            { threshold: 0.2 },
        );
        io.observe(canvas);

        const onMove = (event: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            pointer.x = event.clientX - rect.left;
            pointer.y = event.clientY - rect.top;
        };
        const onLeave = () => {
            pointer.x = -9999;
            pointer.y = -9999;
        };
        canvas.addEventListener('pointermove', onMove);
        canvas.addEventListener('pointerleave', onLeave);
        const unsubscribe =
            reduced && progress
                ? progress.on('change', () => draw(performance.now()))
                : undefined;

        return () => {
            cancelAnimationFrame(raf);
            ro.disconnect();
            io.disconnect();
            canvas.removeEventListener('pointermove', onMove);
            canvas.removeEventListener('pointerleave', onLeave);
            unsubscribe?.();
        };
    }, [key, progress, pitch, fit]);

    return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
