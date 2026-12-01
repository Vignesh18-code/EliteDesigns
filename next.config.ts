import path from "node:path";
import type { NextConfig } from "next";

// This app sits inside another project that has its own lockfile, so pin the
// workspace root here; otherwise Turbopack resolves modules from the parent folder.
const projectRoot = path.resolve(__dirname);
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  ...(basePath ? { basePath } : {}),
  trailingSlash: true,
  turbopack: {
    root: projectRoot,
  },
  outputFileTracingRoot: projectRoot,
  images: {
    unoptimized: true,
    // The client logo marquee renders at quality 90.
    qualities: [75, 90],
  },
};

export default nextConfig;
