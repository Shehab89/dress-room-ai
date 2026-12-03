import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand-logo";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
    title: "Privacy | Dress Room AI",
    description: "How Dress Room AI handles your photos and profile.",
};

// Plain-language summary of how the app currently handles data.
// Have this reviewed before launch and keep it in step with the code.
export default function PrivacyPage() {
    return (
        <div className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C] flex flex-col">
            <header className="bg-white border-b border-[#1A2E4C]/5">
                <div className="max-w-3xl mx-auto px-6 py-4"><BrandLogo /></div>
            </header>
            <main className="flex-grow max-w-3xl mx-auto px-6 py-12 space-y-8">
                <h1 className="text-3xl font-bold" style={{ fontFamily: "var(--font-montserrat)" }}>Privacy</h1>

                <section className="space-y-2">
                    <h2 className="text-xl font-bold">Your profile stays on your device</h2>
                    <p className="text-[#636E72]">Your name, measurements, style choices and master photo are saved in your browser only. We do not have user accounts yet, so this information is not stored on our servers. Clearing your browser data removes it.</p>
                </section>

                <section className="space-y-2">
                    <h2 className="text-xl font-bold">How your photo is used</h2>
                    <p className="text-[#636E72]">When you upload a photo, it is sent to our AI engine to estimate your body proportions. When you try on an item, your photo and a description of the item are sent to Google&apos;s Gemini API to generate the image. Our engine processes photos in memory and does not save them. Google&apos;s handling of data sent to the Gemini API is described in Google&apos;s own terms.</p>
                </section>

                <section className="space-y-2">
                    <h2 className="text-xl font-bold">Shopping links</h2>
                    <p className="text-[#636E72]">&quot;Shop This Look&quot; opens the retailer&apos;s website. Some links may be affiliate links, which means we may earn a commission at no extra cost to you. The retailer&apos;s own privacy policy applies on their site.</p>
                </section>
            </main>
            <SiteFooter />
        </div>
    );
}
