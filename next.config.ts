import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  typedRoutes: true,
  serverExternalPackages: ["tesseract.js", "tesseract.js-core"],
  outputFileTracingIncludes: {
    "/api/read-transaction": [
      "./ocr-data/**/*",
      "./node_modules/tesseract.js/**/*",
      "./node_modules/tesseract.js-core/**/*"
    ]
  },
  experimental: {
    devtoolSegmentExplorer: false
  }
};

export default nextConfig;
