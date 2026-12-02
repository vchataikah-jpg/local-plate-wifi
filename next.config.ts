import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  outputFileTracingIncludes: {
    "/": ["./migrations/**/*.sql"],
    "/**": ["./migrations/**/*.sql"],
  },
};

export default nextConfig;
