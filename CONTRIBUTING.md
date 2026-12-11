# Contributing

Fixes and new skills are welcome. Check your change before you push:

```bash
node scripts/validate.mjs
```

The CI runs the same command. A typo fix passes it untouched.

## Add a skill

```
skills/<skill-name>/
├── SKILL.md        # for the agent
├── README.md       # for people
├── references/     # optional: what the agent reads only when needed
└── examples/       # optional: a demo, screenshots
```

Then add a row to the table in the root [README](README.md). That's all:
the installer finds the folder by itself. No install instructions, nothing
to register.

## Rules

- **Portable.** No client or company name, no private code, no path, table or screenshot from a real project. Invented examples only.
- **One stack.** Named tools and major versions. Another stack is another skill.
- **The project wins.** The skill reads the project first and says its conventions come first.
- **Checkable.** It ends with things to verify that can be observed.

## SKILL.md

```markdown
---
name: skill-name
description: What it does, the stack, the words a user would say, and what it does not cover.
---
```

- `name` equals the folder name: lowercase, hyphenated.
- The description is what makes the agent load the skill. Put the trigger words in it.
- Keep it under about 200 lines. Move the rest to `references/` and say when to read each file.
- Give the reason with each rule.

## What gets installed

`SKILL.md`, `references/` and anything else the agent needs. `README.md`
and `examples/` stay in the repository — put nothing the agent must read
in them.

## Pull requests

- One concern per pull request.
- Say what went wrong first, then the change.
- Conventional commits, in English: `feat: add form-validation skill`.

Contributions are released under the [MIT license](LICENSE).
