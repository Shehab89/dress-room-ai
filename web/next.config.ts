import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Old routes from the try-on prototype.
  async redirects() {
    return [
      { source: "/onboarding", destination: "/start", permanent: false },
      { source: "/dashboard", destination: "/today", permanent: false },
    ];
  },
};

export default nextConfig;
