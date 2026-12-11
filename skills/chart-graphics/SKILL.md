---
name: chart-graphics
description: Build, change or debug charts with Chart.js 4 and react-chartjs-2 5 in a React / TypeScript app — bar, stacked bar, bar + line combo, stepped or smooth line, daily time series, pie, doughnut, scatter. Use whenever the task mentions a chart, graph, plot, histogram, dashboard figure, tooltip, legend, axis, stack, chart colours, a light / dark chart theme, or a chart that is slow or fetches too much. Covers a theme variable (light, dark, mixed), a three-file split per chart (coordinates, display, actions), and data rules that keep a chart to one aggregated query (no N+1, cached, low CPU time, low database load). Only this stack — not Recharts, D3, ECharts or others.
---

# Chart graphics (Chart.js 4 + react-chartjs-2 5)

One stack, one way to split a chart, one way to feed it. The goal is
repeatability: asked twice for "a stacked bar of costs per month", you
produce the same chart twice.

The project's own conventions always win over this file. This skill fills
what the project leaves open.

## Compatibility

| Layer | Supported |
| --- | --- |
| Language | TypeScript (strict). Plain JavaScript works: drop the types. |
| UI | React 18 or 19 |
| Chart libraries | `chart.js` ^4 with `react-chartjs-2` ^5 |
| Frameworks | Next.js (App or Pages Router), Remix / React Router, Vite, any React setup. Under server rendering the chart is client-only. |
| Styling | Any. Theme colours are read from CSS variables, so Tailwind, CSS Modules or plain CSS all work. |
| Data | Any backend and cache. §6 is written for SQL databases and a client cache such as React Query or SWR; the rules carry over to other stores. |

Not covered: Vue, Svelte or Angular (their Chart.js bindings differ),
React Native, Chart.js 2 or 3 (the options changed), and other chart
libraries. If the project is on one of these, say so rather than applying
this skill by approximation.

## 0. Read the project first

Before writing anything, find out — by searching, not by asking — what
already exists:

| Look for | Why |
| --- | --- |
| A file calling `Chart.register` | There must be exactly one. Reuse it. |
| A wrapper that exports `Bar`, `Line`… | Import from it, never from the library directly. |
| A colour palette or design tokens (CSS variables) | Series and text colours come from there. |
| Existing charts of the same kind | Match their sizes, radii and tick fonts. |
| The data layer (REST, tRPC, GraphQL, ORM, raw SQL) and its cache (React Query, SWR…) | §6 is applied through it, not around it. |
| Money / number / date formatters | Never write a local variant. |

If none of the first two exist, create them once from
`references/setup.md`.

## 1. The stack is fixed

| Piece | Value |
| --- | --- |
| Engine | `chart.js` ^4 |
| React binding | `react-chartjs-2` ^5 |
| Registration | One module registers `...registerables` plus the project's global plugins |
| Components | `Bar`, `Line`, `Pie`, `Doughnut`, `Scatter`, re-exported by that module |
| Types | `import type { ChartData, ChartOptions } from "chart.js"` |

Do not add a second chart library. Do not import the runtime of `chart.js`
or `react-chartjs-2` in a feature component: an unregistered controller
throws at draw time, and under server rendering a canvas import must be
client-only (`references/setup.md`).

Imperative `new Chart(ctx, config)` is for a chart that must exist outside
React's render (print, export to image). Everything else uses the
components.

## 2. Settle four things before writing code

Ask only for what the request and the code do not already answer.

1. **What is measured** — which entity of the product, which amount, which
   unit in storage and on screen, which period and bucket (calendar month,
   rolling 12 months, day).
2. **Chart kind** — from the table in §5, not from taste.
3. **Theme** — `light`, `dark` or `mixed` (§3).
4. **Where it mounts** — dashboard tile, page section, side panel, printed
   page. This decides height, legend placement and animation.

## 3. The theme variable

```ts
export type ChartTheme = "light" | "dark" | "mixed";
```

| Value | Meaning |
| --- | --- |
| `light` | Only ever drawn on a light background |
| `dark` | Only ever drawn on a dark background |
| `mixed` | The same component lands on both: it follows the app's mode, or sits on containers of either tone |

A canvas reads no CSS. The theme reaches the chart through a **palette**
of three colours — `text`, `muted`, `grid` — resolved in one place and
applied to every chart (`references/setup.md` has the resolver and the
`applyPalette` function).

- `light` / `dark`: the fixed palette for that tone.
- `mixed`: the palette is read from the CSS variables of the element the
  chart sits in, and read again when the app's mode changes.

Rules, whatever the theme:

- **Never write a text, tick or grid colour in a chart's options.** They
  come from the palette. A literal is right on one background only.
- **Series colours are data, not theme.** They come from the project's
  palette, as a solid colour (strokes, swatches) and a translucent fill.
  Pick hues that hold on both tones; check them on both for `mixed`.
- **A swatch uses the solid colour** — `borderColor` first, then
  `backgroundColor`. A 10–20 % fill used as a swatch disappears on a dark
  tooltip.
- **The tooltip keeps Chart.js's dark box in every theme**; it reads on
  both tones. Change it only if the design system says so.
- `theme` is an argument of the display file (§4). It never reaches the
  coordinates.

## 4. Three files and a thin component

For a chart named `costBreakdown`, next to the component that mounts it
(adapt the casing to the project's file naming):

| File | Holds | Must not hold |
| --- | --- | --- |
| `costBreakdownCoordinates.ts` | **Coordinates.** Rows in, `{ labels, series }` out: bucketing, zero-filling, running totals, unit conversion, sorting, grouping the tail into "Other". Pure functions. | React, Chart.js, colours, display strings |
| `costBreakdownDisplay.ts` | **Display.** `{ series, theme, palette, format }` in, `{ data, options, seriesIds }` out: dataset type, `stack`, axes, legend, tooltip text, radius, tension. Pure. | Fetching, event handlers, DOM access |
| `costBreakdownActions.ts` | **Actions.** Click-through, hover plugins, legend toggle, external tooltip — anything touching the chart instance or the DOM. | Aggregation, colours |
| `CostBreakdownChart.tsx` | Calls the data hook, memoizes the three, mounts the component in a sized container. | Everything above |

Why this split: coordinates are where numbers go wrong, and they are
testable without a canvas; display is where the look drifts, and it diffs
as plain objects; actions are where stale closures and index mix-ups live.
Each kind of bug has one file to be in.

Contracts between the files:

- **Series have a stable `id`.** Display returns `seriesIds` in dataset
  order; actions resolve a dataset by id through it, never by a hardcoded
  position. An optional series shifts every index after it.
- **Display wires, actions implement.** Display receives callbacks
  (`onBucketClick`) as arguments; it never closes over component state.
- **One unit conversion**, in coordinates. Display and tooltip format what
  they are given.

Apply this to new charts and to a chart you are asked to restructure. Do
not re-split an existing chart while fixing something else in it.

## 5. Which chart

| Need | Kind | Recipe in `references/recipes.md` |
| --- | --- | --- |
| One measure per category or period | Bar | Bar |
| Parts of a whole over time | Stacked bar | Stacked bar |
| Amounts per period against a running total or target | Bar + stepped line | Combo |
| A running total that jumps at events | Stepped line | Stepped line |
| A trend over a few dozen points | Smooth line with points | Smooth line |
| A daily series over weeks to years | Line, no points, sparse labels | Daily series |
| Share of a total, six parts or fewer | Doughnut (pie if no centre is needed) | Pie and doughnut |
| Two measures per item | Scatter | Scatter |

Read the recipe before writing options. Its values are the defaults of
this skill; where the project already has a chart of that kind, the
project's values replace them.

## 6. Feeding the chart

Read `references/data-performance.md` before writing or changing the query
behind a chart. The four rules it expands:

1. **One aggregated query per chart.** Group by the bucket in the
   database, zero-fill on the server. Never fetch rows to sum them in the
   browser; never a query per bar, per period or per series.
2. **Cache on purpose.** An explicit freshness window, one shared query
   for charts reading the same measure, no fetch while the chart is
   hidden.
3. **Spend no CPU twice.** The database aggregates, the server returns a
   handful of numbers, the browser memoizes data and options and never
   rebuilds a chart for a hover.
4. **Bound every read.** A range on an indexed column, only the columns
   summed, nothing on a timer.

## 7. Rules every chart follows

- `responsive: true, maintainAspectRatio: false`. The size comes from the
  **direct parent** of the canvas, which needs an explicit height. A
  parent with no box (`display: contents`) gives a 0 × 0 chart.
- `data` and `options` are memoized; empty arrays are module-level
  constants. `react-chartjs-2` updates on identity change, so a fresh
  object per render replays the animation.
- `interaction: { mode: "index", intersect: false }` on any chart with
  more than one series: the tooltip lists the whole column.
- Animation stays at the library defaults. Turn it off for a printed
  chart and for a line past a few hundred points.
- Stepped lines need one extra empty label and their last value repeated,
  or the last step has no width.
- A scale no dataset uses must declare `axis: "y"` (or `"x"`), or the
  chart throws when it is created.
- A scriptable option (`ticks.color: (ctx) => …`) that reads component
  state reads it through a ref: the config keeps the closure it was built
  with, and `chart.update()` does not refresh it.
- A plugin that changes an element's colour for one draw restores it
  after the draw, and scales an alpha rather than replacing it — replacing
  0.3 by 0.55 makes a faint bar *stronger* when "dimmed".

## 8. Before calling it done

- Looked at, on every background the theme names — not inferred.
- Network tab: one request per measure, none repeated on hover or
  re-render.
- Hovering does not replay the entry animation.
- Tooltip swatches match the series colours.
- Each legend entry toggles the series it names, also when an optional
  series is absent.
- Coordinates have a unit test for an empty period, a single bucket, and
  a value on the period's boundary.
