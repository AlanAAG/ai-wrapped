---
name: ai-wrapped
description: Use when someone asks for their AI Wrapped, a year-in-review of ChatGPT and Codex or Claude Chat and Claude Code, or shareable cards about their AI habits.
---

# AI Wrapped

Finish in this turn. Choose the year from the request or use the current calendar year. Match the user's language (English or Spanish). Deliver the recap, with one strong finding and a next-year move. Keep it casual, specific, and kind. Skip intake questions and preview approval.

## Pick one route

- **Local history or an export the user already supplied.** Run `python3 <skill-directory>/scripts/wrapped.py --provider openai --lang en --private-receipts`. Use `anthropic` for Claude and `es` for Spanish. Add the supplied path with `--chatgpt-export PATH` or `--claude-export PATH` (repeat only for split exports from the same account). Include the user's year or time zone when known. The generator reads local history, including local ChatGPT Work when available. It discovers Claudian from local records. Give the user the generated HTML and its coverage. If there are no readable messages, finish using the next route.
- **Only conversation context is available.** Use the conversation, memories, and prior chat context the host actually gives you. Read [the context deck format](assets/context-deck.md), write the safe card text yourself, and run the same generator with `--context-deck PATH` instead of `--private-receipts`. Never ask the user to copy a prompt or assemble JSON for this run. If the host cannot serve files or run Python, deliver the same card sequence inline. State that this recap uses available chat context.

Open or attach the standalone HTML if supported. Point to **Share Story** or **LinkedIn PDF**. Keep all sharing decisions with the user.

## Evidence and privacy

Keep each recap scoped to one provider and the user's chosen account. Use real measurements only from logs or supplied exports. Treat themes and catchphrases as clues. Make the Plot Twist clear by showing what came before and after when both are supported. Tie the final recommendation to a real pattern and one achievable next step. Fill only what the evidence supports.

Keep raw logs and private receipts out of model context, public card text, and external services. Link the private viewer and let the user open receipts there. Generate a fictional demo only when requested.
