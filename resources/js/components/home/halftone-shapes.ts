/*
 * Silhouettes for the halftone morph. Each draws white on a transparent
 * 200 x 200 canvas; knockouts use destination-out. They are meant to be read
 * at a glance — a document with a check, a rupee coin, a padlock, people —
 * and are then printed as dots in the brand ramp by HalftoneMorph.
 */

type Draw = (ctx: CanvasRenderingContext2D) => void;

function knock(ctx: CanvasRenderingContext2D, paint: () => void) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = '#000';
    ctx.strokeStyle = '#000';
    paint();
    ctx.restore();
}

function stroke(
    ctx: CanvasRenderingContext2D,
    width: number,
    path: () => void,
) {
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    path();
    ctx.stroke();
}

const compliance: Draw = (ctx) => {
    // a page with its corner folded, lines of text, and a checked seal
    ctx.beginPath();
    ctx.moveTo(42, 18);
    ctx.lineTo(118, 18);
    ctx.lineTo(150, 50);
    ctx.lineTo(150, 168);
    ctx.quadraticCurveTo(150, 178, 140, 178);
    ctx.lineTo(52, 178);
    ctx.quadraticCurveTo(42, 178, 42, 168);
    ctx.closePath();
    ctx.fill();
    knock(ctx, () => {
        stroke(ctx, 5, () => {
            ctx.moveTo(118, 18);
            ctx.lineTo(118, 50);
            ctx.lineTo(150, 50);
        });
        [
            [62, 70, 70],
            [62, 90, 58],
            [62, 110, 66],
            [62, 130, 40],
        ].forEach(([x, y, w]) => ctx.fillRect(x, y, w, 8));
        ctx.beginPath();
        ctx.arc(146, 150, 44, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.beginPath();
    ctx.arc(146, 150, 36, 0, Math.PI * 2);
    ctx.fill();
    knock(ctx, () =>
        stroke(ctx, 10, () => {
            ctx.moveTo(129, 151);
            ctx.lineTo(141, 163);
            ctx.lineTo(164, 139);
        }),
    );
};

const taxation: Draw = (ctx) => {
    // a rupee coin
    ctx.beginPath();
    ctx.arc(100, 100, 86, 0, Math.PI * 2);
    ctx.fill();
    knock(ctx, () => {
        stroke(ctx, 5, () => ctx.arc(100, 100, 74, 0, Math.PI * 2));
        ctx.fillRect(64, 44, 74, 15);
        ctx.fillRect(64, 71, 74, 15);
        stroke(ctx, 15, () => {
            ctx.moveTo(70, 51);
            ctx.lineTo(94, 51);
            ctx.quadraticCurveTo(124, 51, 124, 79);
            ctx.quadraticCurveTo(124, 108, 94, 108);
            ctx.lineTo(72, 108);
            ctx.lineTo(126, 156);
        });
    });
};

const security: Draw = (ctx) => {
    // a padlock
    ctx.strokeStyle = '#fff';
    stroke(ctx, 17, () => {
        ctx.moveTo(64, 98);
        ctx.lineTo(64, 72);
        ctx.arc(100, 72, 36, Math.PI, 0);
        ctx.lineTo(136, 98);
    });
    ctx.beginPath();
    ctx.roundRect(40, 92, 120, 92, 16);
    ctx.fill();
    knock(ctx, () => {
        ctx.beginPath();
        ctx.arc(100, 128, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(94, 128, 12, 30);
    });
};

function person(
    ctx: CanvasRenderingContext2D,
    x: number,
    top: number,
    scale: number,
) {
    ctx.beginPath();
    ctx.arc(x, top, 19 * scale, 0, Math.PI * 2);
    ctx.fill();
    const y = top + 32 * scale;
    const w = 36 * scale;
    ctx.beginPath();
    ctx.moveTo(x - w, 186);
    ctx.lineTo(x - w, y + 26 * scale);
    ctx.quadraticCurveTo(x - w, y, x, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + 26 * scale);
    ctx.lineTo(x + w, 186);
    ctx.closePath();
    ctx.fill();
}

const capacity: Draw = (ctx) => {
    // people, the middle one stepping up
    person(ctx, 48, 86, 0.82);
    person(ctx, 152, 86, 0.82);
    knock(ctx, () => {
        ctx.lineWidth = 14;
        ctx.strokeStyle = '#000';
        ctx.beginPath();
        ctx.arc(100, 52, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(56, 84, 88, 110);
    });
    person(ctx, 100, 52, 1.05);
};

const loans: Draw = (ctx) => {
    // stacks of coins, rising
    // three stacks of coins, each taller, with a gap between every coin
    [
        [36, 2],
        [100, 4],
        [164, 6],
    ].forEach(([x, n]) => {
        for (let i = 0; i < n; i++) {
            ctx.beginPath();
            ctx.roundRect(x - 27, 168 - i * 22, 54, 15, 7.5);
            ctx.fill();
        }
    });
    ctx.strokeStyle = '#fff';
    stroke(ctx, 12, () => {
        ctx.moveTo(18, 104);
        ctx.lineTo(64, 70);
        ctx.lineTo(98, 86);
        ctx.lineTo(166, 22);
    });
    stroke(ctx, 12, () => {
        ctx.moveTo(136, 22);
        ctx.lineTo(166, 22);
        ctx.lineTo(166, 52);
    });
};

const audit: Draw = (ctx) => {
    // a ledger under a magnifying glass
    ctx.beginPath();
    ctx.roundRect(22, 30, 112, 140, 10);
    ctx.fill();
    knock(ctx, () => {
        for (let i = 0; i < 6; i++) {
            ctx.fillRect(36, 50 + i * 19, 84, 6);
        }

        ctx.beginPath();
        ctx.arc(118, 104, 52, 0, Math.PI * 2);
        ctx.fill();
    });
    ctx.strokeStyle = '#fff';
    stroke(ctx, 14, () => ctx.arc(118, 104, 40, 0, Math.PI * 2));
    stroke(ctx, 22, () => {
        ctx.moveTo(148, 134);
        ctx.lineTo(180, 168);
    });
    stroke(ctx, 10, () => {
        ctx.moveTo(100, 105);
        ctx.lineTo(113, 118);
        ctx.lineTo(137, 92);
    });
};

const video: Draw = (ctx) => {
    // a screen with play
    ctx.beginPath();
    ctx.roundRect(14, 38, 172, 116, 18);
    ctx.fill();
    knock(ctx, () => {
        ctx.beginPath();
        ctx.moveTo(84, 70);
        ctx.lineTo(84, 122);
        ctx.lineTo(128, 96);
        ctx.closePath();
        ctx.fill();
    });
    ctx.fillRect(84, 160, 32, 8);
    ctx.beginPath();
    ctx.roundRect(60, 168, 80, 10, 5);
    ctx.fill();
};

const education: Draw = (ctx) => {
    // a mortarboard
    ctx.beginPath();
    ctx.moveTo(100, 40);
    ctx.lineTo(188, 80);
    ctx.lineTo(100, 120);
    ctx.lineTo(12, 80);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(50, 104);
    ctx.lineTo(50, 146);
    ctx.quadraticCurveTo(100, 176, 150, 146);
    ctx.lineTo(150, 104);
    ctx.lineTo(100, 127);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fff';
    stroke(ctx, 5, () => {
        ctx.moveTo(176, 86);
        ctx.lineTo(176, 140);
    });
    ctx.beginPath();
    ctx.arc(176, 146, 9, 0, Math.PI * 2);
    ctx.fill();
};

const news: Draw = (ctx) => {
    // a folded newspaper
    ctx.beginPath();
    ctx.roundRect(24, 30, 152, 140, 10);
    ctx.fill();
    knock(ctx, () => {
        ctx.fillRect(40, 66, 120, 5);

        for (let i = 0; i < 4; i++) {
            ctx.fillRect(40, 84 + i * 18, 52, 6);
        }

        for (let i = 2; i < 4; i++) {
            ctx.fillRect(104, 84 + i * 18, 56, 6);
        }

        ctx.fillRect(40, 48, 4, 4);
    });
};

export const SHAPES = {
    compliance,
    taxation,
    security,
    capacity,
    loans,
    audit,
    video,
    education,
    news,
} satisfies Record<string, Draw>;

export type ShapeName = keyof typeof SHAPES;
