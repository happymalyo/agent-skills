# agent-skills

Skills for AI coding agents that work on any codebase: a client mission,
a side project, a SaaS, a team product. Pick one, install it, get back to
work.

```bash
npx github:happymalyo/agent-skills
```

It asks which skill, which agent, and where. That's the whole setup.

## Skills

| Skill | What you get |
| --- | --- |
| [**chart-graphics**](skills/chart-graphics/) | Charts with Chart.js 4 and react-chartjs-2 5. Light, dark or both. One query per chart. |

[![chart-graphics](skills/chart-graphics/examples/light.png)](skills/chart-graphics/)

## Options

Skip the questions:

```bash
npx github:happymalyo/agent-skills chart-graphics --agent claude --scope project
```

| Flag | Values |
| --- | --- |
| `--agent` | `claude`, `codex` |
| `--scope` | `project`, `global` |
| `--force` | replace an installed skill |
| `--list` | show what's available |

## Why these skills

- **Portable.** No client code, no project paths. A method, not a codebase.
- **Your project wins.** A skill reads your conventions before applying its own.
- **One stack per skill.** Same request, same result.

## Add yours

Drop a folder in `skills/` with a `SKILL.md` and a `README.md`, and add a
row above. The installer finds it; there is nothing to register.
[CONTRIBUTING.md](CONTRIBUTING.md) has the rules.

[MIT](LICENSE)
