// Checks the skills and manifests without network access:
// - every SKILL.md follows the Agent Skills spec (https://agentskills.io/specification), so the same
//   files load in Claude Code, Codex, Cursor and other clients;
// - every Ampost tool a skill names exists on the MCP server, and every example's arguments are
//   arguments of its tool (test/mcp-tools.json, exported from the server code);
// - the marketplace, plugin and package manifests agree;
// - the umbrella skill social-media-posting calls only real `ampost` CLI commands and flags
//   (test/cli-commands.json, from `ampost-cli --help`), and its ClawHub copy carries ?ref=clawhub.
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { buildClawhub, SKILL as UMBRELLA } from "../scripts/build-clawhub.mjs";
import { test } from "node:test";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const readJson = (path) => JSON.parse(read(path));

const snapshot = readJson("test/mcp-tools.json");
const tools = new Map(snapshot.tools.map((tool) => [tool.name, tool]));
const platforms = Object.keys(snapshot.platformOptions);
const pkg = readJson("package.json");
const plugin = readJson("plugin/.claude-plugin/plugin.json");
const marketplace = readJson(".claude-plugin/marketplace.json");
const cli = readJson("test/cli-commands.json").commands;

const SPEC_FIELDS = ["name", "description", "license", "compatibility", "metadata", "allowed-tools"];
const TOOL_PREFIXES = ["accounts", "analytics", "docs", "feedback", "media", "platform_sets", "platforms", "posts", "queue", "webhooks"];
const TOOL_PATTERN = new RegExp(`^(?:mcp__\\w+?__)?((?:${TOOL_PREFIXES.join("|")})_[a-z_]+)$`);

/**
 * The YAML subset the skills use: `key: value` lines, nested maps by two-space indent, and `- item`
 * lists (the umbrella skill's `metadata.openclaw`).
 */
function parseFrontmatter(source) {
  const match = source.match(/^---\n([\s\S]*?)\n---\n/);
  assert.ok(match, "SKILL.md must start with --- frontmatter");
  const fields = {};
  const stack = [{ indent: -1, node: fields }];
  let pending = null; // a `key:` with no value: a map or a list, decided by the next line
  for (const line of match[1].split("\n")) {
    const indent = line.match(/^ */)[0].length;
    while (stack.length > 1 && indent <= stack.at(-1).indent) stack.pop();
    const item = line.match(/^ *- (.+)$/);
    if (item) {
      assert.ok(pending, `list item without a key: ${line}`);
      if (!Array.isArray(pending.parent[pending.key])) pending.parent[pending.key] = [];
      pending.parent[pending.key].push(unquote(item[1]));
      continue;
    }
    const pair = line.match(/^ *([\w-]+):\s*(.*)$/);
    assert.ok(pair, `unexpected frontmatter line: ${line}`);
    const parent = stack.at(-1).node;
    assert.ok(!Array.isArray(parent), `unexpected frontmatter line: ${line}`);
    if (pair[2] === "") {
      parent[pair[1]] = {};
      pending = { parent, key: pair[1] };
      stack.push({ indent, node: parent[pair[1]] });
    } else {
      parent[pair[1]] = unquote(pair[2]);
    }
  }
  return { fields, body: source.slice(match[0].length) };
}

function unquote(value) {
  return /^".*"$/.test(value) ? JSON.parse(value) : value;
}

/** Each ```json block with the tool named in backticks on the line before it ("`posts_validate` arguments:"). */
function examples(body) {
  const found = [];
  const pattern = /([^\n]*)\n\n?```json\n([\s\S]*?)\n```/g;
  for (const [, intro, json] of body.matchAll(pattern)) {
    const tool = intro.match(/`([a-z_]+)` arguments:\s*$/)?.[1];
    if (tool) found.push({ tool, args: JSON.parse(json) });
  }
  return found;
}

const skillNames = readdirSync(join(root, "skills"), { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const taskSkills = skillNames.filter((name) => name !== UMBRELLA);

/** A skill's markdown files, relative to its folder: SKILL.md and its references. */
function skillFiles(name, dir = join(root, "skills", name)) {
  const references = existsSync(join(dir, "references")) ? readdirSync(join(dir, "references")).sort() : [];
  return ["SKILL.md", ...references.map((file) => `references/${file}`)];
}

/** The text an agent reads: SKILL.md without its frontmatter, then every reference. */
function skillText(name) {
  return skillFiles(name)
    .map((file) => read(`skills/${name}/${file}`))
    .map((source, index) => (index === 0 ? parseFrontmatter(source).body : source))
    .join("\n");
}

test("the repo ships the seven task skills and the umbrella skill", () => {
  assert.deepEqual(taskSkills, [
    "blog-to-posts",
    "csv-bulk-import",
    "post-everywhere",
    "reconnect-accounts",
    "repurpose-video",
    "schedule-week",
    "weekly-analytics-report",
  ]);
  assert.ok(skillNames.includes(UMBRELLA));
});

for (const name of skillNames) {
  test(`${name}: SKILL.md follows the Agent Skills spec`, () => {
    const source = read(`skills/${name}/SKILL.md`);
    const { fields, body } = parseFrontmatter(source);

    for (const key of Object.keys(fields)) {
      assert.ok(SPEC_FIELDS.includes(key), `${key} is not an Agent Skills field; other clients refuse it`);
    }
    assert.equal(fields.name, name, "name must match the folder");
    assert.match(fields.name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(fields.name.length <= 64);
    assert.ok(fields.description.length > 0 && fields.description.length <= 1024, "description: 1-1024 characters");
    assert.ok(!/[<>]/.test(fields.description), "no angle brackets in the description");
    assert.ok(fields.compatibility.length <= 500, "compatibility: at most 500 characters");
    assert.equal(fields.license, pkg.license);
    assert.equal(fields.metadata.version, pkg.version, "metadata.version follows package.json");
    for (const [key, value] of Object.entries(fields.metadata)) {
      if (key !== "openclaw") assert.equal(typeof value, "string", `metadata.${key} must be a string`);
    }

    assert.ok(body.split("\n").length < 500, "keep SKILL.md under 500 lines");
    assert.ok(!/\$ARGUMENTS|\$\{CLAUDE_/.test(skillText(name)), "Claude Code substitutions do not work in other clients");
  });

  test(`${name}: its description names only live platforms, and X with the plan note`, () => {
    const { description } = parseFrontmatter(read(`skills/${name}/SKILL.md`)).fields;
    assertPlatformNote(description, name);
  });

  test(`${name}: every tool it names exists on the MCP server`, () => {
    const named = [...skillText(name).matchAll(/`([^`\s]+)`/g)]
      .map(([, code]) => code.match(TOOL_PATTERN)?.[1])
      .filter(Boolean);
    assert.ok(named.length > 0);
    for (const tool of named) assert.ok(tools.has(tool), `${tool} is not an Ampost MCP tool`);
  });

  test(`${name}: its example calls a real tool with real arguments`, () => {
    const found = examples(skillText(name));
    assert.ok(found.length > 0, "each skill has a `<tool>` arguments: example");

    for (const { tool, args } of found) {
      const spec = tools.get(tool);
      assert.ok(spec, `${tool} is not an Ampost MCP tool`);
      for (const key of Object.keys(args)) assert.ok(spec.arguments.includes(key), `${tool} has no argument ${key}`);
      for (const key of spec.required) assert.ok(key in args, `${tool} requires ${key}`);

      const targeted = (args.targets ?? []).flatMap((target) => target.platforms);
      for (const platform of targeted) assert.ok(platforms.includes(platform), `unknown platform ${platform}`);
      for (const [platform, options] of Object.entries(args.options ?? {})) {
        assert.ok(targeted.includes(platform), `options.${platform} needs ${platform} in targets`);
        for (const key of Object.keys(options)) {
          assert.ok(snapshot.platformOptions[platform].includes(key), `options.${platform} has no field ${key}`);
        }
      }
    }
  });
}

/** LinkedIn and TikTok never as "coming soon", and X only with "depends on plan". */
function assertPlatformNote(text, where) {
  assert.doesNotMatch(text, /LinkedIn[^.;]*coming soon/i, `${where}: LinkedIn is live, not coming soon`);
  assert.doesNotMatch(text, /TikTok[^.;]*coming soon/i, `${where}: TikTok is live, not coming soon`);
  if (/\bX\b/.test(text)) assert.match(text, /X depends on plan|X, which depends on plan|where X depends on plan/, `${where}: X needs the plan note`);
}

test("the plugin and marketplace descriptions name only live platforms, and X with the plan note", () => {
  assertPlatformNote(plugin.description, "plugin.json");
  assertPlatformNote(marketplace.description, "marketplace.json");
  for (const entry of marketplace.plugins) assertPlatformNote(entry.description, `marketplace.json ${entry.name}`);
});

test("the marketplace lists the plugin in plugin/, under the manifest's name", () => {
  assert.equal(marketplace.plugins.length, 1);
  assert.equal(marketplace.plugins[0].name, plugin.name, "entry name and plugin.json name must match");
  assert.equal(marketplace.plugins[0].source, "./plugin");
  assert.equal(plugin.license, pkg.license);
  assert.ok(existsSync(join(root, "plugin", plugin.icon)), "plugin.json icon exists");
});

test("the plugin connects the hosted MCP server with OAuth (no key in the config)", () => {
  const { mcpServers } = readJson("plugin/.mcp.json");
  assert.deepEqual(Object.keys(mcpServers), ["ampost"]);
  assert.equal(mcpServers.ampost.type, "http");
  assert.equal(mcpServers.ampost.url, `${snapshot.server}/connector`, "the URL of the listed Claude connector, so the directory matches them");
  assert.equal(mcpServers.ampost.headers, undefined, "a static Authorization header turns off OAuth sign-in");
});

const AMPOST_LINK = /https:\/\/ampost\.io[^\s)"'`>]*/g;

test("links to ampost.io carry ?ref=github", () => {
  const files = ["README.md", ".claude-plugin/marketplace.json", ...taskSkills.map((name) => `skills/${name}/SKILL.md`)];
  for (const file of files) {
    for (const [url] of read(file).matchAll(AMPOST_LINK)) {
      assert.match(url, /[?&]ref=github/, `${file}: ${url}`);
    }
  }
});

// The umbrella skill for skills.sh and ClawHub: the CLI is the main path, MCP is optional.

const umbrella = parseFrontmatter(read(`skills/${UMBRELLA}/SKILL.md`));

test(`${UMBRELLA}: declares what ClawHub checks: the key and the binaries it runs`, () => {
  assert.deepEqual(umbrella.fields.metadata.openclaw, {
    requires: { env: ["AMPOST_API_KEY"], bins: ["node", "npx"] },
    primaryEnv: "AMPOST_API_KEY",
    homepage: "https://ampost.io/?ref=skills-sh",
  });
  const text = skillText(UMBRELLA);
  const envs = new Set([...text.matchAll(/\b(AMPOST_[A-Z_]+)\b/g)].map(([, env]) => env));
  assert.deepEqual([...envs], ["AMPOST_API_KEY"], "every environment variable the skill reads is declared");
  assert.ok(!/\bcurl\b|\bwget\b|\bjq\b|\bpython/.test(text), "the skill runs only node and npx");
});

test(`${UMBRELLA}: runs ampost-cli only at the exact version its flags were checked against`, () => {
  // ClawScan flags an unpinned `npx ampost-cli` as a supply-chain risk.
  const version = readJson("test/cli-commands.json").source.match(/^ampost-cli (\d+\.\d+\.\d+) --help$/)?.[1];
  assert.ok(version, "test/cli-commands.json names the CLI version");
  const text = [read(`skills/${UMBRELLA}/SKILL.md`), read("README.md")].join("\n");
  const uses = [...text.matchAll(/ampost-cli(@[^\s`)]*)?(?=[\s`)])/g)].filter(([, at], i, all) => {
    const before = text.slice(Math.max(0, all[i].index - 25), all[i].index);
    return /npx(?: -y)?\s+$|npm install -g\s+$/.test(before);
  });
  assert.ok(uses.length >= 2);
  for (const [use, at] of uses) assert.equal(at, `@${version}`, `${use} must be ampost-cli@${version}`);
});

test(`${UMBRELLA}: every ampost command and flag it uses exists in the CLI`, () => {
  const commands = Object.keys(cli).sort((a, b) => b.length - a.length);
  const text = skillText(UMBRELLA);
  // Commands in code: `ampost ...` spans and lines of ```sh blocks, with \ continuations joined.
  const blocks = [...text.matchAll(/```sh\n([\s\S]*?)```/g)].flatMap(([, code]) => code.replace(/\\\n\s*/g, " ").split("\n"));
  const spans = [...text.replace(/\n\s*/g, " ").matchAll(/`(ampost [^`]+)`/g)].map(([, code]) => code);
  const calls = [...blocks, ...spans].flatMap((line) => [...line.matchAll(/(?:^|\s)ampost ([^#]*)/g)].map(([, rest]) => rest.trim()));
  assert.ok(calls.length > 10);
  for (const call of calls) {
    if (/^<command>/.test(call)) continue;
    const command = commands.find((name) => call === name || call.startsWith(`${name} `));
    assert.ok(command, `ampost ${call}: unknown command`);
    for (const [flag] of call.slice(command.length).matchAll(/(?<=^|\s)--?[a-z][a-z-]*/g)) {
      assert.ok(cli[command].includes(flag), `ampost ${command} has no ${flag}`);
    }
  }
});

test(`${UMBRELLA}: the router lists a reference file for each task skill`, () => {
  for (const name of taskSkills) {
    assert.ok(umbrella.body.includes(`(references/${name}.md)`), `no router row for ${name}`);
    assert.ok(existsSync(join(root, "skills", UMBRELLA, "references", `${name}.md`)));
  }
  for (const [, target] of skillText(UMBRELLA).matchAll(/\]\(((?:references\/)?[a-z-]+\.md)\)/g)) {
    const path = target.startsWith("references/") ? target : `references/${target}`;
    assert.ok(existsSync(join(root, "skills", UMBRELLA, path)), `broken link ${target}`);
  }
});

test(`${UMBRELLA}: names LinkedIn and TikTok as live`, () => {
  for (const line of skillText(UMBRELLA).split("\n")) {
    if (/LinkedIn|TikTok/.test(line)) assert.doesNotMatch(line, /coming soon|coming_soon|PLATFORM_COMING_SOON/i, line);
  }
});

test(`${UMBRELLA}: the title counts every platform and the -p list names each one`, () => {
  const [, named, more] = umbrella.body.match(/^# Ampost: post to (.+) \+ (\d+) more$/m);
  assert.equal(named.split(", ").length + Number(more), platforms.length, "SKILL.md title");
  assert.ok(read("README.md").includes(`post to ${named} + ${more} more"`), "the ClawHub name in README.md matches the title");
  const list = umbrella.body.match(/^- `-p` takes ([\s\S]*?), from the default platform set/m)[1];
  for (const platform of platforms) assert.ok(list.includes(`\`${platform}\``), `-p list misses ${platform}`);
});

test("no skill and no README line calls TikTok coming soon", () => {
  const texts = [...taskSkills.map((name) => [name, skillText(name)]), ["README.md", read("README.md")]];
  for (const [where, text] of texts) {
    for (const line of text.split("\n")) {
      if (/TikTok/.test(line)) assert.doesNotMatch(line, /coming soon|coming_soon|PLATFORM_COMING_SOON/i, `${where}: ${line}`);
    }
  }
});

test(`${UMBRELLA}: links in the repo copy carry ?ref=skills-sh`, () => {
  for (const file of skillFiles(UMBRELLA)) {
    const urls = [...read(`skills/${UMBRELLA}/${file}`).matchAll(AMPOST_LINK)].map(([url]) => url);
    for (const url of urls) assert.match(url, /[?&]ref=skills-sh(?:$|[&#])/, `${file}: ${url}`);
  }
});

test(`${UMBRELLA}: the ClawHub copy carries ?ref=clawhub and no licence line`, () => {
  const out = mkdtempSync(join(tmpdir(), "clawhub-"));
  try {
    const dir = buildClawhub(out);
    assert.deepEqual(skillFiles(UMBRELLA, dir), skillFiles(UMBRELLA));
    let links = 0;
    for (const file of skillFiles(UMBRELLA, dir)) {
      const source = readFileSync(join(dir, file), "utf8");
      assert.ok(!source.includes("ref=skills-sh"), `${file} still has ref=skills-sh`);
      for (const [url] of source.matchAll(AMPOST_LINK)) {
        links++;
        assert.match(url, /[?&]ref=clawhub(?:$|[&#])/, `${file}: ${url}`);
      }
    }
    assert.ok(links > 5);
    const { fields } = parseFrontmatter(readFileSync(join(dir, "SKILL.md"), "utf8"));
    assert.equal(fields.license, undefined, "ClawHub publishes under MIT-0 and refuses other licence terms");
    assert.equal(fields.metadata.openclaw.homepage, "https://ampost.io/?ref=clawhub");
    assert.equal(fields.description, umbrella.fields.description);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
});

// hermes/: the Agent Plugins v1 package listed in the Hermes plugin catalog
// (NousResearch/hermes-agent plugin-catalog/ampost.yaml pins a commit of this folder).
test("hermes: the package points at the hosted MCP server, untrusted, with no key in the config", () => {
  const plugin = readJson("hermes/plugin.json");
  const { mcpServers } = readJson("hermes/mcp.json");
  assert.equal(plugin.name, "ampost");
  assert.deepEqual(Object.keys(mcpServers), ["ampost"]);
  assert.equal(mcpServers.ampost.type, "streamable-http");
  assert.equal(mcpServers.ampost.url, snapshot.server);
  assert.equal(mcpServers.ampost.headers, undefined, "a static Authorization header turns off OAuth sign-in");
  assert.equal(plugin.extensions["com.nousresearch.hermes"].servers.ampost.trust, "untrusted");
  assertPlatformNote(plugin.description, "hermes/plugin.json");
});

test("hermes: the ampost skill follows the spec and names only real tools", () => {
  const source = read("hermes/skills/ampost/SKILL.md");
  const { fields, body } = parseFrontmatter(source);
  for (const key of Object.keys(fields)) assert.ok(SPEC_FIELDS.includes(key), `${key} is not an Agent Skills field`);
  assert.equal(fields.name, "ampost");
  assert.equal(fields.metadata.version, readJson("hermes/plugin.json").version, "metadata.version follows hermes/plugin.json");
  assert.ok(fields.description.length <= 1024);
  assertPlatformNote(fields.description, "hermes skill");
  const named = [...body.matchAll(/`([^`\s]+)`/g)].map(([, code]) => code.match(TOOL_PATTERN)?.[1]).filter(Boolean);
  assert.ok(named.length > 0);
  for (const tool of named) assert.ok(tools.has(tool), `${tool} is not an Ampost MCP tool`);
});

test("hermes: links to ampost.io carry ?ref=hermes", () => {
  for (const file of ["hermes/README.md", "hermes/plugin.json", "hermes/skills/ampost/SKILL.md"]) {
    for (const [url] of read(file).matchAll(AMPOST_LINK)) assert.match(url, /[?&]ref=hermes/, `${file}: ${url}`);
  }
});

// gemini-extension.json: the repo root is a Gemini CLI extension (`gemini extensions install
// https://github.com/ampost-io/ampost-skills`, listed on geminicli.com/extensions). Gemini CLI loads the
// hosted server from the manifest, GEMINI.md as context and every skill in skills/.
// Fields: https://github.com/google-gemini/gemini-cli/blob/main/docs/extensions/reference.md
const GEMINI_FIELDS = ["name", "version", "description", "mcpServers", "contextFileName", "excludeTools", "settings", "migratedTo", "plan", "themes"];
const gemini = readJson("gemini-extension.json");

test("gemini: the manifest has Gemini CLI's fields, named and versioned like the repo", () => {
  for (const key of Object.keys(gemini)) assert.ok(GEMINI_FIELDS.includes(key), `${key} is not a gemini-extension.json field`);
  assert.equal(gemini.name, "ampost");
  assert.match(gemini.name, /^[a-z0-9]+(-[a-z0-9]+)*$/, "lowercase, numbers and dashes");
  assert.equal(gemini.version, pkg.version, "version follows package.json");
  assert.ok(gemini.description.length > 0 && gemini.description.length <= 500);
  assert.equal(gemini.settings, undefined, "no key setting: the server signs in with OAuth");
});

test("gemini: the description names the 11 platforms, and X with the plan note", () => {
  for (const platform of platforms) {
    const label = { twitter: "X", youtube: "YouTube", tiktok: "TikTok", linkedin: "LinkedIn" }[platform] ?? platform[0].toUpperCase() + platform.slice(1);
    assert.ok(gemini.description.includes(label), `description names ${label}`);
  }
  assertPlatformNote(gemini.description, "gemini-extension.json");
});

test("gemini: the extension connects the hosted MCP server over Streamable HTTP with OAuth (no key)", () => {
  assert.deepEqual(Object.keys(gemini.mcpServers), ["ampost"]);
  const server = gemini.mcpServers.ampost;
  assert.equal(server.httpUrl, snapshot.server, "httpUrl is Streamable HTTP, the full /mcp server");
  assert.equal(server.url, undefined, "url would mean SSE, which Ampost does not serve");
  assert.equal(server.headers, undefined, "a static Authorization header turns off OAuth sign-in");
  assert.equal(server.trust, undefined, "extensions may not set trust; every write is confirmed");
});

test("gemini: the context file exists and names only real tools", () => {
  assert.equal(gemini.contextFileName, "GEMINI.md");
  assert.ok(existsSync(join(root, gemini.contextFileName)));
  const text = read(gemini.contextFileName);
  const named = [...text.matchAll(/`([^`\s]+)`/g)].map(([, code]) => code.match(TOOL_PATTERN)?.[1]).filter(Boolean);
  assert.ok(named.length > 10);
  for (const tool of named) assert.ok(tools.has(tool), `${tool} is not an Ampost MCP tool`);
  for (const [, skill] of text.matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)) assert.ok(skillNames.includes(skill), `no skill ${skill}`);
  assert.ok(text.includes("/mcp auth ampost"), "says how to sign in");
});

test("gemini: the context file keeps the platform and ClawHub wording rules", () => {
  const text = read(gemini.contextFileName);
  for (const line of text.split("\n")) {
    if (/TikTok/.test(line)) assert.doesNotMatch(line, /coming soon|coming_soon|PLATFORM_COMING_SOON/i, line);
  }
  assert.match(text, /On LinkedIn, posts go to the user's personal profile/);
  assert.doesNotMatch(text, /without asking/i, "never publish or upload without asking the user");
  assert.match(text, /only the files the user chose/);
  assert.match(text, /get a clear yes/);
  assert.match(text, /ask when to publish/);
  for (const [url] of text.matchAll(AMPOST_LINK)) assert.match(url, /[?&]ref=gemini-cli/, url);
});

// plugin/: the Claude plugin (Claude Code marketplace and Anthropic's plugin directory): the hosted
// MCP server and one skill, so Claude has one clear skill to pick instead of eight overlapping ones.
test("plugin: ships exactly one skill, ampost", () => {
  const names = readdirSync(join(root, "plugin", "skills"), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  assert.deepEqual(names, ["ampost"]);
  assert.deepEqual(readdirSync(join(root, "plugin")).sort(), [".claude-plugin", ".mcp.json", "LICENSE", "README.md", "skills"]);
});

test("plugin: the ampost skill follows the spec and names only real tools", () => {
  const source = read("plugin/skills/ampost/SKILL.md");
  const { fields, body } = parseFrontmatter(source);
  for (const key of Object.keys(fields)) assert.ok(SPEC_FIELDS.includes(key), `${key} is not an Agent Skills field`);
  assert.equal(fields.name, "ampost");
  assert.equal(fields.license, plugin.license);
  assert.equal(fields.metadata.version, plugin.version, "metadata.version follows plugin.json");
  assert.ok(fields.description.length <= 1024 && !/[<>]/.test(fields.description));
  assertPlatformNote(fields.description, "plugin skill");
  assert.ok(body.split("\n").length < 500);
  const named = [...body.matchAll(/`([^`\s]+)`/g)].map(([, code]) => code.match(TOOL_PATTERN)?.[1]).filter(Boolean);
  assert.ok(named.length > 10);
  for (const tool of named) assert.ok(tools.has(tool), `${tool} is not an Ampost MCP tool`);
});

test("plugin: links to ampost.io carry ?ref=claude-plugin", () => {
  for (const file of ["plugin/README.md", "plugin/.claude-plugin/plugin.json", "plugin/skills/ampost/SKILL.md"]) {
    for (const [url] of read(file).matchAll(AMPOST_LINK)) assert.match(url, /[?&]ref=claude-plugin/, `${file}: ${url}`);
  }
});

test("plugin: its text names no server but the one it declares, and no install command", () => {
  // Anthropic's plugin directory refuses plugin text that tells Claude or the user to add another server.
  const declared = readJson("plugin/.mcp.json").mcpServers.ampost.url;
  for (const file of ["plugin/README.md", "plugin/skills/ampost/SKILL.md"]) {
    const text = read(file);
    for (const [url] of text.matchAll(/https:\/\/api\.ampost\.io[^\s)`"',]*/g)) assert.equal(url, declared, `${file}: ${url}`);
    assert.doesNotMatch(text, /claude (?:mcp|plugin) (?:add|install)|mcp add|npx |npm install/, `${file} has an install command`);
  }
});

test("plugin: the README says what the tools can do in the user's name, naming only real tools", () => {
  // Anthropic's plugin directory refuses a plugin whose text does not describe tools that publish or delete.
  const readme = read("plugin/README.md");
  assert.match(readme, /## What Claude can do in your name/);
  for (const word of ["publish", "Delete", "access"]) assert.ok(readme.includes(word), `README must say what tools ${word}`);
  const named = [...readme.matchAll(/`([a-z]+_[a-z_]+)`/g)].map(([, tool]) => tool).filter((t) => TOOL_PATTERN.test(t));
  assert.ok(named.length >= 22);
  for (const tool of named) assert.ok(tools.has(tool), `${tool} is not an Ampost MCP tool`);
});

test("plugin: no command-like text (the directory refuses slash commands, code, file and setting names)", () => {
  for (const file of ["plugin/README.md", "plugin/skills/ampost/SKILL.md"]) {
    const text = read(file);
    for (const pattern of [/`\/[a-z]/, /mcp__/, /\.mcp\.json/, /\bnpm\b|\bnpx\b/, /\$[A-Z{]/, /&#/, /\bPUT\b/, /```/, /[<>]/]) {
      assert.doesNotMatch(text, pattern, `${file} matches ${pattern}`);
    }
  }
});

test("plugin: the skill has no web addresses, links, or domain-like dotted paths", () => {
  // Once the plugin is live, the directory refuses a text change in any file with web addresses or
  // code that looks like a domain (e.g. `error.report` matches the `.report` TLD, like `window.top`),
  // except the README, changelog, licence and link fields.
  const text = read("plugin/skills/ampost/SKILL.md");
  assert.doesNotMatch(text, /https?:\/\/|\]\(|\bhttps\b|\bURLs?\b|download/);
  assert.doesNotMatch(text, /[a-zA-Z0-9_-]+\.[a-zA-Z]{2,}/, "dotted identifiers can look like a web address (e.g. error.report)");
});
