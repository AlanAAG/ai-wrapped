# AI Wrapped

Your year across AI chat and coding agents, in Stories. Find your peak hour, your top topics, your recurring pitches, and the question that went off script. The skill pairs your chat history with the same provider’s local coding logs and turns them into one deck you can share.

## Install once

Use a current [GitHub CLI](https://cli.github.com/) and Python 3.9+. Pick your agent:

**Codex**

```sh
gh skill install AlanAAG/ai-wrapped ai-wrapped --agent codex --scope user
```

Open a new local session and type `$ai-wrapped`.

**Claude Code**

```sh
gh skill install AlanAAG/ai-wrapped ai-wrapped --agent claude-code --scope user
```

Open a new local session and type `/ai-wrapped`.

Already have this repository on your machine? Run `bash install.sh both` from its folder. On Mac or Linux you can also install just one with `bash install.sh codex` or `bash install.sh claude`.

## Run it once

Say **“Make my AI Wrapped.”** The skill comes back with the recap in the same turn. On Codex and Claude Code it looks for readable local history. In a supported ChatGPT or Claude chat it uses the conversation context it can access. That edition keeps the same eleven cards and share tools, with clear gaps where message counts or hours are unavailable.

To use it in chat, upload a ZIP containing the `skills/ai-wrapped` folder where custom skills are supported. [Skills in ChatGPT](https://help.openai.com/en/articles/20001066-skills-in-chatgpt) · [Skills in Claude](https://support.claude.com/en/articles/12512180-use-skills-in-claude)

## Try it without installing

- **ChatGPT or Claude.** [Copy the quick prompt](skills/ai-wrapped/assets/chatgpt-prompt.txt) into a regular chat. It makes a qualitative recap using the context available there and gives you a Story to screenshot. [How ChatGPT memory works](https://help.openai.com/en/articles/8590148-memory-in-chatgpt)
- **Demo.** Open [the demo HTML](docs/index.html) in your browser to see a fictional recap and try the downloads.

## Use chat and code together

Pick one pair from the account you want to recap. **OpenAI** combines local ChatGPT Work sessions and any supplied ChatGPT export with Codex. **Anthropic** combines Claude Chat with Claude Code.

In Codex, run `$ai-wrapped` to include local Work sessions automatically. To add cloud chats, say **“Run AI Wrapped with my ChatGPT export at [path].”** In Claude Code, say **“Run AI Wrapped with my Claude Chat export at [path].”** The viewer lists the two sources for your provider and shows if either contributed no messages. You can also run either command directly:

```sh
python3 skills/ai-wrapped/scripts/wrapped.py --provider openai --chatgpt-export "/path/to/openai-export.zip"
python3 skills/ai-wrapped/scripts/wrapped.py --provider anthropic --claude-export "/path/to/anthropic-export.zip"
```

Each import accepts a ZIP, a conversations JSON file, or an extracted folder. Repeat the flag for split exports from the same account. [ChatGPT export help](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data) · [Claude export help](https://support.claude.com/en/articles/9450526-export-your-claude-data)

To add context from a different chat manually, paste the [quick context prompt](skills/ai-wrapped/assets/chat-context-prompt.txt) in ChatGPT or Claude, then give its JSON response to the installed skill. The chat cues may supplement topics, pitches, habits, and the wildcard card. The activity totals and streak use actual messages from the logs and any imports.

## The same eleven cards every time

Cover, activity, peak hour, side quest, top topics, pitches, unexpected question, catchphrase, alter ego, agent lineup, and one recommendation for next year based on your patterns. Every card keeps its spot, colors, and title. If a pattern is missing, its card says so. Selected downloads keep the original card numbers.

## Share your recap

On the idea and question cards, open **Read your actual ideas** or **Read the actual question** to see examples pulled from your messages. They stay in your local viewer. Write and apply a share-safe line if you want to tell that story on the exported card. Use `--private-receipts` if you run the generator directly.

- **Instagram.** Pick a card and tap **Share Story** below it. On supported browsers this opens the system share menu. The download button gives you the 9:16 PNG for Instagram Stories. For several cards at once, use **Selected Stories ZIP**.
- **LinkedIn.** Keep the cards you want to publish and download **LinkedIn PDF**. Attach it to your post as a document. **Show caption draft** gives you a starting point. [LinkedIn document posts](https://www.linkedin.com/help/linkedin/answer/a519831)
- **Web.** **Web page HTML** downloads a standalone page with the cards you selected. Host the resulting `index.html` with GitHub Pages or another static host. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## What it reads

The skill counts recognized text messages from the included coding logs and chat exports for the selected year. Codex and local ChatGPT Work can also recover messages from the desktop history database, read-only, when the original transcript is missing. On macOS, the viewer shows how many Codex messages came through Obsidian’s Claudian plugin. Your local viewer and exports contain aggregate stats and fixed labels. The generator runs on your device with no API calls or telemetry. Theme categories, pitch detection, and the alter ego use keyword heuristics. A pitch count measures matching messages and sessions.

The ChatGPT prompt works within ChatGPT and uses only the context that chat can reference. Its recap is qualitative. Your exact usage totals require a data source that can be counted.

## Advanced

Run the generator directly or change the year, language, time zone, or agent:

```sh
python3 skills/ai-wrapped/scripts/wrapped.py --lang es --year 2026 --agent codex
```

Use `--help` for all options. To rebuild the fictional demo, generate a new HTML file with `--demo --lang es --year 2026 --output PATH` and replace `docs/index.html` with it.

```sh
python3 -m unittest discover -s tests
node --check skills/ai-wrapped/assets/viewer.js
```
