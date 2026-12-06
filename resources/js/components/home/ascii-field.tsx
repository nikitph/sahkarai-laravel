import type { MotionValue } from 'motion/react';
import { useEffect, useRef } from 'react';
import { hash, SCENES } from './ascii-scenes';
import type { SceneName } from './ascii-scenes';

/*
 * A live ASCII dither of one or more scenes. Intensity is ordered-dithered
 * (4x4 Bayer) onto a character ramp and coloured from the brand's five-stop
 * gradient. Glyphs are pre-rendered into an atlas so a frame is one drawImage
 * per cell. Several scenes can be scrubbed by a scroll-linked progress value;
 * a band of rows occasionally slips sideways, like a signal catching.
 */

const CHARS = ' .·:-=+*%#@';
const LEVELS = CHARS.length;
const BUCKETS = 24;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(
    (v) => v / 16 - 0.5,
);
const STOPS: Array<[number, [number, number, number]]> = [
    [0, [2, 132, 199]],
    [0.25, [14, 165, 233]],
    [0.45, [13, 148, 136]],
    [0.65, [16, 185, 129]],
    [1, [5, 150, 105]],
];

function rampColor(t: number): string {
    for (let i = 0; i < STOPS.length - 1; i++) {
        const [t0, c0] = STOPS[i];
        const [t1, c1] = STOPS[i + 1];

        if (t <= t1) {
            const f = (t - t0) / (t1 - t0);

            return `rgb(${c0.map((a, j) => Math.round(a + (c1[j] - a) * f)).join(',')})`;
        }
    }

    return 'rgb(5,150,105)';
}

function buildAtlas(cw: number, ch: number, dpr: number) {
    const atlas = document.createElement('canvas');
    atlas.width = Math.ceil(cw * dpr * LEVELS);
    atlas.height = Math.ceil(ch * dpr * BUCKETS);
    const ctx = atlas.getContext('2d')!;
    ctx.scale(dpr, dpr);
    ctx.font = `700 ${Math.round(ch * 0.82)}px ui-monospace, "SF Mono", Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let b = 0; b < BUCKETS; b++) {
        ctx.fillStyle = rampColor(b / (BUCKETS - 1));

        for (let l = 1; l < LEVELS; l++) {
            ctx.fillText(CHARS[l], l * cw + cw / 2, b * ch + ch / 2 + 0.5);
        }
    }

    return atlas;
}

export default function AsciiField({
    scenes,
    progress,
    cell = 13,
    interactive = false,
    glitch = true,
    gain = 1,
    className,
}: {
    scenes: SceneName[];
    progress?: MotionValue<number>;
    cell?: number;
    interactive?: boolean;
    glitch?: boolean;
    gain?: number;
    className?: string;
}) {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const key = scenes.join(',');

    useEffect(() => {
        const canvas = canvasRef.current;

        if (!canvas) {
            return;
        }

        const ctx = canvas.getContext('2d')!;
        const fns = key.split(',').map((name) => SCENES[name as SceneName]);
        const reduced = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        const ch = cell;
        const cw = Math.round(cell * 0.62);
        let dpr = 1;
        let cols = 0;
        let rows = 0;
        let atlas: HTMLCanvasElement | null = null;
        let visible = false;
        let raf = 0;
        let last = 0;
        const start = performance.now();
        const pointer = { x: -1, y: -1, energy: 0 };

        const resize = () => {
            const rect = canvas.getBoundingClientRect();
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.floor(rect.width * dpr));
            canvas.height = Math.max(1, Math.floor(rect.height * dpr));
            cols = Math.ceil(rect.width / cw);
            rows = Math.ceil(rect.height / ch);
            atlas = buildAtlas(cw, ch, dpr);
            draw(reduced ? 6 : (performance.now() - start) / 1000);
        };

        const sceneMix = () => {
            if (fns.length === 1 || !progress) {
                return { a: 0, b: 0, mix: 0 };
            }

            const s = Math.max(
                0,
                Math.min(fns.length - 1, progress.get() * fns.length - 0.5),
            );
            const a = Math.floor(s);
            const f = s - a;
            const mix = Math.max(0, Math.min(1, (f - 0.3) / 0.4));

            return {
                a,
                b: Math.min(fns.length - 1, a + 1),
                mix: mix * mix * (3 - 2 * mix),
            };
        };

        function draw(t: number) {
            if (!atlas) {
                return;
            }

            const w = canvas!.width / dpr;
            const h = canvas!.height / dpr;
            const aspect = w / h;
            const { a, b, mix } = sceneMix();
            const g = Math.floor(t * 1.3);
            const glitchOn = glitch && !reduced && hash(g, 1) > 0.62;
            const band = hash(g, 2) * rows;
            const bandH = 1 + hash(g, 3) * 4;
            const shift = Math.round((hash(g, 4) - 0.5) * 14);
            const sw = cw * dpr;
            const sh = ch * dpr;

            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, canvas!.width, canvas!.height);

            for (let j = 0; j < rows; j++) {
                const slip =
                    glitchOn && j >= band && j < band + bandH ? shift : 0;
                const y = (j + 0.5) / rows;

                for (let i = 0; i < cols; i++) {
                    const x = (i + slip + 0.5) / cols;
                    let s = fns[a](x, y, t, aspect);

                    if (mix > 0) {
                        const s2 = fns[b](x, y, t, aspect);
                        s = {
                            v: s.v * (1 - mix) + s2.v * mix,
                            c: mix < 0.5 ? s.c : s2.c,
                        };
                    }

                    let v = s.v * gain;

                    if (pointer.energy > 0.01) {
                        const d = Math.hypot(
                            (x - pointer.x) * aspect,
                            y - pointer.y,
                        );
                        v +=
                            pointer.energy *
                            0.45 *
                            Math.exp(-((d / 0.09) ** 2)) *
                            (0.6 + 0.4 * Math.sin(d * 70 - t * 9));
                    }

                    const level = Math.floor(
                        Math.max(
                            0,
                            Math.min(1, v + BAYER[(j & 3) * 4 + (i & 3)] / 5),
                        ) *
                            (LEVELS - 1) +
                            0.5,
                    );

                    if (level <= 0) {
                        continue;
                    }

                    const bucket = Math.round(
                        Math.max(0, Math.min(1, s.c)) * (BUCKETS - 1),
                    );
                    ctx.drawImage(
                        atlas,
                        level * sw,
                        bucket * sh,
                        sw,
                        sh,
                        i * sw,
                        j * sh,
                        sw,
                        sh,
                    );
                }
            }
        }

        const loop = (now: number) => {
            raf = requestAnimationFrame(loop);

            if (now - last < 33) {
                return;
            }

            last = now;
            pointer.energy *= 0.94;
            draw((now - start) / 1000);
        };

        const startLoop = () => {
            if (!reduced && visible && !raf) {
                raf = requestAnimationFrame(loop);
            }
        };

        const stopLoop = () => {
            cancelAnimationFrame(raf);
            raf = 0;
        };

        const ro = new ResizeObserver(resize);
        ro.observe(canvas);
        const io = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;

            if (visible) {
                startLoop();
            } else {
                stopLoop();
            }
        });
        io.observe(canvas);

        const onMove = (event: PointerEvent) => {
            const rect = canvas.getBoundingClientRect();
            const px = (event.clientX - rect.left) / rect.width;
            const py = (event.clientY - rect.top) / rect.height;

            if (px < 0 || px > 1 || py < 0 || py > 1) {
                return;
            }

            pointer.x = px;
            pointer.y = py;
            pointer.energy = 1;
        };

        if (interactive) {
            window.addEventListener('pointermove', onMove, { passive: true });
        }

        const unsubscribe =
            reduced && progress
                ? progress.on('change', () => draw(6))
                : undefined;

        return () => {
            stopLoop();
            ro.disconnect();
            io.disconnect();
            window.removeEventListener('pointermove', onMove);
            unsubscribe?.();
        };
    }, [key, progress, cell, interactive, glitch, gain]);

    return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
