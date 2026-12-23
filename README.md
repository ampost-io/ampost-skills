# Ampost skills

Post, schedule, repurpose and report on social media from your AI agent.
[Ampost](https://ampost.io?ref=github) publishes to Instagram, Facebook, LinkedIn, Threads, TikTok, X,
YouTube, Pinterest, Bluesky, Telegram and Discord through one API and
one MCP server.

This repo is a **Claude plugin marketplace** and a **Gemini CLI extension**. Its plugin [`ampost`](plugin/) adds the hosted Ampost
MCP server and one skill, `ampost`, that covers posting, scheduling, accounts and analytics. The repo
also has seven task skills for other agents. They are plain [Agent Skills](https://agentskills.io), so
they work in Codex, Cursor, VS Code, Gemini CLI, OpenCode, Windsurf and Claude Code.

It also has one skill that needs no MCP server: [`social-media-posting`](skills/social-media-posting/SKILL.md)
runs the [`ampost` CLI](https://github.com/ampost-io/ampost-cli) with an API key, for agents that
run shell commands (OpenClaw, Codex, Claude Code and others).

## Install the social-media-posting skill (no MCP needed)

```bash
npx skills add ampost-io/ampost-skills --skill social-media-posting   # skills.sh
clawhub install social-media-posting                                  # ClawHub, for OpenClaw
```

Then give the agent an [API key](https://ampost.io/app/settings/api-keys?ref=github) in
`AMPOST_API_KEY` (or run `npx -y ampost-cli@0.4.2 auth login` once on your computer: it signs in
through the browser and saves a key), and connect your social accounts in the [dashboard](https://ampost.io/app?ref=github).
The skill runs `npx ampost-cli@0.4.2` (a pinned version, Node.js 18 or later) for posting, scheduling, CSV import, account
checks and analytics, and Node's `fetch` for the few platform options the CLI has no flag for
(YouTube's `madeForKids`, a text per platform, threads). Its `references/` hold one page per task:
the same seven tasks as the task skills.

## Install the plugin in Claude Code

```bash
claude plugin marketplace add ampost-io/ampost-skills && claude plugin install ampost@ampost-skills
```

Or inside a session: `/plugin marketplace add ampost-io/ampost-skills`, then
`/plugin install ampost@ampost-skills`.

Then sign in: start a new session, run `/mcp`, pick `plugin:ampost:ampost` and sign in with your
Ampost account in the browser. Choose what Claude may do (all, read only, or custom) and click Allow.
You need an [Ampost account](https://ampost.io/register?ref=github); the Free plan works, and
scheduling and queues need a paid plan ([pricing](https://ampost.io/pricing?ref=github)).

Check it: ask Claude to "list my Ampost platforms". It calls `platforms_list` and answers with each
platform's rules.

### With an API key instead of signing in

For CI, headless runs (`claude -p`) or a shared machine, use an
[API key](https://ampost.io/app/settings/api-keys?ref=github):

1. In `/mcp`, select `plugin:ampost:ampost` and disable it. The skill stays installed.
2. Add the server with your key:

   ```bash
   claude mcp add --transport http --scope user ampost https://api.ampost.io/mcp --header "Authorization: Bearer amp_live_YOUR_KEY"
   ```

The skill calls the tools by name, so it works with either server. The plugin's server sends no
key: a key in a plugin config would be shared with everyone who installs it, and a static
`Authorization` header turns off the OAuth sign-in.

## Install the extension in Gemini CLI

The repo is also a [Gemini CLI extension](https://geminicli.com/extensions): one command adds the
hosted Ampost MCP server, the task skills and a short context file (`GEMINI.md`) with the rules
for posting safely.

```bash
gemini extensions install https://github.com/ampost-io/ampost-skills
```

Then sign in: start `gemini`, run `/mcp auth ampost` and sign in with your Ampost account in the
browser. Choose Publish and read to post from Gemini, and click Allow. Check it the same way: ask
Gemini to "list my Ampost platforms". `gemini extensions update ampost` pulls new versions.

The extension's server is named `ampost`, like the one `gemini mcp add` adds. Keep one of them:
when both exist, the one in `settings.json` wins. With an API key instead of signing in, skip the
extension's server and add Ampost with `gemini mcp add ... --header "Authorization: Bearer ..."`
([install guide](https://ampost.io/docs/mcp/install?ref=github)).

## Task skills

The plugin carries only the `ampost` skill, so Claude has one clear skill to pick. These seven
cover the same work task by task, for agents that load skills one by one (see Other agents):

| Skill | What it does | Try |
| --- | --- | --- |
| [`post-everywhere`](skills/post-everywhere/SKILL.md) | Posts one message to all your connected accounts. Reads each platform's rules, writes shorter text where needed, checks the post with `posts_validate`, then publishes, schedules or saves a draft | "Post this to all my platforms: ..." |
| [`blog-to-posts`](skills/blog-to-posts/SKILL.md) | Turns a blog post or URL into a post per platform, with threads on X, Bluesky and Threads | "Write social posts for https://example.com/blog/launch" |
| [`schedule-week`](skills/schedule-week/SKILL.md) | Drafts a week of posts, sets up the posting queue if needed, and fills it | "Schedule next week's posts about our new pricing" |
| [`repurpose-video`](skills/repurpose-video/SKILL.md) | Posts one vertical video to Instagram Reels, YouTube Shorts, TikTok and Facebook Reels, with a caption, title and settings per platform | "Post this clip as a Reel and a Short" |
| [`weekly-analytics-report`](skills/weekly-analytics-report/SKILL.md) | Compares this week with last week: views, reach, engagement and followers per account, and the top posts | "How did my social media do this week?" |
| [`reconnect-accounts`](skills/reconnect-accounts/SKILL.md) | Finds accounts that cannot publish (expired logins, missing permissions, no Pinterest board), reconnects them through an Ampost link, and retries the posts they failed | "Fix my broken accounts" |
| [`social-media-posting`](skills/social-media-posting/SKILL.md) | All of the above through the `ampost` CLI and an API key, without the MCP server; routes each task to a page in its `references/` | "Post this to Threads and Bluesky" |
| [`csv-bulk-import`](skills/csv-bulk-import/SKILL.md) | Imports posts from a CSV or spreadsheet: maps the columns, runs a dry run, fixes the rows with errors, then imports | "Import posts.csv into Ampost" |

Every task skill takes limits from `platforms_list` instead of assuming them, checks posts with
`posts_validate` before `posts_create`, asks before it publishes, and sends an idempotency key, so a
retried call never posts twice.

## Other agents

The skills use only the Agent Skills fields (`name`, `description`, `license`, `compatibility`,
`metadata`), so every client that reads `SKILL.md` loads them unchanged. Two steps:

1. **Connect the MCP server** `https://api.ampost.io/mcp` in your agent:
   [install guide for each client](https://ampost.io/docs/mcp/install?ref=github).
2. **Add the skills**, with the [`skills`](https://github.com/vercel-labs/skills) CLI:

   ```bash
   npx skills add ampost-io/ampost-skills
   ```

   or copy the folders in `skills/` to your agent's skills folder:

   | Agent | Project folder | User folder |
   | --- | --- | --- |
   | Codex (CLI, IDE, app) | `.agents/skills/` | `~/.agents/skills/` |
   | Cursor | `.agents/skills/` or `.cursor/skills/` | `~/.agents/skills/` or `~/.cursor/skills/` |
   | VS Code (GitHub Copilot) | `.agents/skills/` or `.github/skills/` | `~/.agents/skills/` |
   | Gemini CLI | `.agents/skills/` or `.gemini/skills/` | `~/.agents/skills/` or `~/.gemini/skills/` |
   | OpenCode | `.agents/skills/` or `.opencode/skills/` | `~/.agents/skills/` |
   | Windsurf | `.agents/skills/` or `.windsurf/skills/` | `~/.agents/skills/` |

   Claude Code without the plugin: copy them to `.claude/skills/` or `~/.claude/skills/`.

Claude chat (claude.ai and the desktop and mobile apps): add the
[Ampost connector](https://claude.ai/directory/ampost) and sign in with your Ampost account. The
skills can be added too: zip one skill folder and add it under Settings, Capabilities, Skills. The
connector has fewer tools than the full server (no platform sets, retry, Pinterest
boards or CSV import); where a tool is missing, the skills use another one or send the user to the
matching dashboard page.

## What the plugin and the skills run and send

- **MCP server:** the plugin connects one remote server, `https://api.ampost.io/mcp/connector` (Ampost's
  connector endpoint, 22 tools; `/mcp` has all of them), which you sign
  in to with your Ampost account (OAuth). Posts, media and account requests go to Ampost, which
  publishes them to the social accounts you connected. The plugin stores no key.
- **The Gemini CLI extension:** connects `https://api.ampost.io/mcp` (all tools) the same way, with
  OAuth sign-in and no key, and loads `GEMINI.md` and the skills. No commands, hooks or settings.
- **The `ampost` skill and the task skills:** instructions only. They run no code and call only the Ampost MCP tools.
- **`social-media-posting`:** for agents without the MCP server it runs `npx -y ampost-cli@0.4.2`
  (a pinned npm package) and Node's `fetch`, both only to `api.ampost.io`, with the API key the user
  put in `AMPOST_API_KEY`. When the Ampost MCP tools are connected, it uses them instead.
- No hooks, no telemetry, no other hosts.

## What's in the repo

```text
.claude-plugin/marketplace.json   the marketplace: one plugin, ampost, in plugin/
plugin/                           the Claude plugin: manifest, .mcp.json (hosted MCP server, OAuth
                                  sign-in) and the one skill skills/ampost/
gemini-extension.json, GEMINI.md  the Gemini CLI extension: hosted MCP server (OAuth sign-in), context
                                  file; Gemini CLI also loads skills/
skills/<name>/SKILL.md            the seven task skills
skills/social-media-posting/      the CLI-based skill for skills.sh and ClawHub, with references/
scripts/build-clawhub.mjs         copies it to dist/clawhub/ with ?ref=clawhub links
test/                             offline checks; mcp-tools.json lists the server's tools,
                                  cli-commands.json the ampost CLI's commands and flags
```

## Develop

```bash
npm test                 # spec, tool names and example arguments, CLI commands, manifests, links
npm run build:clawhub    # dist/clawhub/social-media-posting, the folder to publish on ClawHub
claude plugin validate --strict .         # the marketplace
claude plugin validate --strict plugin    # the plugin, with the plugin directory's checks
claude --plugin-dir plugin                # try the plugin without installing it
```

`test/mcp-tools.json` is exported from the Ampost server code. A skill that names a tool or an
argument the server does not have fails the tests. `test/cli-commands.json` is the `ampost --help` of
`ampost-cli` 0.4.2; `social-media-posting` fails the tests if it runs a command or flag the CLI lacks.

### Publish to ClawHub

The links in `skills/social-media-posting` carry `?ref=skills-sh` (installs from this repo).
The ClawHub copy carries `?ref=clawhub` and no `license` line, since ClawHub releases every skill
under MIT-0:

```bash
npm run build:clawhub
clawhub skill publish dist/clawhub/social-media-posting --slug social-media-posting \
  --name "Ampost: post to Instagram, YouTube, Threads + 8 more" --owner ampost --version 0.2.10 --categories communication --dry-run
```

Run it again without `--dry-run` to publish.

## Links

- [Ampost](https://ampost.io?ref=github)
- [MCP server docs](https://ampost.io/docs/mcp?ref=github)
- [API docs](https://ampost.io/docs?ref=github)
- [Facts](https://ampost.io/facts?ref=github): prices, limits and supported networks
- [Privacy](https://ampost.io/privacy?ref=github) and [terms](https://ampost.io/tos?ref=github)

## License

MIT
