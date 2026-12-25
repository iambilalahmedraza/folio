import type { NextConfig } from "next";

const config: NextConfig = {
  // These load optional files at runtime, so they must not be bundled.
  serverExternalPackages: ["happy-dom", "mammoth"],
};

export default config;
