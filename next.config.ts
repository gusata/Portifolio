import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Pin the project root: a package-lock.json in a parent folder would otherwise be taken as the root.
  turbopack: { root: __dirname },
};

export default nextConfig;
