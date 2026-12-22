# Changelog

## Skills 0.2.10

- `social-media-posting` lists `linkedin` among the values of `-p`, and its title counts all 11 platforms.
- The weekly report skills say that LinkedIn, like Discord, has no analytics.
- `social-media-posting` runs `ampost-cli@0.4.2`.

## Plugin 0.3.13, skills 0.2.9 (ampost-cli 0.4.1)

- LinkedIn is live on Ampost: the plugin, skills and extension name it as a platform. Posts go to the
  user's personal profile; Company Pages and LinkedIn analytics are not supported.
- `social-media-posting` runs `ampost-cli@0.4.1`.

## Plugin 0.3.12

- The plugin README also describes `accounts_disconnect`, matching all 23 tools on `/mcp/connector`.

## ampost-cli 0.4.0 (skills 0.2.8)

- The plugin README and `schedule-week` name the MCP tool `posts_discard` (formerly `posts_delete`).
- `social-media-posting` runs `ampost-cli@0.4.0` and `ampost posts discard` (`posts delete` still works).

## ampost-cli 0.3.0 (skills 0.2.7)

- `social-media-posting` runs `ampost-cli@0.3.0`. Without `AMPOST_API_KEY`, the user can run
  `ampost auth login` on their computer: it signs in through the browser and saves a key.

## Gemini CLI extension (skills 0.2.6)

- The repo root is a Gemini CLI extension: `gemini extensions install https://github.com/ampost-io/ampost-skills`
  adds the hosted MCP server (OAuth sign-in with `/mcp auth ampost`, no key), the skills and
  `GEMINI.md`, a short context file with the rules for posting safely.

## Plugin 0.3.11

- The plugin README also describes `media_upload_direct`, matching all 22 tools on `/mcp/connector`.

## Plugin 0.3.10

- The skill drops dotted field paths (`error.report` and other `a.b` names): Anthropic's plugin
  directory flags dotted identifiers that look like domain names (`.report` is a real TLD, like
  `window.top`).

## Plugin 0.3.9

- The skill names the dashboard page as Setup → Connections, the menu it has today.

## Plugin 0.3.8

- The skill drops the words the directory reads as web addresses (https, URL).

## Plugin 0.3.7

- The skill has no links: once the plugin is live, the directory refuses text changes in a file
  with web addresses. Dashboard pages are named instead.

## Plugin 0.3.6

- The skill notices a read-only sign-in (no `posts:write` in `workspace_get`) and tells the user how to
  sign in again with Publish and read, instead of finding out that the posting tools are missing.

## Plugin 0.3.5

- The plugin's README and skill carry no command-like text (slash commands, tool-name prefixes, JSON,
  HTTP methods): the directory's policy check refuses it.

## Plugin 0.3.4

- The plugin README says what the server's tools can do in the user's name: publish, schedule, change and
  delete posts, connect accounts, change the queue (directory policy).

## Plugin 0.3.3

- The plugin's README and skill no longer tell anyone to add the full `/mcp` server or run an install
  command: Anthropic's plugin directory refuses plugin text that adds a server the plugin does not declare.

## Plugin 0.3.2

- The plugin's MCP server is `https://api.ampost.io/mcp/connector`, the URL of Ampost's listed Claude
  connector, so the plugin directory matches the two. The full `/mcp` stays available to add by hand.

## Plugin 0.3.1

- plugin.json drops `network`: Anthropic's plugin directory accepts it only from Verified organizations.

## Plugin 0.3.0

- The Claude plugin moved to `plugin/` and carries one skill, `ampost`, next to the hosted MCP server,
  instead of all eight skills: Claude has one clear skill to pick. It works with the full server and
  with the Claude connector's smaller tool set. The seven task skills and `social-media-posting` stay
  in `skills/` for skills.sh, ClawHub and other agents. Links in the plugin carry `?ref=claude-plugin`.

## 0.2.6

- `social-media-posting` uses the Ampost MCP tools when they are connected (the plugin or the Claude
  connector), so it never asks for an API key there.
- Skills work with the smaller tool set of the Claude connector (`/mcp/connector`): each says what to
  use when a tool is missing, such as `media_upload_create` for `media_upload_direct`, posts created one
  by one for `posts_import_csv`, or the dashboard page for retries, Pinterest boards and X analytics.
- The README says what the plugin runs and sends, and how to add Ampost in Claude chat.

## 0.2.5

- Schedule a week asks the user to approve the list before it creates the posts, and posting asks
  when to publish unless the user said (ClawHub's scan).

## 0.2.4

- Local media: a file the agent has goes through `media_upload_direct` (only files the user chose
  for the post; no upload page to open); `media_upload_create` and its upload page are only for files on the
  user's device. `social-media-posting` runs `ampost-cli@0.2.1`.

## 0.2.3

- TikTok is live on Ampost: the skills, descriptions and README offer it instead of calling it coming
  soon. `social-media-posting` and `repurpose-video` say what every TikTok post needs: media uploaded
  through Ampost, a privacy level the user picks from the account's `privacyLevelOptions`, consent to
  TikTok's Music Usage Confirmation, or `inboxDraft` instead. CSV rows and analytics include TikTok.
  LinkedIn stays coming soon.

## 0.2.2

- `social-media-posting` runs `npx -y ampost-cli@0.2.0`, a pinned version, instead of the latest
  release (ClawHub's audit flagged the unpinned install). A test keeps the pin equal to the version
  the flags were checked against.
- Publishing without asking again is limited to posts the user already approved in the conversation.
- The warnings about instructions inside articles and about sign-in no longer quote the phrases
  scanners read as prompt injection or credential access.

## 0.2.1

- `social-media-posting` sets platform options, threads and media fit with `ampost-cli` 0.2.0 flags
  (`-o youtube.madeForKids=false`, `-t`, `--media-fit`) instead of a hand-written API request; YouTube
  videos now go through the CLI too.

## 0.2.0

- New skill `social-media-posting` for skills.sh and ClawHub: posts, schedules, imports CSVs,
  checks accounts and reports analytics through the `ampost` CLI (`npx ampost-cli`) and an API key
  in `AMPOST_API_KEY`, with no MCP server. A router table sends each task to a page in its
  `references/`, adapted from the seven task skills. `npm run build:clawhub` builds the ClawHub copy.
- Descriptions name only the platforms that are live: `repurpose-video` no longer leads with TikTok
  (coming soon), and X carries "depends on plan" in `post-everywhere`, `blog-to-posts`,
  `repurpose-video` and the marketplace entry.

## 0.1.0

First release.

- Claude Code plugin marketplace `ampost-skills` with the plugin `ampost`: the hosted Ampost MCP
  server (`https://api.ampost.io/mcp`, OAuth sign-in) and seven skills: `post-everywhere`,
  `blog-to-posts`, `schedule-week`, `repurpose-video`, `weekly-analytics-report`,
  `reconnect-accounts` and `csv-bulk-import`.
- The skills follow the Agent Skills spec, so they also load in Codex, Cursor, VS Code (GitHub
  Copilot), Gemini CLI, OpenCode and other agents that read `SKILL.md`.
