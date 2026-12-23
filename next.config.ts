import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The GitHub page refreshes itself after release, and needs the content files to do it.
  outputFileTracingIncludes: { "/*": ["./content/**/*"] },
  images: {
    formats: ["image/avif", "image/webp"],
  },
};

export default nextConfig;
