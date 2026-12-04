import type { Build } from "@/lib/wardrobe";

// Half-widths of a front silhouette: shoulders, chest, waist, hips, thighs, and arm thickness.
type Dims = { sh: number; ch: number; wa: number; hi: number; th: number; arm: number };
const SHAPES: Record<Build, { men: Dims; women: Dims }> = {
    slim: { men: { sh: 19, ch: 14, wa: 11, hi: 12.5, th: 8, arm: 4.6 }, women: { sh: 16, ch: 13, wa: 9.5, hi: 14, th: 8, arm: 4.2 } },
    average: { men: { sh: 22, ch: 17, wa: 15, hi: 16, th: 10, arm: 5.6 }, women: { sh: 18, ch: 15, wa: 12, hi: 18, th: 10, arm: 4.8 } },
    athletic: { men: { sh: 27, ch: 21, wa: 14, hi: 16, th: 11, arm: 7.2 }, women: { sh: 21, ch: 16, wa: 12, hi: 17.5, th: 10.5, arm: 5.6 } },
    curvy: { men: { sh: 23, ch: 20, wa: 19, hi: 21, th: 12, arm: 6.5 }, women: { sh: 18, ch: 17, wa: 11.5, hi: 24, th: 13, arm: 5.2 } },
    heavy: { men: { sh: 25, ch: 24, wa: 26, hi: 23, th: 13.5, arm: 8 }, women: { sh: 21, ch: 22, wa: 21, hi: 25, th: 14, arm: 7 } },
};

const C = 40; // centre line

/** Right half of the body outline (head excluded), mirrored to make the full shape. */
function torsoPath({ sh, ch, wa, hi, th }: Dims): string {
    const R = (x: number) => C + x, L = (x: number) => C - x;
    const right = [
        `M ${C} 30`,
        `L ${R(4)} 30`,
        `C ${R(5)} 34 ${R(sh - 6)} 35 ${R(sh - 1)} 39`,
        `C ${R(sh + 1)} 41 ${R(ch + 1)} 47 ${R(ch)} 54`,
        `C ${R(ch - 0.5)} 64 ${R(wa)} 70 ${R(wa)} 78`,
        `C ${R(wa)} 86 ${R(hi)} 90 ${R(hi)} 98`,
        `C ${R(hi)} 104 ${R(th + 2)} 110 ${R(th + 1)} 122`,
        `C ${R(th)} 132 ${R(Math.max(th * 0.55, 5))} 142 ${R(5.5)} 154`,
        `L ${R(1.2)} 154`,
        `C ${R(1.5)} 140 ${R(1.2)} 120 ${C} 108`,
    ];
    const left = [
        `C ${L(1.2)} 120 ${L(1.5)} 140 ${L(1.2)} 154`,
        `L ${L(5.5)} 154`,
        `C ${L(Math.max(th * 0.55, 5))} 142 ${L(th)} 132 ${L(th + 1)} 122`,
        `C ${L(th + 2)} 110 ${L(hi)} 104 ${L(hi)} 98`,
        `C ${L(hi)} 90 ${L(wa)} 86 ${L(wa)} 78`,
        `C ${L(wa)} 70 ${L(ch - 0.5)} 64 ${L(ch)} 54`,
        `C ${L(ch + 1)} 47 ${L(sh + 1)} 41 ${L(sh - 1)} 39`,
        `C ${L(sh - 6)} 35 ${L(5)} 34 ${L(4)} 30`,
        "Z",
    ];
    return [...right, ...left].join(" ");
}

function armPath({ sh, wa, hi, arm }: Dims, side: 1 | -1): string {
    const x = (d: number) => C + side * d;
    const out = Math.max(wa, hi) + arm / 2 + 2.5;
    return `M ${x(sh - arm / 2)} 41 C ${x(sh + 2)} 56 ${x(out)} 70 ${x(out)} 96`;
}

/** A soft, friendly body outline that shows the shape of each body type. */
export function BodyShape({ build, woman, className = "" }: { build: Build; woman: boolean; className?: string }) {
    const d = SHAPES[build][woman ? "women" : "men"];
    return (
        <svg viewBox="0 0 80 160" className={className} aria-hidden="true">
            <g fill="currentColor" stroke="currentColor">
                <path d={armPath(d, 1)} fill="none" strokeWidth={d.arm} strokeLinecap="round" />
                <path d={armPath(d, -1)} fill="none" strokeWidth={d.arm} strokeLinecap="round" />
                <path d={torsoPath(d)} strokeWidth={0} />
                {woman && <ellipse cx={C} cy={6.5} rx={6} ry={5} strokeWidth={0} />}
                <ellipse cx={C} cy={17} rx={woman ? 8.5 : 9} ry={11} strokeWidth={0} />
            </g>
        </svg>
    );
}
