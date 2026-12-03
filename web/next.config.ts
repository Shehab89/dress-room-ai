import type { NextConfig } from "next";

// STATIC_EXPORT=1 builds plain HTML/JS files (out/) for static hosting such as
// a Render static site. Everything runs in the browser, so nothing is lost.
const staticExport = !!process.env.STATIC_EXPORT;

const nextConfig: NextConfig = {
  reactCompiler: true,
  ...(staticExport
    ? { output: "export", trailingSlash: true }
    : {
        // Old routes from the try-on prototype (static hosts can't redirect).
        async redirects() {
          return [
            { source: "/onboarding", destination: "/start", permanent: false },
            { source: "/dashboard", destination: "/today", permanent: false },
          ];
        },
      }),
};

export default nextConfig;
