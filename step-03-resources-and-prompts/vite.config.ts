import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";

// cf builds and runs the Worker through Cloudflare's Vite plugin,
// which reads cloudflare.config.ts and runs the code in workerd.
export default defineConfig({
  plugins: [cloudflare()],
});
