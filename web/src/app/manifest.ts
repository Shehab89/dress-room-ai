import type { MetadataRoute } from "next";

export const dynamic = "force-static";

// Lets people install Dress Room on their home screen and open it full screen like an app.
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: "Dress Room AI",
        short_name: "Dress Room",
        description: "Your wardrobe stylist: outfits from your own clothes for the weather and your plans.",
        start_url: "/today/",
        scope: "/",
        display: "standalone",
        orientation: "portrait",
        background_color: "#F4F7F6",
        theme_color: "#1A2E4C",
        icons: [
            { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
    };
}
