#!/usr/bin/env node
// Checks that the repository is still a valid set of skills. It validates
// the state of the tree, not the kind of change: a typo fix passes because
// nothing structural moved, not because it is exempt.
//
// Run: node scripts/validate.mjs
// No dependency, Node 18 or later.

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { ROOT, readFrontMatter, SKILLS_DIR } from "../lib/skills.mjs";

const SKILL_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const MAX_DESCRIPTION_LENGTH = 1024;
const IGNORED_DIRS = new Set([".git", "node_modules"]);

const errors = [];
const fail = (file, message) => {
  errors.push(`${relative(ROOT, file) || "."}: ${message}`);
};

const isDirectory = (path) => existsSync(path) && statSync(path).isDirectory();

const checkSkill = (name) => {
  const dir = join(SKILLS_DIR, name);
  const skillFile = join(dir, "SKILL.md");

  if (!SKILL_NAME.test(name)) {
    fail(dir, "folder name must be lowercase words separated by hyphens");
  }
  if (!existsSync(skillFile)) {
    fail(dir, "missing SKILL.md");
    return;
  }

  const text = readFileSync(skillFile, "utf8");
  const frontMatter = readFrontMatter(text);
  if (!frontMatter) {
    fail(skillFile, "must start with a front matter block between two `---` lines");
    return;
  }
  if (!frontMatter.name) {
    fail(skillFile, "front matter has no `name`");
  } else if (frontMatter.name !== name) {
    fail(skillFile, `\`name\` is \`${frontMatter.name}\`, expected \`${name}\` (the folder name)`);
  }
  const description = frontMatter.description ?? "";
  if (!description) {
    fail(skillFile, "front matter has no `description`");
  } else if (description.length > MAX_DESCRIPTION_LENGTH) {
    fail(
      skillFile,
      `\`description\` is ${description.length} characters, the limit is ${MAX_DESCRIPTION_LENGTH}`
    );
  }

  if (!existsSync(join(dir, "README.md"))) {
    fail(dir, "missing README.md — the page people read to decide whether to use the skill");
  }

  const referencesDir = join(dir, "references");
  if (isDirectory(referencesDir)) {
    for (const file of readdirSync(referencesDir)) {
      if (!text.includes(`references/${file}`)) {
        fail(
          join(referencesDir, file),
          "is never mentioned in SKILL.md — say when to read it, or remove it"
        );
      }
    }
  }
};

const markdownFiles = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return IGNORED_DIRS.has(entry.name) ? [] : markdownFiles(path);
    }
    return entry.name.endsWith(".md") ? [path] : [];
  });

const withoutCode = (text) =>
  text.replace(/^(```|~~~)[\s\S]*?^\1.*$/gm, "").replace(/`[^`\n]*`/g, "");

const checkLinks = (file) => {
  const text = withoutCode(readFileSync(file, "utf8"));
  const targets = [
    ...text.matchAll(/!?\[[^\]]*\]\(([^)\s]+)[^)]*\)/g),
    ...text.matchAll(/\b(?:src|href)="([^"]+)"/g),
  ].map((match) => match[1]);
  for (const target of targets) {
    if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(target)) {
      continue; // external link or in-page anchor
    }
    const path = decodeURIComponent(target.split("#")[0]);
    if (path && !existsSync(resolve(dirname(file), path))) {
      fail(file, `link to \`${target}\` points at nothing`);
    }
  }
};

if (!isDirectory(SKILLS_DIR)) {
  fail(SKILLS_DIR, "the `skills/` folder is missing");
} else {
  const skills = readdirSync(SKILLS_DIR, { withFileTypes: true });
  for (const entry of skills) {
    if (entry.isDirectory()) {
      checkSkill(entry.name);
    } else if (!entry.name.startsWith(".")) {
      fail(join(SKILLS_DIR, entry.name), "only skill folders belong directly under `skills/`");
    }
  }

  const readmeFile = join(ROOT, "README.md");
  const readme = existsSync(readmeFile) ? readFileSync(readmeFile, "utf8") : "";
  for (const entry of skills) {
    if (entry.isDirectory() && !readme.includes(`](skills/${entry.name}/)`)) {
      fail(
        readmeFile,
        `skill \`${entry.name}\` has no row in the skills table (link to skills/${entry.name}/)`
      );
    }
  }
}

for (const file of markdownFiles(ROOT)) {
  checkLinks(file);
}

if (errors.length > 0) {
  console.error(`${errors.length} problem${errors.length > 1 ? "s" : ""} found:\n`);
  for (const error of errors) {
    console.error(`  - ${error}`);
  }
  console.error("\nSee CONTRIBUTING.md for what a skill must look like.");
  process.exit(1);
}

console.log("All skills are valid.");
