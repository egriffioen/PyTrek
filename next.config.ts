import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build a minimal self-contained server (.next/standalone) for the Docker image.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Off because the saved dev cache breaks Tailwind: after a restart, the
    // @tailwindcss/turbopack loader stops noticing new classes in .tsx files
    // (e.g. a new `h-9` never got CSS). Costs a slower `npm run dev` start.
    turbopackFileSystemCacheForDev: false,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
