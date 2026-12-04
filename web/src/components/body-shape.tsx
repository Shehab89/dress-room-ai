import type { Build } from "@/lib/wardrobe";

// Widths (shoulders, waist, hips) of a simple front silhouette, per body type.
const SHAPES: Record<Build, { men: [number, number, number]; women: [number, number, number] }> = {
    slim: { men: [30, 19, 22], women: [26, 17, 24] },
    average: { men: [36, 27, 29], women: [30, 22, 31] },
    athletic: { men: [46, 25, 29], women: [34, 21, 30] },
    curvy: { men: [38, 32, 36], women: [32, 21, 42] },
    heavy: { men: [42, 44, 41], women: [38, 38, 44] },
};

/** A small, neutral body outline that shows the shape of each body type. */
export function BodyShape({ build, woman, className = "" }: { build: Build; woman: boolean; className?: string }) {
    const [s, w, h] = SHAPES[build][woman ? "women" : "men"];
    const c = 30;
    const torso = [
        `M ${c - s / 2} 26`,
        `Q ${c} 20 ${c + s / 2} 26`,
        `L ${c + w / 2} 52`,
        `Q ${c + h / 2} 56 ${c + h / 2} 63`,
        `L ${c + Math.max(h / 2 - 3, 4)} 97`,
        `L ${c + 2} 97 L ${c} 70 L ${c - 2} 97`,
        `L ${c - Math.max(h / 2 - 3, 4)} 97`,
        `L ${c - h / 2} 63`,
        `Q ${c - h / 2} 56 ${c - w / 2} 52 Z`,
    ].join(" ");
    const arm = (side: 1 | -1) => `M ${c + (side * s) / 2} 27 Q ${c + side * (s / 2 + 3)} 44 ${c + side * (Math.max(w, h) / 2 + 4)} 60`;
    return (
        <svg viewBox="0 0 60 100" className={className} aria-hidden="true">
            <circle cx={c} cy={11} r={7} fill="currentColor" />
            <rect x={c - 2.5} y={17} width={5} height={5} rx={1.5} fill="currentColor" />
            <path d={torso} fill="currentColor" />
            <path d={arm(1)} stroke="currentColor" strokeWidth={4.5} strokeLinecap="round" fill="none" />
            <path d={arm(-1)} stroke="currentColor" strokeWidth={4.5} strokeLinecap="round" fill="none" />
        </svg>
    );
}
