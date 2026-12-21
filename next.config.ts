import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  devIndicators: false,
  serverExternalPackages: ["better-sqlite3"],
  // The bundled SQLite corpus must travel with every serverless function
  // (it is opened by filesystem path, so output tracing cannot see it).
  outputFileTracingIncludes: {
    "/*": ["./data/techstack.db"],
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
