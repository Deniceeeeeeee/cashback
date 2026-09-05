import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  serverExternalPackages: ["tesseract.js", "tesseract.js-core"],
  experimental: {
    devtoolSegmentExplorer: false
  }
};

export default nextConfig;
