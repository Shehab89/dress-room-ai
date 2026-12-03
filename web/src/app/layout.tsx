import type { Metadata } from "next";
import { Inter, Montserrat } from "next/font/google";
import "./globals.css";

// ==========================================
// Root Layout Configuration
// ==========================================
// We use the 'Inter' font for a clean, modern, minimalist aesthetic.
// This typography choice maximizes readability and aligns with high-end fashion branding.
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

// Montserrat is used for headings via `var(--font-montserrat)`.
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });

// Global metadata injected into the <head> of the HTML document for SEO and browser tabs.
export const metadata: Metadata = {
    title: "Dress Room AI | Your Virtual Stylist",
    description: "Advanced AI-driven fashion consulting and high-fidelity virtual try-ons.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`${inter.variable} ${montserrat.variable} antialiased`}>
            {/* - antialiased: Smooths font rendering at the sub-pixel level.
              - min-h-screen: Ensures the body always takes up at least 100% of the viewport height.
              - bg-slate-50: A very subtle off-white background to make images pop out more than standard white.
              - text-slate-900: Deep slate text for high contrast without the harshness of pure black.
            */}
            <body className={`${inter.className} min-h-screen bg-slate-50 text-slate-900 flex flex-col`} suppressHydrationWarning>
                
                {/* The <main> tag acts as the primary content wrapper. 
                  flex-grow pushes the footer (when added later) to the bottom of the screen.
                */}
                <main className="flex-grow">
                    {children}
                </main>
                
            </body>
        </html>
    );
}