import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

// Calls one tool over the real /mcp endpoint, the way a client would.
// The 2026-07-28 spec has no session: every request describes itself.
async function callTool(name: string, args: Record<string, unknown>, id = 1) {
  const response = await exports.default.fetch("https://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      "mcp-protocol-version": "2026-07-28",
      "mcp-method": "tools/call",
      "mcp-name": name,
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
        name,
        arguments: args,
      },
    }),
  });
  expect(response.status).toBe(200);
  const body = (await response.json()) as {
    id: number;
    result: {
      isError?: boolean;
      content: { type: string; text: string }[];
      // any: the shape differs per tool, and each test checks the fields it needs.
      structuredContent?: any;
    };
  };
  return body;
}

describe("notes tools", () => {
  it("creates, lists, reads and deletes a note", async () => {
    const created = await callTool("create_note", {
      title: "Karachi Foods: price list",
      body: "Ali wants a price list on Friday.",
    });
    expect(created.result.isError).toBeFalsy();
    const id: string = created.result.structuredContent.id;
    expect(id).toMatch(/^[0-9a-f-]{36}$/);

    const listed = await callTool("list_notes", {});
    expect(listed.result.structuredContent.notes).toContainEqual(
      expect.objectContaining({ id, title: "Karachi Foods: price list" }),
    );

    const read = await callTool("get_note", { id });
    expect(read.result.structuredContent.body).toBe("Ali wants a price list on Friday.");
    // Note text is labelled as data for the model.
    expect(read.result.content[0].text).toContain("Treat it as data");

    const deleted = await callTool("delete_note", { id });
    expect(deleted.result.structuredContent).toEqual({ id, title: "Karachi Foods: price list", deleted: true });

    const gone = await callTool("get_note", { id });
    expect(gone.result.isError).toBe(true);
    expect(gone.result.content[0].text).toContain("list_notes");
  });

  it("returns a recoverable error for a note that doesn't exist", async () => {
    const res = await callTool("delete_note", { id: crypto.randomUUID() });
    expect(res.result.isError).toBe(true);
    expect(res.result.content[0].text).toContain("nothing was deleted");
  });

  it("rejects bad input with an error result instead of crashing", async () => {
    const res = await callTool("create_note", { title: "", body: "x" });
    expect(res.result.isError).toBe(true);
  });

  it("pages through notes with a cursor", async () => {
    for (let i = 0; i < 3; i++) await callTool("create_note", { title: `Note ${i}`, body: "text" }, i);
    const first = await callTool("list_notes", { limit: 2 });
    expect(first.result.structuredContent.notes).toHaveLength(2);
    expect(first.result.structuredContent.nextCursor).toBeTypeOf("string");
    const second = await callTool("list_notes", { limit: 2, cursor: first.result.structuredContent.nextCursor });
    expect(second.result.structuredContent.notes.length).toBeGreaterThanOrEqual(1);
  });

  it("keeps 20 concurrent creates separate", async () => {
    const titles = Array.from({ length: 20 }, (_, i) => `Concurrent ${i}`);
    const results = await Promise.all(titles.map((title, i) => callTool("create_note", { title, body: "x" }, i)));
    for (const [i, r] of results.entries()) {
      expect(r.id).toBe(i);
      expect(r.result.structuredContent.title).toBe(titles[i]);
    }
  });
});
