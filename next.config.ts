import type { NextConfig } from "next";

// PREVIEW=1 builds a static copy with relative asset paths, so it can be
// opened from any folder (used for the private claude.ai preview).
const preview = process.env.PREVIEW === "1";

const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  ...(preview ? { assetPrefix: "./" } : {}),
};

export default nextConfig;
