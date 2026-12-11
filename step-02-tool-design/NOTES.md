Live MCP URL: https://learn-mcp-step-02.mail2muhammadahkam.workers.dev/mcp

# Step 02 notes

## What I built

- Four notes tools (`list_notes`, `get_note`, `create_note`, `delete_note`) in `src/server.ts`, stored in the Workers KV namespace `learn-mcp-step-02-notes` (binding `NOTES`).
- A deliberately bad tool in `src/bad-tool.ts` (never registered) and the comparison in [tool-design-comparison.md](tool-design-comparison.md).
- Tests in `test/notes.test.ts` (create, list, read, delete, missing note, bad input, paging, 20 concurrent creates).

## Tool selection tests

Prompts that don't name a tool. Expected tool in brackets. Fill in what each client picked.

| # | Prompt | Expected | Claude | ChatGPT |
| --- | --- | --- | --- | --- |
| 1 | Jot this down: called Ali at Karachi Foods, he wants our price list by Friday. | create_note | ✅ create_note | ✅ create_note |
| 2 | What notes have I saved so far? | list_notes | ✅ list_notes | ✅ list_notes |
| 3 | What exactly did I write about Karachi Foods? | list_notes, then get_note | ✅ quoted both notes' full text | ✅ returned the full note text |
| 4 | Remember that Lahore Traders asked for a 5% discount on bulk rice orders. | create_note | ✅ create_note | ✅ create_note |
| 5 | Remove the Lahore Traders note, it's sorted now. | list_notes, then delete_note (with a confirmation) | ✅ loaded the tools on demand, then delete_note (no confirmation shown) | ✅ delete_note, after "Requested permission" (destructiveHint worked) |

## Practice questions

Practice: 1 B, 2 C, 3 B, 4 D, 5 A, 6 D, 7 B, 8 A, 9 C, 10 D. Score 6/10 (missed 2, 3, 6, 7).

## Reflection

- What I learned: learned basics of MCP
- What was hard and how I got past it: Fine not that hard, i just missed KV explanation.
- What I will learn next on my own: i wanna learn autherization and better mcp designs
