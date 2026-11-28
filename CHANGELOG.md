# Changelog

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
