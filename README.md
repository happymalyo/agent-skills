# agent-skills

Skills for AI coding agents, written for freelance work: each one is meant
to be dropped into a client project of any kind and be useful from the
first task.

![Stacked bar with a stepped budget line, light theme](docs/chart-graphics-light.png)

![Smooth line and doughnut, dark theme](docs/chart-graphics-dark.png)

<sub>Output of the [`chart-graphics`](skills/chart-graphics/SKILL.md) skill on
invented sample data — source in
[`examples/chart-graphics`](examples/chart-graphics/index.html).</sub>

A skill is a folder with a `SKILL.md` that tells the agent how to approach
one kind of work — which tools to use, how to structure the code, what to
check before calling it done. The agent loads it only when the task calls
for it.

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

## Skills

| Skill | Stack | What it does |
| --- | --- | --- |
| [`chart-graphics`](skills/chart-graphics/SKILL.md) | Chart.js 4, react-chartjs-2 5, React, TypeScript | Builds, changes and debugs charts: bar, stacked bar, bar + line, stepped or smooth line, daily series, pie, doughnut, scatter. A `light` / `dark` / `mixed` theme variable, a three-file split per chart (coordinates, display, actions), and one aggregated query per chart. |

## Install

Skills are plain folders: installing one is copying it where the agent
looks for skills.

Get the repository:

```bash
git clone https://github.com/happymalyo/agent-skills.git
```

**Claude Code — for every project on this machine**

```bash
mkdir -p ~/.claude/skills && cp -R agent-skills/skills/chart-graphics ~/.claude/skills/
```

**Claude Code — for one project only** (run from the project's root)

```bash
mkdir -p .claude/skills && cp -R /path/to/agent-skills/skills/chart-graphics .claude/skills/
```

**Other agents**

Copy the skill's folder into that agent's skills directory; see its
documentation for the path. The `SKILL.md` format (YAML front matter with
`name` and `description`, then Markdown) is the common one.

To update, pull this repository and copy the folder again.

## Use

Nothing to call. Describe the task; the agent picks the skill up from its
description. To force it in Claude Code, type `/chart-graphics`.

## Repository layout

```
skills/
└── <skill-name>/
    ├── SKILL.md        # entry point: when to use it, the rules, the workflow
    └── references/     # longer material the skill reads only when needed
```

`docs/` holds the README's images and `examples/<skill-name>/` a runnable
demo of what the skill produces; neither is installed with the skill.

Adding a skill is adding a folder under `skills/` and a row to the table
above.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for what a skill must look like and
how to propose a change.

## License

[MIT](LICENSE).

## Status

The skills are working notes, refined mission after mission. Code samples
show the intended shape; check them against your project's versions and
conventions before relying on them.
