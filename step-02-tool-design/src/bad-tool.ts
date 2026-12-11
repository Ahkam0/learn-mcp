import type { McpServer } from "@modelcontextprotocol/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

// ⚠️ A DELIBERATELY BAD tool, kept only to compare with create_note in
// server.ts. It is never registered on the live server: nothing calls
// registerBadNotesTool. See tool-design-comparison.md for what is wrong.
export function registerBadNotesTool(server: McpServer): void {
  server.registerTool(
    "notes", // Vague: doesn't say what it does, and holds no word a user would say.
    {
      // No title and no description: the model must guess from the name alone.
      inputSchema: z.object({
        action: z.string(), // Any string: "add", "save", "create", "delete"...?
        data: z.string().optional(), // What goes here? No limit, no description.
        id: z.string().optional(), // Any string, even "", passes.
      }),
      // No outputSchema and no annotations: the host can't tell a read from a delete.
    },
    async ({ action, data, id }) => {
      if (action === "create") {
        const newId = String(Date.now()); // Two calls in the same millisecond collide.
        await env.NOTES.put(`note:${newId}`, data ?? "");
        return { content: [{ type: "text", text: "ok" }] }; // No ID: the model can't refer to the note later.
      }
      if (action === "delete") {
        await env.NOTES.delete(`note:${id}`);
        return { content: [{ type: "text", text: "ok" }] }; // "ok" even if the note never existed.
      }
      // An opaque failure the model can't recover from.
      throw new Error("bad action");
    },
  );
}
