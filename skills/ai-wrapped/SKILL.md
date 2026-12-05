---
name: ai-wrapped
description: Create a private year-in-review from local Codex and Claude Code logs plus optional ChatGPT and Claude Chat inputs, with Instagram Stories, a LinkedIn carousel, and an offline viewer. Use when asked for an AI Wrapped or an annual recap of coding agent use.
---

# AI Wrapped

Run `python3 <skill-directory>/scripts/wrapped.py --lang en` on the machine with the logs. Use `es` for Spanish. Generate the recap immediately. The script reports the standalone HTML path and coverage diagnostics. Use its ten-card viewer as generated so the order and visual design stay consistent across runs. Open the HTML for the user if the current app or OS can display it, and link the file in your reply. Point to **Share Story** under the card or **LinkedIn PDF** for the selected deck. The user chooses what to share.

By default, count recognized text messages from local Codex and Claude Code logs plus optional ChatGPT and Claude Chat inputs in the current calendar year and the system timezone. When the user provides ChatGPT or Claude Chat files, include them in the same run with `--chatgpt-export PATH` or `--claude-export PATH` (repeat for split exports). Use supplied paths directly without reading transcripts into the chat. Imports add to both local coding sources by default. Use `--year`, `--agent`, or `--timezone` to match a specific request. Report the counted sources and mention when chat is missing if the user expected it. Keep raw logs out of model context and external services. Categories and the alter ego are heuristics. If logs are unavailable, use `--demo` only when the user wants an example and label it as fictional.

To include chat context in the same deck without waiting for an export, give the user the [quick context prompt](assets/chat-context-prompt.txt) for ChatGPT or Claude. Accept its JSON in the current conversation or from a local file. If pasted, save only its JSON to a private temporary file for `--chat-context PATH`. Generate one recap with this context and local logs. The summary contributes qualitative patterns only. For a standalone chat-only recap, use the [quick prompt](assets/chatgpt-prompt.txt). For a literal quote requested in a local recap, use `--private-moments` with a new file in a private temporary directory and return the path.
