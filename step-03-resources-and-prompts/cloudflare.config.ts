import { bindings, defineConfig } from "cf/config";
// Importing the entry point (instead of naming its path) lets cf type the
// Worker's exports, which the tests call as exports.default.
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

// Replaces wrangler.jsonc: the same settings, but typed and checked by tsc.
export default defineConfig({
  worker: {
    // Each bootcamp step deploys as its own Worker,
    // so earlier steps stay live while they are graded.
    name: "learn-mcp-step-03",
    // The day this step was created, in UTC. No nodejs_compat flag:
    // Node.js compatibility is on by default for dates from 2026-08-04.
    compatibilityDate: "2026-12-11",
    entrypoint,
    observability: { enabled: true },
    env: {
      // Where the notes live: this step's own KV namespace, learn-mcp-step-03-notes.
      NOTES: bindings.kv({ id: "0cc63f10857e4a2d835c8a5bb8ec50b3" }),
    },
  },
});
