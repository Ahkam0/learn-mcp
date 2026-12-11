import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// The factory. createMcpHandler calls it once per request, so every request
// gets its own server and nothing is shared between users.
export function createServer(): McpServer {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "0.1.0" });

  server.registerTool(
    "greet",
    {
      title: "Greet someone",
      description:
        "Say hello to a person by name. Use this when the user asks you to greet, welcome or say hi to someone.",
      inputSchema: z.object({
        name: z
          .string()
          .trim()
          .min(1)
          .max(100)
          .describe("The name of the person to greet, for example \"Ayesha\"."),
      }),
      outputSchema: z.object({ greeting: z.string() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Welcome to Stockroom's first MCP server.`;
      // Text for the model to read, plus the same data as structured content.
      return {
        content: [{ type: "text", text: greeting }],
        structuredContent: { greeting },
      };
    },
  );

  server.registerTool(
    "get_time",
    {
      title: "Get the current time",
      description:
        "Get the current date and time, optionally in a given time zone. Use this when the user asks what time or date it is, anywhere in the world.",
      inputSchema: z.object({
        timezone: z
          .string()
          .max(64)
          .optional()
          .describe(
            "An IANA time zone name such as \"Asia/Karachi\" or \"America/New_York\". Leave it out for UTC.",
          ),
      }),
      outputSchema: z.object({
        timezone: z.string(),
        iso: z.string(),
        formatted: z.string(),
      }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    async ({ timezone }) => {
      const tz = timezone ?? "UTC";
      const now = new Date();
      let formatted: string;
      try {
        formatted = new Intl.DateTimeFormat("en-GB", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "long",
        }).format(now);
      } catch {
        // A clear, recoverable error: the model can retry with a valid name.
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: `"${tz}" is not a valid IANA time zone. Try a name like "Asia/Karachi" or "Europe/London".`,
            },
          ],
        };
      }
      return {
        content: [{ type: "text", text: `It is ${formatted} (${tz}).` }],
        structuredContent: { timezone: tz, iso: now.toISOString(), formatted },
      };
    },
  );

  return server;
}
