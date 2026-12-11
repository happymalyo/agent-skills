# Contributing

Fixes, sharper wording and new skills are welcome. This guide says what a
skill in this repository must look like, so that every one of them can be
dropped into any project.

## What belongs here

A skill is accepted when it is:

- **Portable** — no client or company name, no private code, no path,
  table, identifier or screenshot from a real project. Describe the
  method; write fresh examples with neutral names (`orders`,
  `costBreakdown`).
- **Committed to one stack** — named tools and major versions, not a
  survey of options. A different stack is a different skill.
- **Deferential to the project** — it starts by reading what the project
  already has, and says that the project's conventions win.
- **Checkable** — it ends with a list of things to verify, each of them
  observable (a request count, a visual state, a passing test).

If you are unsure whether an idea fits, open an issue before writing it.

## Layout of a skill

```
skills/<skill-name>/
├── README.md
├── SKILL.md
├── references/
│   └── <topic>.md
└── examples/
```

Everything about a skill lives in its folder — its page, its screenshots,
its demo. Nothing about a single skill goes at the repository root.

- `<skill-name>` is lowercase, hyphenated, and equals the `name` in the
  front matter.
- `SKILL.md` stays under about 200 lines: when to use the skill, the
  rules, the workflow, and pointers to the references.
- `README.md` is for people deciding whether to use the skill: what it
  produces, and the stacks it supports and does not support.
- **You write no install instructions and register the skill nowhere.**
  The repository's installer discovers every folder under `skills/` that
  holds a `SKILL.md`. Your skill is installable the moment it is merged:
  `npx github:happymalyo/agent-skills <skill-name>`.
- Only `SKILL.md`, `references/` and any other file the agent needs are
  installed. `README.md` and `examples/` are for people and stay in the
  repository, so do not put anything the agent must read in them.
- `examples/` is optional: a demo or screenshots of the result, on
  invented data. A skill with nothing visual to show does not need it.
- `references/` holds what is only needed part of the time — setup code,
  recipes, long checklists. `SKILL.md` says when to read each file.

## `SKILL.md`

```markdown
---
name: skill-name
description: What it does, the stack it commits to, and the words a user
  would say when they need it. Say what it does not cover.
---
```

The description is what makes an agent load the skill, so it carries the
trigger words (the task, the tool names, the symptoms) and the limits.

In the body:

- Give the reason with each rule. A rule with its why is applied to cases
  the author did not foresee; a bare "never" is not.
- Prefer a table for choices and a short code block for shapes.
- Mark what is a default of the skill and what is a hard requirement of
  the tool.
- Code samples are TypeScript-strict where they are TypeScript: no `any`,
  no unused names. Say so if a sample is a sketch.

## Changing an existing skill

- One concern per pull request.
- Say what went wrong without the change — the task, what the agent did,
  what it should have done. A change that fixes an observed failure is
  easy to accept; a restyling is not.
- If you change a value in a recipe, say where the new value comes from.
- Keep the README's skill table in step: a new skill adds a row, a
  changed scope updates its line.

## Before opening a pull request

Run the structure check — the same one the CI runs on every pull request:

```bash
node scripts/validate.mjs
```

It checks what a machine can decide: every skill has a `SKILL.md` whose
`name` equals its folder and a `README.md`, every file under
`references/` is mentioned in `SKILL.md`, relative links
and images resolve, and each skill has its row in the root README. It
validates the repository, not the kind of change, so a typo fix passes
without doing anything special.

What it cannot decide is yours to check:

- [ ] No name, path or data from a real project anywhere in the diff.
- [ ] You tried the skill on a real task and it did what the text says.

## Commits and pull requests

- Conventional commit messages, in English, without scope:
  `feat: add form-validation skill`, `fix: correct stacked bar recipe`.
- A pull request describes the problem first, then the change.

## Reporting a problem

Open an issue with the skill's name, the task you gave the agent, what it
produced and what you expected. The agent and model used help too.

## License

By contributing you agree that your contribution is released under the
repository's [MIT license](LICENSE).
