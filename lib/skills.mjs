// What the repository knows about its skills, read from the folders
// themselves. The installer and the structure check both go through here,
// so a skill exists for one exactly when it exists for the other — and
// adding a skill never means registering it anywhere.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SKILLS_DIR = join(ROOT, "skills");

/** The `key: value` pairs of a leading `---` block, or null without one. */
export const readFrontMatter = (text) => {
  const lines = text.split(/\r?\n/);
  if (lines[0] !== "---") {
    return null;
  }
  const end = lines.indexOf("---", 1);
  if (end === -1) {
    return null;
  }
  const fields = {};
  let current = null;
  for (const line of lines.slice(1, end)) {
    const pair = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/);
    if (pair) {
      current = pair[1];
      fields[current] = pair[2].trim();
    } else if (current && /^\s+\S/.test(line)) {
      // A value continued on an indented line.
      fields[current] = `${fields[current]} ${line.trim()}`.trim();
    }
  }
  return fields;
};

/** Every folder under `skills/` that holds a `SKILL.md`, by name. */
export const listSkills = () => {
  if (!existsSync(SKILLS_DIR)) {
    return [];
  }
  return readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => ({ name: entry.name, dir: join(SKILLS_DIR, entry.name) }))
    .filter((skill) => existsSync(join(skill.dir, "SKILL.md")))
    .map((skill) => {
      const text = readFileSync(join(skill.dir, "SKILL.md"), "utf8");
      return { ...skill, description: readFrontMatter(text)?.description ?? "" };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
};
