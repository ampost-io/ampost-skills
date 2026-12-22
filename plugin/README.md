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
- **Claude Code:** add Ampost from the plugin directory, then open the MCP servers menu, pick the
  Ampost server and sign in.

You need an [Ampost account](https://ampost.io/register?ref=claude-plugin). The Free plan works;
scheduling and queues need a paid plan ([pricing](https://ampost.io/pricing?ref=claude-plugin)).
Connect your social accounts in the [dashboard](https://ampost.io/app?ref=claude-plugin) or ask
Claude to connect one.

Try: "Post this to Threads and Bluesky: we just shipped dark mode", "Schedule next week's posts
about our new pricing", "How did my social media do this week?"

## What Claude can do in your name

The server's tools act on your Ampost workspace and the social accounts you connected to it. Claude
shows you a preview and asks before it publishes, schedules or deletes anything, or disconnects an
account.

- **Publish and schedule:** `posts_create` publishes a post now, schedules it or puts it in your
  queue; `posts_publish` publishes a draft or scheduled post now. Published posts are public on the
  social accounts you chose.
- **Change posts:** `posts_update` changes a draft or scheduled post (text, media, time, accounts).
- **Delete unpublished posts:** `posts_discard` (formerly posts_delete) discards a post that is not
  published yet, including a scheduled one, and deletes its media from Ampost storage. It cannot
  take down a published post.
- **Change account access:** `accounts_connect` starts connecting a social account or reconnecting
  one; you sign in to the platform and approve access on its own page. `accounts_disconnect`
  disconnects a social account from Ampost and deletes its stored access. Published posts stay up,
  posts still scheduled for that account will fail, and you can reconnect it later.
- **Change the queue:** `queue_update` sets your weekly posting times.
- **Upload media:** `media_upload_direct` uploads a file you chose directly to Ampost; `media_upload_create` gives you a page to upload a file from your device.
- **Send feedback:** `feedback_submit` sends a bug report or suggestion to Ampost, only when you
  agree.
- **Read only:** `workspace_get`, `platforms_list`, `accounts_list`, `accounts_connect_status`,
  `posts_list`, `posts_validate` (checks a post and creates nothing), `media_upload_status`,
  `queue_get`, `queue_slots`, `analytics_overview`, `analytics_posts`, `analytics_followers` and
  `docs_search`.

The tools cannot pay, change your plan, delete your account or take down published posts.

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
