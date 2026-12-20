# Ampost plugin for Claude

Post, schedule and analyze social media from Claude. [Ampost](https://ampost.io?ref=claude-plugin)
publishes to Instagram, Facebook, Threads, TikTok, X (depends on plan), YouTube, Pinterest, Bluesky,
Telegram and Discord through one API. LinkedIn is coming soon.

The plugin has two parts:

- **The Ampost MCP server** (`https://api.ampost.io/mcp/connector`, the same server as Ampost's connector in Claude), hosted by Ampost. You sign in with your
  Ampost account in the browser; the plugin stores no key.
- **One skill, `ampost`**, that tells Claude how to use it well: check the connection, read each
  platform's rules from `platforms_list`, adapt the text per platform, upload media, validate with
  `posts_validate`, show a preview and ask before it publishes, then report each post's status and
  the results.

## Install

- **Claude app (web, desktop):** add Ampost from Claude's plugin directory, then open Settings,
  Connectors, find Ampost and click Connect.
- **Claude Code:**

  ```bash
  claude plugin marketplace add ampost-io/ampost-skills && claude plugin install ampost@ampost-skills
  ```

  Then run `/mcp`, pick `plugin:ampost:ampost` and sign in.

You need an [Ampost account](https://ampost.io/register?ref=claude-plugin). The Free plan works;
scheduling and queues need a paid plan ([pricing](https://ampost.io/pricing?ref=claude-plugin)).
Connect your social accounts in the [dashboard](https://ampost.io/app?ref=claude-plugin) or ask
Claude to connect one.

Developers who want every tool (direct file upload, platform sets, webhooks, bulk import) can add
the full server, `https://api.ampost.io/mcp`, as their own MCP server; the skill works with both.

Try: "Post this to Threads and Bluesky: we just shipped dark mode", "Schedule next week's posts
about our new pricing", "How did my social media do this week?"

## What the plugin runs and sends

- One remote MCP server, `https://api.ampost.io/mcp/connector`, with OAuth sign-in. Posts, media and account
  requests go to Ampost, which publishes them to the social accounts you connected.
- The skill is instructions only. It runs no code and calls only the Ampost MCP tools.
- No hooks, no commands, no local servers, no telemetry, no other hosts.
- Claude asks before it publishes or schedules anything.

## Links

- [MCP server docs](https://ampost.io/docs/mcp?ref=claude-plugin)
- [Privacy](https://ampost.io/privacy?ref=claude-plugin) and [terms](https://ampost.io/tos?ref=claude-plugin)
- Support: support@ampost.io or [GitHub issues](https://github.com/ampost-io/ampost-skills/issues)

MIT licensed.
