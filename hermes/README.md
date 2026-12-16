# Ampost plugin for Hermes Agent

The official [Ampost](https://ampost.io?ref=hermes) plugin for [Hermes Agent](https://hermesagent.com)
and other clients that read [Agent Plugins](https://agent-plugins.org) packages. Publish, schedule and
track posts on Instagram, Facebook, Threads, TikTok, X, YouTube, Pinterest, Bluesky, Telegram and
Discord (LinkedIn is coming soon) through Ampost's hosted Model Context Protocol server.

It is a portable Agent Plugins v1 package: `plugin.json`, `mcp.json` (the hosted MCP server at
`https://api.ampost.io/mcp`, Streamable HTTP) and one `ampost` skill. There is no plugin code and no API
key in the package: you sign in with your Ampost account through OAuth in the browser.

## What you need

- An Ampost account. The [Free plan](https://ampost.io/pricing?ref=hermes) needs no card: 2 social
  accounts and 15 posts a month, published right away (scheduling is on the paid plans).
- At least one social account connected. The skill hands you a connect link if none is.

## Hermes Agent

Hermes needs MCP support; with a pip install that is the `mcp` extra (`pip install "hermes-agent[mcp]"`).

```bash
hermes plugins install ampost          # from the Hermes plugin catalog
hermes plugins enable ampost
```

Then add the server with OAuth and sign in:

```bash
hermes mcp add ampost --url https://api.ampost.io/mcp --auth oauth
hermes mcp test ampost
```

Or put it in `~/.hermes/config.yaml` and run `hermes mcp login ampost`:

```yaml
mcp_servers:
  ampost:
    url: "https://api.ampost.io/mcp"
    auth: oauth
    trust: untrusted
```

The package marks the server untrusted, so Hermes asks before each Ampost tool call that is not
read-only, and refuses them in unattended runs (cron, a gateway with no person). Approve per tool with
Once, Session or Always.

Try it: *"List my connected Ampost accounts"* (read-only), then *"Post this photo to Instagram and
Threads now"*.

## Other agents

Any client that reads Agent Plugins packages can use this folder as is. Otherwise, add
`https://api.ampost.io/mcp` as a Streamable HTTP MCP server with OAuth and copy `skills/ampost`. Setup
for Claude, Cursor, Codex, VS Code and other clients is in the
[MCP install guide](https://ampost.io/docs/mcp/install?ref=hermes), and more task skills are in the
[root of this repository](../README.md).

## Disclosure

- Every tool call goes to Ampost's hosted server (`api.ampost.io`) and acts on the signed-in user's
  Ampost workspace. The tool set is served by that server at runtime and is not part of this package.
- Publishing and scheduling tools post publicly to the user's connected social accounts. Other tools
  edit, unpublish or delete posts, connect and disconnect accounts, and manage platform sets, the
  posting queue and webhooks. Posts count toward the plan's monthly limit.
- OAuth tokens are stored by Hermes. Access can be revoked at any time from the Ampost dashboard.
- This package stores no credentials, reads no environment variables or local files, runs no hooks,
  scripts or background processes, and sends no telemetry.

## Links

- [MCP server docs](https://ampost.io/docs/mcp?ref=hermes)
- [API documentation](https://ampost.io/docs?ref=hermes)
- [Privacy policy](https://ampost.io/privacy?ref=hermes)
- [Terms of service](https://ampost.io/tos?ref=hermes)
- Support: support@ampost.io

## License

The plugin files are licensed under the [MIT License](LICENSE). Use of the Ampost service is governed
by Ampost's terms and privacy policy.
