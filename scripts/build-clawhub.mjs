// Copies skills/social-media-posting to dist/clawhub/social-media-posting for ClawHub:
// - links to ampost.io carry ?ref=clawhub instead of ?ref=skills-sh, so sign-ups show where they came from;
// - the `license: MIT` line is dropped, because ClawHub publishes every skill under MIT-0 and refuses
//   other licence terms in SKILL.md.
// Then publish the folder (README, "Publish to ClawHub").
//
//   node scripts/build-clawhub.mjs
import { cpSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const SKILL = "social-media-posting";

const root = fileURLToPath(new URL("..", import.meta.url));

/** The ClawHub version of one text file of the skill. */
export function toClawhub(text, file) {
  let out = text.replaceAll("ref=skills-sh", "ref=clawhub");
  if (file === "SKILL.md") out = out.replace(/^license: MIT\n/m, "");
  return out;
}

export function buildClawhub(outDir = join(root, "dist/clawhub")) {
  const source = join(root, "skills", SKILL);
  const target = join(outDir, SKILL);
  rmSync(target, { recursive: true, force: true });
  cpSync(source, target, { recursive: true });
  for (const file of listFiles(target)) {
    const path = join(target, file);
    writeFileSync(path, toClawhub(readFileSync(path, "utf8"), file));
  }
  return target;
}

function listFiles(dir, prefix = "") {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? listFiles(path, `${prefix}${name}/`) : [`${prefix}${name}`];
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log(`Built ${buildClawhub()}`);
}
