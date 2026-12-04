# AI Wrapped

Your year with Codex and Claude Code, in Stories. Find your peak hour, your top topics, your recurring pitches, and the question that went off script. The skill counts messages from your local logs and turns them into a deck you can share.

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

## Try it without installing

- **ChatGPT.** [Copy the quick prompt](skills/ai-wrapped/assets/chatgpt-prompt.txt) into a regular chat. It makes a qualitative recap using the context available there and gives you a Story to screenshot. [How ChatGPT memory works](https://help.openai.com/en/articles/8590148-memory-in-chatgpt)
- **Demo.** Open [the demo HTML](docs/index.html) in your browser to see a fictional recap and try the downloads.

## The same ten cards every time

Cover, activity, peak hour, peak month, top topics, pitches, unexpected question, catchphrase, alter ego, and agent lineup. Every card keeps its spot, colors, and title. If a pattern is missing, its card says so. Selected downloads keep the original card numbers.

## Share your recap

- **Instagram.** Pick a card and tap **Share Story** below it. On supported browsers this opens the system share menu. The download button gives you the 9:16 PNG for Instagram Stories. For several cards at once, use **Selected Stories ZIP**.
- **LinkedIn.** Keep the cards you want to publish and download **LinkedIn PDF**. Attach it to your post as a document. **Show caption draft** gives you a starting point. [LinkedIn document posts](https://www.linkedin.com/help/linkedin/answer/a519831)
- **Web.** **Web page HTML** downloads a standalone page with the cards you selected. Host the resulting `index.html` with GitHub Pages or another static host. [GitHub Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## What it reads

The skill counts recognized text messages in Codex and Claude Code logs for the selected year. Your local viewer and exports contain aggregate stats and fixed labels. The generator runs on your device with no API calls or telemetry. Theme categories, pitch detection, and the alter ego use keyword heuristics. A pitch count measures matching messages and sessions.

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
