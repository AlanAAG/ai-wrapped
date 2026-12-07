# AI Wrapped

Your year with AI, in 11 cards. Find your peak hour, the ideas you kept pitching, the question that went off the rails, and one move to try next year.

[Try the live demo](https://alanaag.github.io/ai-wrapped/) · [Download the skill ZIP](https://github.com/AlanAAG/ai-wrapped/releases/latest/download/ai-wrapped-skill.zip)

![Three example AI Wrapped cards: Plot Twist, Pitch Deck Fever, and Your 2027 Move](docs/images/example-cards.png)

*Screenshots from the demo with fictional data.*

## Install once, then run

### Codex or Claude Code

You’ll need [GitHub CLI with `gh skill` support](https://cli.github.com/manual/gh_skill_install) and Python 3.9 or later.

**Codex**

```sh
gh skill install AlanAAG/ai-wrapped ai-wrapped --agent codex --scope user
```

Open a new Codex chat and type **`$ai-wrapped`**.

**Claude Code**

```sh
gh skill install AlanAAG/ai-wrapped ai-wrapped --agent claude-code --scope user
```

Open a new Claude Code chat and type **`/ai-wrapped`**.

<details>
<summary>Install without GitHub CLI on macOS or Linux</summary>

```sh
git clone https://github.com/AlanAAG/ai-wrapped.git
cd ai-wrapped
bash install.sh both
```

Use `codex` or `claude` in place of `both` to install just one.

</details>

### ChatGPT or Claude in your browser

1. [Download `ai-wrapped-skill.zip`](https://github.com/AlanAAG/ai-wrapped/releases/latest/download/ai-wrapped-skill.zip).
2. Upload it in your app’s Skills settings. In Claude, go to **Customize → Skills → Create skill → Upload a skill**. In eligible ChatGPT workspaces, go to **Plugins → Skills → Add → Upload from your computer**. [Claude guide](https://support.claude.com/en/articles/12512180-use-skills-in-claude) · [ChatGPT guide](https://help.openai.com/en/articles/20001066-skills-in-chatgpt)
3. Say **“Make my AI Wrapped.”**

If your account doesn’t have Skills, use the [copy-and-paste prompt](skills/ai-wrapped/assets/chatgpt-prompt.txt) in a regular chat.

## Share a card

- **Instagram Stories.** Pick a card, then tap **Share Story** or **Download Story** for a 9:16 PNG.
- **LinkedIn.** Select the cards you want, download **LinkedIn PDF**, and attach it as a document to your post.
- **A link.** Download **Web page HTML** and upload that download to a static host. Keep your original recap file on your device.

## What goes into your Wrapped

Codex pairs with ChatGPT, including local ChatGPT Work sessions where available. Claude Code pairs with Claude Chat. For the chat side, the local skill can use an export you already have. Give it the file path when you run it. With just chat context, you still get the same card order and a next-year move, with plain-language gaps for counts or activity times it can’t measure.

The local generator reads the available logs on your computer and runs offline. If multiple people or accounts use the same local profile, those logs can include activity from more than one account. The chat versions work with whatever context is available to that chat.

Keep the original `private-recap.html` on your device. It can contain excerpts from your prompts. Use the viewer’s download buttons to share selected cards and review them before posting, especially if you added your own share line.

<details>
<summary>Direct commands, chat imports, and development</summary>

```sh
python3 skills/ai-wrapped/scripts/wrapped.py --provider openai --chatgpt-export "/path/to/chatgpt-export.zip"
python3 skills/ai-wrapped/scripts/wrapped.py --provider anthropic --claude-export "/path/to/claude-export.zip"
```

Supply an original ZIP, conversations JSON, or extracted folder. Repeat the flag for split exports from the same account. Use `--lang es` for Spanish, `--year` for an earlier year, and `--help` for other options. One run uses one provider pair. [ChatGPT export help](https://help.openai.com/en/articles/7260999-exporting-your-chatgpt-history-and-data) · [Claude export help](https://support.claude.com/en/articles/9450526-export-your-claude-data)

The Codex reader can recover locally cached messages when transcript files are missing and detects Claudian on macOS. The recap counts readable text messages. Topics, idea pitches, and recurring phrases are estimates based on wording.

```sh
python3 -m unittest discover -s tests
node --check skills/ai-wrapped/assets/viewer.js
```

To regenerate the public demo, use `--demo --lang en --year 2026 --output PATH` and replace `docs/index.html` with the result.

</details>
