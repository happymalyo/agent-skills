# chart-graphics

A skill that makes an AI coding agent build charts the same way every
time, with **Chart.js 4** and **react-chartjs-2 5**.

![Stacked bar with a stepped budget line, light theme](examples/light.png)

![Smooth line and doughnut, dark theme](examples/dark.png)

<sub>Invented sample data. Source: [`examples/index.html`](examples/index.html).</sub>

## What you get

- **The right chart for the need** — bar, stacked bar, bar + line, stepped
  or smooth line, daily series, pie, doughnut, scatter — picked from a
  table, with the options of each already settled.
- **A theme variable** — `light`, `dark` or `mixed`. Text and grid colours
  come from one palette read from CSS variables, never from literals in a
  chart.
- **Three files per chart** — coordinates (rows to points), display
  (datasets, stacks, axes) and actions (click, hover, legend, tooltip), so
  each kind of bug has one place to be.
- **A cheap data path** — one aggregated query per chart, no N+1, explicit
  caching, low CPU time and bounded database reads, for platforms billed
  by usage.

## Is it for your project?

| Layer | Supported |
| --- | --- |
| Language | TypeScript (strict) or JavaScript |
| UI | React 18 or 19 |
| Chart libraries | `chart.js` ^4 with `react-chartjs-2` ^5 |
| Frameworks | Next.js, Remix / React Router, Vite, any React setup |
| Styling | Any — Tailwind, CSS Modules, plain CSS |
| Data | Any backend and cache; the data rules are written for SQL |

Not for Vue, Svelte, Angular, React Native, Chart.js 2 or 3, or another
chart library.

The skill reads the project first and follows what it finds: your
palette, your helpers and your existing charts win over its defaults.

## Install

```bash
npx github:happymalyo/agent-skills chart-graphics
```

It asks for the agent and the place. Options are in the
[repository's README](../../README.md#install-a-skill).

## Use

Describe the task — "add a stacked bar of costs per month", "this chart
refetches on every hover" — and the agent picks the skill up. In Claude
Code you can force it with `/chart-graphics`.

## What is in the folder

| Path | For | Content |
| --- | --- | --- |
| [`SKILL.md`](SKILL.md) | The agent | When to use the skill, the rules, the workflow |
| [`references/setup.md`](references/setup.md) | The agent | Registration, client-only import, theme palette |
| [`references/recipes.md`](references/recipes.md) | The agent | Options per chart kind and per interaction |
| [`references/data-performance.md`](references/data-performance.md) | The agent | Queries, cache, CPU, database load |
| [`examples/`](examples/index.html) | You | The demo page behind the screenshots |
| `README.md` | You | This page |

## See the demo

Open `examples/index.html` in a browser; add `?view=revenue` or
`?theme=dark` to the address. It loads Chart.js from a CDN, so it needs a
connection.
