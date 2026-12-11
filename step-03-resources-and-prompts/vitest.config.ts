import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// Runs the tests inside the real Workers runtime.
// config: true reads cloudflare.config.ts, so tests get the same KV binding.
export default defineConfig({
  plugins: [cloudflareTest({ config: true })],
});
