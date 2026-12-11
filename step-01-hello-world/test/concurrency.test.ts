import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Every request in the 2026-07-28 spec describes itself: its protocol
// version and client details travel in _meta, and the method and tool
// name are repeated in headers. There is no session to set up first.
function callGreet(name: string, id: number): Promise<Response> {
  return exports.default.fetch("https://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": "tools/call",
      "mcp-name": "greet",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: {
        _meta: {
          "io.modelcontextprotocol/protocolVersion": "2026-07-28",
          "io.modelcontextprotocol/clientCapabilities": {},
          "io.modelcontextprotocol/clientInfo": { name: "vitest", version: "1.0.0" },
        },
        name: "greet",
        arguments: { name },
      },
    }),
  });
}

describe("greet under concurrency", () => {
  it("keeps 20 concurrent calls separate", async () => {
    const names = Array.from({ length: 20 }, (_, i) => `User${i}`);

    // Fire all 20 at once, so they overlap inside the same Worker.
    const responses = await Promise.all(names.map((name, i) => callGreet(name, i)));

    for (const [i, response] of responses.entries()) {
      expect(response.status).toBe(200);
      const body = (await response.json()) as {
        id: number;
        result: { structuredContent: { greeting: string } };
      };
      // Each reply must carry its own request ID and its own name, never another's.
      expect(body.id).toBe(i);
      expect(body.result.structuredContent.greeting).toContain(`Hello, ${names[i]}!`);
      for (const other of names) {
        if (other !== names[i]) {
          expect(body.result.structuredContent.greeting).not.toContain(`${other}!`);
        }
      }
    }
  });
});
