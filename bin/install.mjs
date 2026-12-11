#!/usr/bin/env node
// Installs one skill of this repository for one agent, in one place.
//
//   npx github:happymalyo/agent-skills                 # asks what it needs
//   npx github:happymalyo/agent-skills chart-graphics  # asks agent and scope
//   npx github:happymalyo/agent-skills chart-graphics --agent claude --scope project
//
// Skills are discovered from `skills/*/SKILL.md`: nothing here names one.
// No dependency, Node 18 or later.

import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, resolve, sep } from "node:path";
import { createInterface } from "node:readline/promises";
import { listSkills } from "../lib/skills.mjs";

/**
 * Where each agent looks for skills. Supporting another agent is one entry
 * here; no skill has to change.
 */
const AGENTS = {
  claude: {
    label: "Claude Code",
    project: join(".claude", "skills"),
    global: join(homedir(), ".claude", "skills"),
  },
  codex: {
    label: "Codex",
    project: join(".codex", "skills"),
    global: join(process.env.CODEX_HOME ?? join(homedir(), ".codex"), "skills"),
  },
};

const SCOPES = {
  project: "This project only (current folder)",
  global: "Every project on this machine",
};

/** Written for people browsing the repository; the agent never reads them. */
const NOT_INSTALLED = new Set(["README.md", "examples"]);

const USAGE = `Usage: agent-skills [skill] [options]

  --agent <${Object.keys(AGENTS).join("|")}>     the agent to install for
  --scope <${Object.keys(SCOPES).join("|")}>   this project, or the whole machine
  --force                    replace a skill that is already installed
  --list                     list the skills and exit
  --help                     show this message

Without a skill, an agent or a scope, the command asks.`;

const parseArgs = (argv) => {
  const options = { skill: undefined, agent: undefined, scope: undefined };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--agent" || arg === "--scope") {
      options[arg.slice(2)] = argv[++index];
    } else if (arg.startsWith("--agent=") || arg.startsWith("--scope=")) {
      const [key, value] = arg.slice(2).split("=");
      options[key] = value;
    } else if (arg === "--force" || arg === "--list" || arg === "--help") {
      options[arg.slice(2)] = true;
    } else if (arg === "-h") {
      options.help = true;
    } else if (arg.startsWith("-")) {
      throw new Error(`Unknown option ${arg}`);
    } else if (options.skill === undefined) {
      options.skill = arg;
    } else {
      throw new Error(`One skill at a time: got "${options.skill}" and "${arg}"`);
    }
  }
  return options;
};

const summary = (text, length = 90) =>
  text.length > length ? `${text.slice(0, length - 1).trimEnd()}…` : text;

/** Asks for one of `choices` ({ value: label }) and returns its value. */
const choose = async (prompt, question, choices) => {
  const values = Object.keys(choices);
  console.log(`\n${question}`);
  values.forEach((value, index) => {
    console.log(`  ${index + 1}. ${choices[value]}`);
  });
  for (;;) {
    const answer = (await prompt.question("> ")).trim();
    const byNumber = values[Number(answer) - 1];
    if (byNumber) {
      return byNumber;
    }
    if (values.includes(answer)) {
      return answer;
    }
    console.log(`Type a number from 1 to ${values.length}.`);
  }
};

const main = async () => {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    console.log(USAGE);
    return;
  }

  const skills = listSkills();
  if (skills.length === 0) {
    throw new Error("No skill found in this repository.");
  }
  if (options.list) {
    for (const skill of skills) {
      console.log(`${skill.name}\n  ${summary(skill.description)}\n`);
    }
    return;
  }

  for (const [key, known] of [
    ["skill", skills.map((skill) => skill.name)],
    ["agent", Object.keys(AGENTS)],
    ["scope", Object.keys(SCOPES)],
  ]) {
    if (options[key] !== undefined && !known.includes(options[key])) {
      throw new Error(`Unknown ${key} "${options[key]}". Known: ${known.join(", ")}.`);
    }
  }

  const missing = ["skill", "agent", "scope"].filter((key) => options[key] === undefined);
  const interactive = process.stdin.isTTY && process.stdout.isTTY;
  if (missing.length > 0 && !interactive) {
    throw new Error(`Missing ${missing.join(", ")}.\n\n${USAGE}`);
  }

  const prompt = interactive
    ? createInterface({ input: process.stdin, output: process.stdout })
    : null;
  try {
    options.skill ??= await choose(
      prompt,
      "Which skill?",
      Object.fromEntries(
        skills.map((skill) => [skill.name, `${skill.name} — ${summary(skill.description, 70)}`])
      )
    );
    options.agent ??= await choose(
      prompt,
      "For which agent?",
      Object.fromEntries(Object.entries(AGENTS).map(([key, agent]) => [key, agent.label]))
    );
    options.scope ??= await choose(prompt, "Where?", SCOPES);

    const skill = skills.find((candidate) => candidate.name === options.skill);
    const agent = AGENTS[options.agent];
    const destination = resolve(agent[options.scope], skill.name);

    if (existsSync(destination)) {
      const replace =
        options.force ||
        (prompt !== null &&
          /^y(es)?$/i.test(
            (await prompt.question(`\n${destination} already exists. Replace it? [y/N] `)).trim()
          ));
      if (!replace) {
        throw new Error(
          `${destination} already exists. Nothing was changed; pass --force to replace it.`
        );
      }
      rmSync(destination, { recursive: true });
    }

    mkdirSync(destination, { recursive: true });
    cpSync(skill.dir, destination, {
      recursive: true,
      filter: (source) => !NOT_INSTALLED.has(relative(skill.dir, source).split(sep)[0]),
    });

    console.log(`\nInstalled ${skill.name} for ${agent.label}:\n  ${destination}`);
  } finally {
    prompt?.close();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
