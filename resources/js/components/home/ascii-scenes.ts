/*
 * Fields for the homepage's ASCII dither. Each scene maps a normalised point
 * (x, y in 0..1, y down) and a time t in seconds to an intensity v (0..1) and
 * a ramp position c (0..1). Colour runs along the identity's gradient axis:
 * sky on the left, teal where things cross, emerald on the right.
 */

export type Sample = { v: number; c: number };
export type SceneFn = (
    x: number,
    y: number,
    t: number,
    aspect: number,
) => Sample;

const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export function hash(a: number, b = 0): number {
    let h = Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);

    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The identity's gradient axis, (230, 200) → (570, 360), in page space. */
const axis = (x: number, y: number) => clamp(0.86 * x + 0.14 * y);

/** Two figures' paths, crossing once in the middle. */
const crossing: SceneFn = (x, y, t, aspect) => {
    let best: Sample = {
        v: 0.05 + 0.05 * Math.sin(x * 9 + t * 0.3) * Math.sin(y * 7 - t * 0.21),
        c: axis(x, y),
    };

    for (const dir of [-1, 1]) {
        const k = 3.4;
        const th = Math.tanh((x - 0.5) * k);
        const yc =
            0.5 + dir * 0.3 * th + 0.018 * Math.sin(x * 7 + t * 0.7 * dir);
        const slope = (0.3 * k * (1 - th * th)) / aspect;
        const d = Math.abs(y - yc) / Math.sqrt(1 + slope * slope);
        const w = 0.045 + 0.02 * Math.cos((x - 0.5) * 3);
        const core = Math.exp(-((d / w) ** 2));
        const flow = 0.5 + 0.5 * Math.sin(x * aspect * 16 - t * 2.4 * -dir);
        const v = core * (0.55 + 0.45 * flow);

        if (v > best.v) {
            best = { v, c: axis(x, y) };
        }
    }

    // where they meet
    const m = Math.hypot((x - 0.5) * aspect, y - 0.5);
    const pulse =
        Math.exp(-((m / 0.06) ** 2)) * (0.75 + 0.25 * Math.sin(t * 1.6));

    if (pulse > best.v) {
        best = { v: pulse, c: 0.45 };
    }

    return best;
};

export const SCENES = {
    crossing,
} satisfies Record<string, SceneFn>;

export type SceneName = keyof typeof SCENES;
