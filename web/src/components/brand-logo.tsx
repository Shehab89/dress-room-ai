import Link from "next/link";

// Single brand mark used on every page so the logo and colours stay consistent.
export function BrandLogo({ size = "md", href = "/" }: { size?: "sm" | "md"; href?: string | null }) {
    const mark = size === "sm" ? "w-8 h-8" : "w-10 h-10";
    const text = size === "sm" ? "text-xl" : "text-2xl";
    const content = (
        <span className="flex items-center gap-2">
            <span className={`relative ${mark} flex items-center justify-center`} aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" className={mark}>
                    <path d="M12 2C10.8954 2 10 2.89543 10 4C10 5.10457 10.8954 6 12 6C13.1046 6 14 6.89543 14 8V9L3 16C2.44772 16.4142 2.77614 17.5 3.55279 17.5H12" stroke="#1A2E4C" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M12 17.5H20.4472C21.2239 17.5 21.5523 16.4142 21 16L12 9" stroke="#A29BFE" strokeWidth="2" strokeLinejoin="round" />
                </svg>
                <svg viewBox="0 0 24 24" fill="none" className="w-1/2 h-1/2 text-[#FF7F50] absolute top-0 right-0">
                    <path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5L12 2Z" fill="currentColor" />
                </svg>
            </span>
            <span className={`${text} font-bold tracking-tight text-[#1A2E4C]`} style={{ fontFamily: "var(--font-montserrat)" }}>
                Dress Room <span className="text-[#FF7F50]">AI</span>
            </span>
        </span>
    );
    return href ? <Link href={href} aria-label="Dress Room AI home">{content}</Link> : content;
}
