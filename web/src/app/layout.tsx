import type { Metadata, Viewport } from "next";
import { Inter, Montserrat, IBM_Plex_Sans_Arabic } from "next/font/google";
import { StoreProvider } from "@/lib/store";
import { ServiceWorker } from "@/components/service-worker";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap" });
// Arabic UI font; used automatically when the language is Arabic.
const arabic = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "500", "600", "700"], variable: "--font-arabic", display: "swap" });

export const metadata: Metadata = {
    title: "Dress Room AI | Your wardrobe stylist",
    description: "Get a daily outfit from the clothes you already own, based on the weather and your plans. In English and Arabic.",
    applicationName: "Dress Room",
    appleWebApp: { capable: true, title: "Dress Room", statusBarStyle: "default" },
    icons: {
        icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
        apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
    },
};

export const viewport: Viewport = {
    themeColor: "#1A2E4C",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    return (
        <html lang="en" className={`${inter.variable} ${montserrat.variable} ${arabic.variable} antialiased`} suppressHydrationWarning>
            <body className="min-h-screen bg-[#F4F7F6] text-[#1A2E4C]" suppressHydrationWarning>
                <StoreProvider>{children}</StoreProvider>
                <ServiceWorker />
            </body>
        </html>
    );
}
