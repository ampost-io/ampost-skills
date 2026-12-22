---
name: ampost
description: Publish, schedule and track social media posts through Ampost's hosted MCP server. Use when the user mentions Ampost, or asks to post, schedule or cross-post text, images or video to Instagram, Facebook, LinkedIn, Threads, TikTok, X, YouTube, Pinterest, Bluesky, Telegram or Discord (X depends on plan), connect or fix a social account, check a post's status or read post analytics.
license: MIT
compatibility: Needs the Ampost MCP server (https://api.ampost.io/mcp) added in Hermes with OAuth sign-in.
metadata:
  author: ampost
  version: "1.0.0"
---

# Ampost

Use the Ampost MCP tools (server `ampost`) for this work. The server's tool schemas define the
accepted fields; read them instead of guessing parameter names. Never assume a platform's limits
from memory: they come from `platforms_list`.

## 1. Check the connection

Call `workspace_get` first. It confirms the sign-in and returns the workspace, your role and the
access this connection has.

- **The tools are missing or it returns an auth error**: Ampost is not signed in yet. Ask the user to
  add the server with OAuth and sign in, then retry:

  ```bash
  hermes mcp add ampost --url https://api.ampost.io/mcp --auth oauth
  ```

  A browser tab opens on ampost.io; they sign in or sign up (the Free plan needs no card) and
  approve. On a remote host they use `hermes mcp login ampost` over SSH port forwarding.
- An Ampost error is `{ "error": { "code", "message", "details" } }`. Show `message` as it is.
  `UPGRADE_REQUIRED` means the plan lacks the feature (scheduling needs a paid plan) and
  `INSUFFICIENT_SCOPE` means the sign-in lacks access; retrying fixes neither.

## 2. Find the accounts

Call `accounts_list`. Each platform set holds one account per platform; with several sets
(`platform_sets_list`), ask which one before anything that writes.

- Leave out accounts whose `health.canPost` is false and tell the user why
  (`health.issues[].message`).
- If the network the user wants is not connected, or an account needs reconnecting, call
  `accounts_connect` (with `platform`, or the account's id as `accountId`) and a new UUID as
  `idempotencyKey`. Give the user the returned `connectUrl`, ask them to say when they are done, then
  check with `accounts_connect_status` and `accounts_list` again. Never publish to a network that
  is not connected.

## 3. Publish safely

Publishing and scheduling are public actions on the user's own accounts.

1. Call `platforms_list` once and note, for each target platform, `availability`,
   `text.maxLength`, `media` limits and the required `options`. Ask the user for required values
   (YouTube's `madeForKids`, TikTok's `privacyLevel` and music consent); never pick them.
2. Files on the user's machine: `media_upload_direct` and PUT the file to `uploadUrl` with the given
   headers, then poll `media_upload_status` until `completed` and pass its `files` as `media`.
3. Call `posts_validate` with exactly the arguments `posts_create` will get. Fix what it reports
   (text too long, media count, options) and validate again.
4. Show the user a short preview per platform (account, text, media, when) and get a clear yes,
   unless they already said to post without asking.
5. Call `posts_create` with a new UUID as `idempotencyKey`; on a timeout retry with the same key so
   nothing posts twice. `publishNow: true` publishes now, `scheduledFor` (ISO 8601 with an offset)
   schedules, `useQueue: true` takes the next queue slot, and none of them saves a draft.

## 4. Check the result

Report each `platformPosts` entry: platform, status and `publishedUrl`. `processing` means the
platform is still handling a video; check again with `posts_get` in a minute. For `failed`, show
`error.message`; after the user fixes the cause, `posts_retry` publishes the failed accounts again.
For numbers, use `analytics_posts` or `analytics_overview`.
