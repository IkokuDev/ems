import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Internal workspace packages are consumed as TypeScript source.
  transpilePackages: ["@ems/ui", "@ems/config", "@ems/domain"],
  // Linting and formatting are enforced by the root ESLint/Prettier pipeline.
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
