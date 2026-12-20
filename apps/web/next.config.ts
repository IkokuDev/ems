import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Optional build-output directory. Defaults to `.next`; set `NEXT_DIST_DIR` to
  // run a second dev server (e.g. presentation mode) alongside the first
  // without the two instances sharing one build directory.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  // Internal workspace packages are consumed as TypeScript source.
  transpilePackages: ["@ems/ui", "@ems/config", "@ems/domain"],
  // Linting and formatting are enforced by the root ESLint/Prettier pipeline.
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
