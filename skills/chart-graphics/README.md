# chart-graphics

Charts with Chart.js 4 and react-chartjs-2 5, built the same way every time.

```bash
npx github:happymalyo/agent-skills chart-graphics
```

![Stacked bar with a stepped budget line, light theme](examples/light.png)

![Smooth line and doughnut, dark theme](examples/dark.png)

<sub>Sample data. Source: [`examples/index.html`](examples/index.html).</sub>

## What you get

- **The right chart.** Bar, stacked bar, bar + line, stepped or smooth line, daily series, pie, doughnut, scatter — each with its options settled.
- **One theme variable.** `light`, `dark` or `mixed`. Colours come from CSS variables, never from literals in a chart.
- **Three files per chart.** Coordinates, display, actions. Each kind of bug has one place to be.
- **A cheap data path.** One aggregated query per chart. No N+1, explicit caching, bounded reads.

## Works with

React 18 or 19, TypeScript or JavaScript, any framework (Next.js, Remix, Vite), any styling, any backend.

Not for Vue, Svelte, Angular, React Native, Chart.js 2 or 3, or another chart library.

## Use

Ask for a chart. The agent picks the skill up. In Claude Code, `/chart-graphics` forces it.
