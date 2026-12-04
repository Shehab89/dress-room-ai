import { useId } from "react";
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

const SKIN = "#F2C7A5", SKIN_SHADE = "#E3AE88", HAIR = "#4A3426", SHOE = "#2D2A32";
const OUTFIT = {
    men: { top: "#7C9CBF", topShade: "#6A89AB", bottom: "#2F3E57" },
    women: { top: "#F49C8A", topShade: "#E7867A", bottom: "#3B4A6B" },
};

/** A small, friendly flat illustration of a person with this body type. */
export function BodyShape({ build, woman, className = "" }: { build: Build; woman: boolean; className?: string }) {
    const d = SHAPES[build][woman ? "women" : "men"];
    const o = OUTFIT[woman ? "women" : "men"];
    const id = useId().replace(/[^a-zA-Z0-9]/g, "");
    const body = torsoPath(d);
    const clip = (name: string, y1: number, y2: number) => (
        <clipPath id={`${name}${id}`}><rect x={0} y={y1} width={80} height={y2 - y1} /></clipPath>
    );
    return (
        <svg viewBox="0 0 80 160" className={className} aria-hidden="true">
            <defs>
                {clip("top", 34, 95)}
                {clip("sleeve", 30, 60)}
                {clip("legs", 95, 151)}
            </defs>
            <ellipse cx={C} cy={155} rx={18 + d.hi * 0.4} ry={3.5} fill="#1A2E4C" opacity={0.08} />
            {woman && <path d={`M ${C - 10} 16 C ${C - 13} 30 ${C - 11} 38 ${C - 6} 40 L ${C + 6} 40 C ${C + 11} 38 ${C + 13} 30 ${C + 10} 16 Z`} fill={HAIR} />}
            {/* arms: skin, with sleeves */}
            {([1, -1] as const).map((side) => (
                <g key={side} fill="none" strokeLinecap="round">
                    <path d={armPath(d, side)} stroke={SKIN} strokeWidth={d.arm} />
                    <path d={armPath(d, side)} stroke={o.topShade} strokeWidth={d.arm + 0.6} clipPath={`url(#sleeve${id})`} />
                </g>
            ))}
            <path d={body} fill={SKIN} />
            <path d={body} fill={o.top} clipPath={`url(#top${id})`} />
            <path d={`M ${C - 4} 34 Q ${C} 39 ${C + 4} 34`} fill={SKIN_SHADE} />
            <path d={body} fill={o.bottom} clipPath={`url(#legs${id})`} />
            <rect x={C - d.wa - 1} y={93} width={(d.wa + 1) * 2} height={3} rx={1.5} fill={o.bottom} opacity={0.9} />
            <ellipse cx={C - 4} cy={153} rx={5.5} ry={2.8} fill={SHOE} />
            <ellipse cx={C + 4} cy={153} rx={5.5} ry={2.8} fill={SHOE} />
            <rect x={C - 3.5} y={24} width={7} height={9} rx={3} fill={SKIN_SHADE} />
            <ellipse cx={C} cy={17} rx={woman ? 8.5 : 9} ry={10.5} fill={SKIN} />
            {woman
                ? <path d={`M ${C - 9} 17 C ${C - 10} 4 ${C + 10} 4 ${C + 9} 17 C ${C + 5} 11 ${C - 3} 9 ${C - 9} 17 Z`} fill={HAIR} />
                : <path d={`M ${C - 9} 15 C ${C - 10} 4 ${C + 10} 4 ${C + 9} 15 C ${C + 6} 10 ${C - 6} 10 ${C - 9} 15 Z`} fill={HAIR} />}
            <circle cx={C - 3.2} cy={18} r={1} fill={HAIR} />
            <circle cx={C + 3.2} cy={18} r={1} fill={HAIR} />
            <path d={`M ${C - 2.5} 22 Q ${C} 24 ${C + 2.5} 22`} stroke={HAIR} strokeWidth={0.9} fill="none" strokeLinecap="round" />
            <circle cx={C - 5.5} cy={21} r={1.6} fill="#F3A08C" opacity={0.6} />
            <circle cx={C + 5.5} cy={21} r={1.6} fill="#F3A08C" opacity={0.6} />
        </svg>
    );
}
