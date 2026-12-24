import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactCompiler: true,
  // ParkEase became BrisPark on 24 Dec 2026. Old links to its case study still work.
  async redirects() {
    return [{ source: "/projects/parkease", destination: "/projects/brispark", permanent: true }];
  },
};

export default nextConfig;
