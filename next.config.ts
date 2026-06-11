import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/almanac", destination: "/records", permanent: true }];
  },
};

export default nextConfig;
