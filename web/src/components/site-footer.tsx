import Link from "next/link";

export function SiteFooter() {
    return (
        <footer className="border-t border-[#1A2E4C]/10 bg-white">
            <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#636E72]">
                <p>© {new Date().getFullYear()} Dress Room AI</p>
                <nav className="flex gap-6">
                    <Link href="/privacy" className="hover:text-[#1A2E4C]">Privacy</Link>
                    <Link href="/onboarding" className="hover:text-[#1A2E4C]">Get started</Link>
                </nav>
            </div>
        </footer>
    );
}
