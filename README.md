# agent-skills

Skills for AI coding agents, written for freelance work: each one is meant
to be dropped into a client project of any kind and be useful from the
first task.

A skill is a folder with a `SKILL.md` that tells the agent how to approach
one kind of work — which tools to use, how to structure the code, what to
check before calling it done. The agent loads it only when the task calls
for it.

## Skills

Each skill is self-contained. Open its page to see what it produces and
whether it fits your stack.

| Skill | Stack | What it does |
| --- | --- | --- |
| [**chart-graphics**](skills/chart-graphics/)<br><a href="skills/chart-graphics/"><img src="skills/chart-graphics/examples/light.png" alt="chart-graphics preview" width="260"></a> | Chart.js 4, react-chartjs-2 5, React, TypeScript | Builds, changes and debugs charts: bar, stacked bar, bar + line, stepped or smooth line, daily series, pie, doughnut, scatter. A `light` / `dark` / `mixed` theme, three files per chart, one aggregated query per chart. |

## Install a skill

One command for every skill. It asks which skill, for which agent, and
where — then copies that skill and nothing else.

```bash
npx github:happymalyo/agent-skills
```

Or say it all at once:

```bash
npx github:happymalyo/agent-skills chart-graphics --agent claude --scope project
```

| Option | Values | Meaning |
| --- | --- | --- |
| `[skill]` | a name from the table above | The skill to install; one at a time |
| `--agent` | `claude`, `codex` | The agent to install for |
| `--scope` | `project`, `global` | The current project, or every project on this machine |
| `--force` | | Replace the skill if it is already installed |
| `--list` | | List the available skills and exit |

Where it goes:

| Agent | `project` | `global` |
| --- | --- | --- |
| Claude Code | `.claude/skills/<skill>/` | `~/.claude/skills/<skill>/` |
| Codex | `.codex/skills/<skill>/` | `~/.codex/skills/<skill>/` |

Only what the agent reads is installed — `SKILL.md` and `references/`.
The skill's `README.md` and `examples/` stay in the repository. An
installed skill is never overwritten without `--force` or your answer.

Needs Node 18 or later. To update a skill, run the command again with
`--force`.

### How it works

The installer has no list of skills. It reads the `skills/` folder: every
folder holding a `SKILL.md` is a skill, named after its folder and
described by its front matter. Adding a skill to the repository makes it
installable — there is nothing to register, and no install instructions to
write per skill.

## Principles

- **Portable.** No client name, no private code, no project-specific path.
  A skill describes a method, not a codebase.
- **The project wins.** Every skill starts by reading what the project
  already has (conventions, helpers, design tokens) and fills only what it
  leaves open.
- **One stack per skill.** A skill commits to specific tools and versions
  rather than surveying alternatives, so the same request gives the same
  result twice.
- **Cost-aware.** Where a skill touches data, it carries the rules that
  keep usage-billed platforms cheap: no N+1, explicit caching, low CPU
  time, bounded database reads.

## Repository layout

```
skills/
└── <skill-name>/
    ├── README.md       # for people: what it does, what it supports
    ├── SKILL.md        # for the agent: when to use it, the rules, the workflow
    ├── references/     # longer material the agent reads only when needed
    └── examples/       # optional: a demo and screenshots of the result
bin/install.mjs         # the installer behind the command above
lib/skills.mjs          # discovers the skills; shared by installer and check
scripts/validate.mjs    # the structure check the CI runs
```

Everything about a skill lives in its folder. Nothing about a single skill
sits at the root.

## Add your own skill

Skills from other developers are welcome. You add Markdown files, nothing
else: a folder under `skills/` with a `SKILL.md` and a `README.md`, and a
row in the table above. The installer picks it up by itself.
[CONTRIBUTING.md](CONTRIBUTING.md) has the details, and this command tells
you whether the structure is right:

```bash
node scripts/validate.mjs
```

## License

[MIT](LICENSE).

## Status

The skills are working notes, refined mission after mission. Code samples
show the intended shape; check them against your project's versions and
conventions before relying on them.
