import type { NextConfig } from "next";

const config: NextConfig = {
  // These load wasm or optional files at runtime, so they must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite", "happy-dom", "mammoth", "pg"],
};

export default config;
