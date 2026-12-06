---
name: ai-wrapped
description: Create a private year-in-review from one provider’s chat history and local coding logs, with Instagram Stories, a LinkedIn carousel, and an offline viewer. Use when asked for an AI Wrapped or an annual recap of coding agent use.
---

# AI Wrapped

Run `python3 <skill-directory>/scripts/wrapped.py --provider openai --lang en --private-receipts` on the machine with the logs. Use `--provider anthropic` in Claude Code or when the user asks for the Claude pair. Use `es` for Spanish. Generate the recap immediately. The script reports the standalone HTML path and coverage diagnostics. Use its eleven-card viewer as generated so the order and visual design stay consistent across runs. Open the HTML for the user if the current app or OS can display it, and link the file in your reply. Point to **Share Story** under the card or **LinkedIn PDF** for the selected deck. The user chooses what to share.

Keep each recap scoped to one provider and use inputs from the user's chosen account. Pair ChatGPT with Codex, or Claude Chat with Claude Code. On the OpenAI path, local ChatGPT Work logs are discovered automatically and counted under ChatGPT, separately from Codex. The generator reads the local desktop history database for missing transcripts and recognizes Claudian activity through Codex metadata and Obsidian’s local session index. Cloud-only chats need an export or available context. For chat files, use `--chatgpt-export PATH` or `--claude-export PATH` (repeat for split files from the same account). Use paths directly and keep raw logs out of model context and external services. Use `--year` or `--timezone` when requested. Read the coverage printed by the run and state which source is missing if the user expected it. Use demo mode only for a fictional example.

To include chat context in the same deck without waiting for an export, give the user the [quick context prompt](assets/chat-context-prompt.txt) for ChatGPT or Claude. Accept its JSON in the current conversation or from a local file. If pasted, save only its JSON to a private temporary file for `--chat-context PATH`. Generate one recap with this context and local logs. The summary contributes qualitative patterns only. For a standalone chat-only recap, use the [quick prompt](assets/chatgpt-prompt.txt). For a literal quote requested in a local recap, use `--private-moments` with a new file in a private temporary directory and return the path.

The private receipts contain short actual snippets from pitches and the question card. The viewer keeps those out of exported files. Users can write and apply a public line on either card. Keep the private viewer local and link the file without reading the receipts into the conversation.
