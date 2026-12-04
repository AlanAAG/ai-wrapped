---
name: ai-wrapped
description: Create a private year-in-review from local Codex and Claude Code logs, with Instagram Stories, a LinkedIn carousel, and an offline viewer. Use when asked for an AI Wrapped or an annual recap of coding agent use.
---

# AI Wrapped

Run `python3 <skill-directory>/scripts/wrapped.py --lang en` on the machine with the logs. Use `es` for Spanish. Generate the recap immediately. The script reports the standalone HTML path and coverage diagnostics. Use its ten-card viewer as generated so the order and visual design stay consistent across runs. Open the HTML for the user if the current app or OS can display it, and link the file in your reply. Point to **Share Story** under the card or **LinkedIn PDF** for the selected deck. The user chooses what to share.

By default, count recognized text messages from local Codex and Claude Code logs in the current calendar year and the system timezone. Use `--year`, `--agent codex|claude|all`, or `--timezone` to match a specific request. Keep raw logs out of model context and external services. Categories and the alter ego are heuristics. If logs are unavailable, use `--demo` only when the user wants an example and label it as fictional.

For a regular ChatGPT conversation, give the user the [quick prompt](assets/chatgpt-prompt.txt). It uses the context the chat already has and works without a file export. For a literal quote requested in a local recap, use `--private-moments` with a new file in a private temporary directory and return the path.
