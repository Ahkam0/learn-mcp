import { createMcpHandler } from "agents/mcp/server";
import { createServer } from "./server";

// Built once, when the Worker starts. The handler holds no request data:
// on every request it calls createServer() to get a brand-new MCP server.
// We hand each server a way to say "the notes changed", which publishes
// notifications/resources/list_changed to every open subscriptions/listen
// stream. The bus is in this Worker copy's memory, so only listeners
// connected to the same copy hear it (fine for this step; see NOTES.md).
const mcpHandler = createMcpHandler(
  () => createServer(() => mcpHandler.notify.resourcesChanged()),
  { route: "/mcp" },
);

export default {
  async fetch(request, env, ctx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      return mcpHandler(request, env, ctx);
    }
    // Anything else gets a short hint instead of a blank 404.
    return new Response("learn-mcp-step-03: the MCP endpoint is at /mcp\n", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
} satisfies ExportedHandler<Env>;
