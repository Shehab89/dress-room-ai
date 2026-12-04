import { useId } from "react";
import type { Shape } from "@/lib/wardrobe";

// Half-widths at shoulders, bust/chest, waist, hips and thighs, for an average-weight body.
type Dims = { sh: number; bu: number; wa: number; hi: number; th: number };
const BASE: Record<Shape, { women: Dims; men: Dims }> = {
    hourglass: { women: { sh: 15, bu: 14.5, wa: 10, hi: 15, th: 9.5 }, men: { sh: 18, bu: 16, wa: 12.5, hi: 16, th: 10 } },
    pear: { women: { sh: 13.5, bu: 13, wa: 11, hi: 17.5, th: 11 }, men: { sh: 16, bu: 14.5, wa: 14.5, hi: 16.5, th: 10.5 } },
    inverted: { women: { sh: 17.5, bu: 15.5, wa: 11.5, hi: 12.5, th: 8.5 }, men: { sh: 21, bu: 17.5, wa: 12.5, hi: 13, th: 9.5 } },
    rectangle: { women: { sh: 14.5, bu: 13.5, wa: 12.5, hi: 13.5, th: 9 }, men: { sh: 17.5, bu: 15, wa: 14.5, hi: 14.5, th: 9.5 } },
    apple: { women: { sh: 15, bu: 15.5, wa: 15.5, hi: 14.5, th: 9.5 }, men: { sh: 18.5, bu: 17.5, wa: 19, hi: 16.5, th: 10.5 } },
    trapezoid: { women: { sh: 16, bu: 14.5, wa: 11.5, hi: 13.5, th: 9 }, men: { sh: 19, bu: 16, wa: 13.5, hi: 14, th: 9.5 } },
};

const C = 40; // centre line. Real proportions: the legs are about half the height.

/** Outline of the body (no head or arms), top to bottom on the right, back up on the left. */
function bodyPath({ sh, bu, wa, hi, th }: Dims): string {
    const knee = th * 0.55 + 2.2, calf = th * 0.5 + 1.8;
    const R = (d: number) => (C + d).toFixed(2), L = (d: number) => (C - d).toFixed(2);
    return [
        `M ${R(3.5)} 26`,
        `C ${R(4)} 28 ${R(sh - 5)} 28 ${R(sh - 1)} 30`,
        `C ${R(sh + 0.5)} 32 ${R(bu + 0.5)} 35 ${R(bu)} 41`,
        `C ${R(bu - 0.5)} 48 ${R(wa)} 51 ${R(wa)} 56`,
        `C ${R(wa)} 62 ${R(hi)} 64 ${R(hi)} 70`,
        `C ${R(hi)} 76 ${R(th + 1)} 80 ${R(th)} 88`,
        `C ${R(th - 0.5)} 100 ${R(knee)} 108 ${R(knee)} 116`,
        `C ${R(calf)} 128 ${R(4.5)} 138 ${R(4)} 149`,
        `L ${R(1)} 149`,
        `C ${R(1.5)} 130 ${R(1.2)} 100 ${C} 82`,
        `C ${L(1.2)} 100 ${L(1.5)} 130 ${L(1)} 149`,
        `L ${L(4)} 149`,
        `C ${L(4.5)} 138 ${L(calf)} 128 ${L(knee)} 116`,
        `C ${L(knee)} 108 ${L(th - 0.5)} 100 ${L(th)} 88`,
        `C ${L(th + 1)} 80 ${L(hi)} 76 ${L(hi)} 70`,
        `C ${L(hi)} 64 ${L(wa)} 62 ${L(wa)} 56`,
        `C ${L(wa)} 51 ${L(bu - 0.5)} 48 ${L(bu)} 41`,
        `C ${L(bu + 0.5)} 35 ${L(sh + 0.5)} 32 ${L(sh - 1)} 30`,
        `C ${L(sh - 5)} 28 ${L(4)} 28 ${L(3.5)} 26`,
        "Z",
    ].join(" ");
}

function armPath({ sh, bu, wa, hi }: Dims, arm: number, s: 1 | -1): string {
    const x = (d: number) => (C + s * d).toFixed(2);
    return `M ${x(sh - arm / 2)} 31 C ${x(Math.max(sh, bu) + arm / 2 + 1)} 42 ${x(Math.max(bu, wa) + arm / 2 + 1.5)} 56 ${x(Math.max(wa, hi) + arm / 2 + 1.5)} 79`;
}

const SKIN = "#F2C7A5", SKIN_SHADE = "#E3AE88", HAIR = "#4A3426", SHOE = "#2D2A32";
const OUTFIT = {
    men: { top: "#7C9CBF", topShade: "#6A89AB", bottom: "#2F3E57" },
    women: { top: "#F49C8A", topShade: "#E7867A", bottom: "#3B4A6B" },
};

/**
 * A small, friendly flat illustration of a body shape. `full` scales it for weight
 * (1 = average, from BMI), widening the waist most, as weight gain does.
 */
export function BodyShape({ shape, woman, full = 1, className = "" }: { shape: Shape; woman: boolean; full?: number; className?: string }) {
    const b = BASE[shape][woman ? "women" : "men"];
    const mid = 1 + (full - 1) * 1.6;
    const d: Dims = { sh: b.sh * full ** 0.5, bu: b.bu * full, wa: b.wa * mid, hi: b.hi * full, th: b.th * full };
    const arm = (woman ? 4 : 4.8) * full;
    const o = OUTFIT[woman ? "women" : "men"];
    const id = useId().replace(/[^a-zA-Z0-9]/g, "");
    const body = bodyPath(d);
    const clip = (name: string, y1: number, y2: number) => (
        <clipPath id={`${name}${id}`}><rect x={0} y={y1} width={80} height={y2 - y1} /></clipPath>
    );
    return (
        <svg viewBox="0 0 80 160" className={className} aria-hidden="true">
            <defs>
                {clip("top", 28, 73)}
                {clip("sleeve", 26, 46)}
                {clip("legs", 73, 150)}
            </defs>
            <ellipse cx={C} cy={154} rx={13 + d.hi * 0.3} ry={3} fill="#1A2E4C" opacity={0.08} />
            {woman && <path d={`M ${C - 8.5} 12 C ${C - 11} 24 ${C - 10} 31 ${C - 6} 33 L ${C + 6} 33 C ${C + 10} 31 ${C + 11} 24 ${C + 8.5} 12 Z`} fill={HAIR} />}
            {([1, -1] as const).map((s) => (
                <g key={s} fill="none" strokeLinecap="round">
                    <path d={armPath(d, arm, s)} stroke={SKIN} strokeWidth={arm} />
                    <path d={armPath(d, arm, s)} stroke={o.topShade} strokeWidth={arm + 0.6} clipPath={`url(#sleeve${id})`} />
                </g>
            ))}
            <path d={body} fill={SKIN} />
            <path d={body} fill={o.top} clipPath={`url(#top${id})`} />
            <path d={`M ${C - 3.5} 28 Q ${C} 32 ${C + 3.5} 28`} fill={SKIN_SHADE} />
            <path d={body} fill={o.bottom} clipPath={`url(#legs${id})`} />
            <ellipse cx={C - 3.8} cy={151} rx={4.6} ry={2.4} fill={SHOE} />
            <ellipse cx={C + 3.8} cy={151} rx={4.6} ry={2.4} fill={SHOE} />
            <rect x={C - 3} y={19} width={6} height={9} rx={2.5} fill={SKIN_SHADE} />
            <ellipse cx={C} cy={13} rx={woman ? 7.6 : 8} ry={9.3} fill={SKIN} />
            {woman
                ? <path d={`M ${C - 8} 13 C ${C - 9} 1.5 ${C + 9} 1.5 ${C + 8} 13 C ${C + 4} 7.5 ${C - 3} 6 ${C - 8} 13 Z`} fill={HAIR} />
                : <path d={`M ${C - 8} 11 C ${C - 9} 1.5 ${C + 9} 1.5 ${C + 8} 11 C ${C + 5} 7 ${C - 5} 7 ${C - 8} 11 Z`} fill={HAIR} />}
            <circle cx={C - 2.9} cy={14} r={0.9} fill={HAIR} />
            <circle cx={C + 2.9} cy={14} r={0.9} fill={HAIR} />
            <path d={`M ${C - 2.2} 17.6 Q ${C} 19.4 ${C + 2.2} 17.6`} stroke={HAIR} strokeWidth={0.8} fill="none" strokeLinecap="round" />
            <circle cx={C - 5} cy={16.8} r={1.4} fill="#F3A08C" opacity={0.55} />
            <circle cx={C + 5} cy={16.8} r={1.4} fill="#F3A08C" opacity={0.55} />
        </svg>
    );
}
