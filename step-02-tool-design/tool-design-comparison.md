# Bad vs good: the same "save a note" tool, designed twice

The model never reads our code. It picks a tool and fills in its arguments only from the tool's **name, description and schema**, so those are the real interface. Below, the same job is done by a badly designed tool (`notes` in [`src/bad-tool.ts`](src/bad-tool.ts), never registered) and a well designed one (`create_note` in [`src/server.ts`](src/server.ts)).

| What the model sees | Bad: `notes` | Good: `create_note` | Why it matters |
| --- | --- | --- | --- |
| **Name** | `notes` | `create_note` | Some clients (claude.ai among them) search tool names for the user's words. "Save a note" matches `create_note`; `notes` could be a read, a write or a delete. |
| **Description** | none | Says what it does, gives a Stockroom example, says when to use it and that it returns the new ID | With no description the model guesses. A clear one means the right tool gets picked, and siblings (`list_notes`, `get_note`) aren't confused with it. |
| **Input schema** | `action` is any string, `data` and `id` are optional free text | Only `title` (1 to 120 characters) and `body` (1 to 4,000), both required and described | With a free-text `action`, the model may send "add" or "save" and fail. Tight fields stop bad calls before they run. |
| **One job or many** | One tool creates *and* deletes, picked by `action` | One tool per action | Reads, writes and deletes share one set of annotations in the bad version, so the host can't ask "are you sure?" only for deletes. The Anthropic Directory rejects tools that mix reads and writes. |
| **Annotations** | none, so the host must assume the worst | `readOnlyHint: false`, `destructiveHint: false`, `idempotentHint: false` (and `delete_note` is `destructiveHint: true`) | Hosts use these to decide when to ask the user first. |
| **Result** | `"ok"` | A short sentence plus `structuredContent` with the new note's `id`, title, body and date, matching an `outputSchema` | After "ok", the model has no ID to read or delete the note later. Structured output also lets code and widgets use the result reliably. |
| **Errors** | Throws `"bad action"`; deleting a missing note still says `"ok"` | Returns `isError` with a next step ("use list_notes to see the notes that exist") | A thrown error gives the model nothing to act on, and a false "ok" misleads the user. A recoverable error turns a dead end into a retry. |
| **IDs** | `Date.now()`, which collides when two notes are saved in the same millisecond | `crypto.randomUUID()`, checked as a UUID on input | Collisions silently overwrite notes. Many copies of the Worker run at once, so two saves in the same millisecond are realistic. |

## In one line

The good version gets called correctly more often because the model can tell **from the name and description alone** when to use it, the schema leaves no room for a wrong argument, and every result or error tells the model what it can do next.
