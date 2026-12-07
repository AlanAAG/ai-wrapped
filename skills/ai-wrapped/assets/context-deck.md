# Chat context edition

Use this when AI Wrapped has conversation context but no readable message history. Return the finished recap in the same turn.

Build share-safe observations from the user's actual context. Paraphrase concrete details without names, titles, links, or verbatim messages. When evidence is weak, leave the card blank and let the viewer explain the gap. Never infer exact totals, dates, streaks, ranks, or activity times. Friendly jokes should build on a detail you can support. Suggest one small next-year move based on something the user actually does.

Write a JSON object keyed by card ID. Each entry accepts `headline` (up to 48 characters), `detail` (120), and `punchline` (88). All three are optional. Keep the JSON internal. The generator supplies the order, titles, and missing-card copy.

| ID | What belongs here |
| --- | --- |
| `cover` | One playful line about the year. The generator supplies the year and provider. |
| `volume`, `hours` | Leave blank. These cards explain that there are no measured counts or hours. |
| `season` | A real before-and-after change in subject, if visible. |
| `themes` | One specific subject the user kept coming back to. |
| `pitches` | An idea the user actually wanted to try. |
| `odd` | A safe paraphrase of an unexpected question. |
| `habit` | A recurring way the user asks for help. |
| `persona` | A playful nickname grounded in an observable habit. |
| `split` | The roles the user explicitly uses AI for. Leave out usage shares. |
| `next-year` | One concrete next step tied to a pattern above. |

Run `python3 <skill-directory>/scripts/wrapped.py --context-deck <json-path> --provider <openai-or-anthropic> --year <year> --lang <en-or-es> --output <new-html-path>`. Use a location the host can return as a download. If file delivery is unavailable, use the same order in the reply and make the last card easy to screenshot.
