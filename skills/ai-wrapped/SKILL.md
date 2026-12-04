---
name: ai-wrapped
description: Create a private, local year-in-review from Codex and Claude Code session logs or a ChatGPT data export, with illustrated stories and optional Instagram PNGs, a LinkedIn PDF, or a shareable HTML page. Use when asked for an AI Wrapped or an annual coding-agent recap.
---

# AI Wrapped

Run `python3 <skill-directory>/scripts/wrapped.py` on the machine that has the user's agent logs. It generates a standalone HTML viewer in a fresh `ai-wrapped-<year>-*` directory in the system temporary folder. It prints the viewer path and coverage diagnostics, and keeps transcripts inside the local process. Never read session files into model context or send them to a service. Use the viewer to let the user choose which cards to export.

Use `--year YYYY`, `--lang es|en`, `--agent codex|claude|all`, and `--timezone Area/City` when the user requests them. The defaults are the current local year, English, both agents, and the machine's local time. Match the user's language when it is clear. For ChatGPT, pass `--chatgpt-export PATH` to the downloaded ZIP, conversation JSON, or extracted folder. Use the path only and keep the original export out of model context. When no export is available, direct the user to ChatGPT Settings → Data Controls → Export Data. Use `--demo` for a synthetic example that never scans logs. When the requested logs are unavailable, report that and give the user the command to run on their own machine.

If the user explicitly requests the verbatim odd question, pass `--private-moments` with a new file in a private temporary directory. Return only the file path. Keep the quote out of model context, the viewer, and any shareable artifact.

Return the generated HTML path and offer the viewer's Story PNG, feed PNG, PDF, and standalone web export as appropriate. Keep publishing under the user's control. Generated cards summarize recognized local logs. Theme labels and personality are playful heuristics.
