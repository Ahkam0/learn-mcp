Live MCP URL: https://learn-mcp-step-03.mail2muhammadahkam.workers.dev/mcp

# Step 03 notes

## What I built

- The step 02 notes server, copied as `learn-mcp-step-03` with its own KV namespace `learn-mcp-step-03-notes` (binding `NOTES`).
- The four notes tools from step 02, unchanged except that `create_note` and `delete_note` now announce that the resource list changed.
- A resource template `note://{id}` (`src/server.ts`): `resources/list` lists every note (first 100), `resources/read` returns the note as Markdown.
- One prompt, `summarize_notes`, with an optional `tag` argument.
- Tests in `test/notes.test.ts` (9 in total): the step 02 tool tests, plus list and read a note as a resource, a missing note, the prompt listed with its argument, and the prompt's message.

## Tooling: moved from Wrangler to the Cloudflare CLI (`cf`)

The bootcamp switched to `cf` 1.0 on 8 Dec 2026, so this step was converted after it was copied from step 02 (which stays on Wrangler):

- `npx cf migrate` turned `wrangler.jsonc` into a typed `cloudflare.config.ts` (same Worker name, date and KV namespace).
- The code is now built with Cloudflare's Vite plugin (`vite.config.ts`), and Wrangler was removed from the dev packages.
- Scripts: `npm run dev` runs `cf dev`, `npm run deploy` runs `cf deploy`, `npm run typecheck` runs `cf workers types && tsc` (types go to `.cloudflare/types`, which git ignores).
- The tests read `cloudflare.config.ts` through `cloudflareTest({ config: true })`. The typecheck and all 9 tests pass after the move.

## The three primitives: who decides?

| Primitive | Who picks it | In this server |
| --- | --- | --- |
| Tool | The **model** | `list_notes`, `get_note`, `create_note`, `delete_note` |
| Resource | The **app or the user** (like attaching a file) | `note://{id}`, one per note |
| Prompt | The **user** (from a menu) | `summarize_notes` |

## Watching the list-changed notification

When a note is created or deleted, the server calls `mcpHandler.notify.resourcesChanged()`, which sends `notifications/resources/list_changed` to every open `subscriptions/listen` stream.

**Why only clients with an open stream on the same handler hear it.** The spec (2026-07-28) has no sessions, so the server cannot push to a client out of the blue. A client that wants change news opens a `subscriptions/listen` request and keeps it open. The handler keeps those open streams on an in-memory "bus" inside one running copy of the Worker. Cloudflare runs many copies, so a note created on copy A is not announced to a listener connected to copy B. That is fine for this step, because the notification is only a hint ("refresh your list"), clients also re-list now and then, and nothing is lost if one is missed. A shared bus (for example a Durable Object, step 11) would fix it later.

Try it with `npm run dev` (`cf dev`) running. Replace `localhost:8787` below with the Local URL it prints (Vite's default is `http://localhost:5173`). Terminal 1 holds the stream open:

```bash
curl -N http://localhost:8787/mcp -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' -H 'mcp-protocol-version: 2026-07-28' -H 'mcp-method: subscriptions/listen' -d '{"jsonrpc":"2.0","id":1,"method":"subscriptions/listen","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":{"name":"curl","version":"1.0.0"}},"notifications":{"resourcesListChanged":true}}}'
```

Terminal 2 creates a note while that is open:

```bash
curl http://localhost:8787/mcp -H 'content-type: application/json' -H 'accept: application/json, text/event-stream' -H 'mcp-protocol-version: 2026-07-28' -H 'mcp-method: tools/call' -H 'mcp-name: create_note' -d '{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":{"name":"curl","version":"1.0.0"}},"name":"create_note","arguments":{"title":"Demo","body":"hello"}}}'
```

Terminal 1 first shows `notifications/subscriptions/acknowledged`, then `notifications/resources/list_changed` the moment the note is saved. (Checked locally on 11 Dec 2026.)

## Why prompts are rarely used, and how a skill differs

Prompts are still in the spec and not deprecated, but few clients show them well and few servers ship them. A prompt only runs when a **person** finds it in a menu and picks it, so the know-how inside it is wasted unless the user remembers it exists. Clients also show prompts differently (a slash menu, an attach menu, or not at all).

A **skill served over MCP** (step 10) is a set of instructions the **model** loads when the task needs it. The model sees a short description of each skill up front and reads the full skill only when it is relevant, so the user doesn't have to pick anything and the context stays small. Because it is read like a resource (`skill://...`), it works in any client that can read resources, and the same skill serves every chat. That is why skills have taken over the job prompts were meant for.

## Tool, resource or prompt?

| Feature | Kind | Why |
| --- | --- | --- |
| `list_notes` | Tool | The model needs to find notes on its own during a task. Read-only. |
| `get_note` | Tool | The model reads a note when the user asks about it. Kept as a tool, because not every client shows resources, so this is the portable path to the same data. |
| `create_note` | Tool | It changes data, so it must be a tool. |
| `delete_note` | Tool | It changes data (and is destructive), so it must be a tool. |
| `note://{id}` | Resource | Fixed data at an address that the user attaches on purpose, like attaching the Karachi Foods note to a chat. |
| `summarize_notes` | Prompt | A repeated request a manager picks from a menu. In step 10 this would be better as a skill. |

Nothing needs to move now. Later candidates: `summarize_notes` becomes a skill (step 10), and from step 4 every resource read must check that the signed-in user owns the note.

## Client tests

| Test | Claude | ChatGPT |
| --- | --- | --- |
| Note shows in the attach menu | | |
| Attached note's text reaches the chat | | |
| `summarize_notes` shows in a menu | | |
| Running it calls `list_notes` and `get_note` | | |

## Practice questions

(your answers here)

## Reflection

- What I learned:
- What was hard and how I got past it:
- What I will learn next on my own:
