import {
    animate,
    motion,
    useMotionValue,
    useReducedMotion,
    useTransform,
} from 'motion/react';
import type { MotionValue } from 'motion/react';
import { useEffect, useId } from 'react';

/*
 * The mark, assembling: both ribbons draw from their loops to the crossing,
 * then the two heads drop onto them. Geometry, gradients and shadows are
 * copied verbatim from the shipped sahkarai-lockup-paper.svg (the paper
 * shadows, since the homepage is light) — only the motion is new. An
 * optional scroll progress unwinds the ribbons again as the hero leaves.
 */

const LEFT =
    'M237.5 216.4A85 85 0 1 0 340.1 350.1L459.9 229.9A85 85 0 0 1 477.5 216.4';
const RIGHT =
    'M562.5 216.4A85 85 0 1 1 459.9 350.1L340.1 229.9A85 85 0 0 0 322.5 216.4';

export default function AnimatedMark({
    className,
    unwind,
    delay = 0.2,
}: {
    className?: string;
    unwind?: MotionValue<number>;
    delay?: number;
}) {
    const id = useId().replaceAll(':', '');
    const reduced = useReducedMotion();
    const draw = useMotionValue(reduced ? 1 : 0);
    const fallback = useMotionValue(0);
    const leave = unwind ?? fallback;
    const length = useTransform([draw, leave], ([d, l]: number[]) =>
        Math.max(0.001, d * (1 - Math.min(1, l * 1.6))),
    );
    const ribbonOpacity = useTransform(length, (value) =>
        value < 0.004 ? 0 : 1,
    );
    const headsOpacity = useTransform(leave, [0, 0.45], [1, 0]);
    const leftHeadX = useTransform(leave, [0, 0.6], [0, -60]);
    const rightHeadX = useTransform(leave, [0, 0.6], [0, 60]);

    useEffect(() => {
        if (reduced) {
            return;
        }

        const controls = animate(draw, 1, {
            delay,
            duration: 1.5,
            ease: [0.65, 0, 0.35, 1],
        });

        return () => controls.stop();
    }, [draw, delay, reduced]);

    const head = (
        x: number,
        gradient: string,
        ring: string,
        offsetX: MotionValue<number>,
        order: number,
    ) => (
        <motion.g style={{ x: offsetX, opacity: headsOpacity }}>
            <motion.g
                initial={reduced ? false : { y: -170, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{
                    delay: delay + 1.15 + order * 0.12,
                    type: 'spring',
                    stiffness: 260,
                    damping: 14,
                    mass: 0.9,
                }}
            >
                <g
                    transform={`translate(${x} 132)`}
                    filter={`url(#${id}-head-shadow)`}
                >
                    <circle r="34" fill={`url(#${id}-${gradient})`} />
                    <circle
                        r="34"
                        fill="none"
                        stroke={ring}
                        strokeWidth="2.5"
                        opacity=".45"
                    />
                    <ellipse
                        cx="-11"
                        cy="-13"
                        rx="11"
                        ry="7.5"
                        transform="rotate(-32)"
                        fill="#fff"
                        opacity=".16"
                    />
                </g>
            </motion.g>
        </motion.g>
    );

    return (
        <svg
            viewBox="161 100 478 324"
            role="img"
            aria-label="SahkarAI"
            className={className}
            overflow="visible"
        >
            <defs>
                <linearGradient
                    id={`${id}-ribbon`}
                    gradientUnits="userSpaceOnUse"
                    x1="230"
                    y1="200"
                    x2="570"
                    y2="360"
                >
                    <stop offset="0%" stopColor="#0284c7" />
                    <stop offset="25%" stopColor="#0ea5e9" />
                    <stop offset="45%" stopColor="#0d9488" />
                    <stop offset="65%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <linearGradient
                    id={`${id}-head-sky`}
                    gradientUnits="userSpaceOnUse"
                    x1="-121.2"
                    y1="-110"
                    x2="121.2"
                    y2="70"
                >
                    <stop offset="0%" stopColor="#7dd3fc" />
                    <stop offset="100%" stopColor="#0284c7" />
                </linearGradient>
                <linearGradient
                    id={`${id}-head-em`}
                    gradientUnits="userSpaceOnUse"
                    x1="-121.2"
                    y1="-110"
                    x2="121.2"
                    y2="70"
                >
                    <stop offset="0%" stopColor="#6ee7b7" />
                    <stop offset="100%" stopColor="#059669" />
                </linearGradient>
                <filter
                    id={`${id}-head-shadow`}
                    x="-60%"
                    y="-60%"
                    width="220%"
                    height="220%"
                >
                    <feDropShadow
                        dx="3"
                        dy="6"
                        stdDeviation="8"
                        floodColor="#0f172a"
                        floodOpacity=".2"
                    />
                </filter>
                <filter
                    id={`${id}-crossover`}
                    x="-35%"
                    y="-35%"
                    width="170%"
                    height="170%"
                >
                    <feDropShadow
                        dx="-4"
                        dy="4"
                        stdDeviation="6"
                        floodColor="#022c22"
                        floodOpacity=".28"
                    />
                </filter>
            </defs>
            <g transform="translate(0 15)">
                <motion.path
                    d={LEFT}
                    fill="none"
                    stroke={`url(#${id}-ribbon)`}
                    strokeWidth="44"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ pathLength: length, opacity: ribbonOpacity }}
                />
                <motion.path
                    d={RIGHT}
                    fill="none"
                    stroke={`url(#${id}-ribbon)`}
                    strokeWidth="44"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter={`url(#${id}-crossover)`}
                    style={{ pathLength: length, opacity: ribbonOpacity }}
                />
                {head(280, 'head-sky', '#38bdf8', leftHeadX, 0)}
                {head(520, 'head-em', '#34d399', rightHeadX, 1)}
            </g>
        </svg>
    );
}
