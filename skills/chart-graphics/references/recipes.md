# Chart recipes

Default values of this skill. Where the project already has a chart of the
same kind, its values replace these. Text and grid colours are never set
here: `applyPalette` sets them (`setup.md`).

Shared base:

```ts
import type { ChartOptions } from "chart.js";

export const CHART_BASE = {
  responsive: true,
  maintainAspectRatio: false,
} as const satisfies ChartOptions;

export const INDEX_INTERACTION = { mode: "index", intersect: false } as const;
```

Declare these once per project and import them.

Every display builder returns `seriesIds` — the ids of its datasets, in
dataset order — next to `data` and `options`.

## Bar

```ts
dataset: {
  label,
  data,
  backgroundColor: color.fill,
  borderColor: color.solid,
  borderWidth: 1,
  borderRadius: 4,
  barPercentage: 0.8,
}
options: {
  ...CHART_BASE,
  plugins: {
    legend: { display: false }, // a single series needs no legend
    tooltip: { callbacks: { label: (ctx) => format(ctx.parsed.y) } },
  },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 11 } } },
    y: { beginAtZero: true, ticks: { font: { size: 10 }, callback: (v) => format(Number(v)) } },
  },
}
```

- Emphasis per bar is an array of colours, one per bar: the current bucket
  stronger (alpha 0.9), buckets not reached yet in a neutral grey.
- Long category names: `indexAxis: "y"` (horizontal bars) rather than
  rotated labels.
- More than about 20 bars: consider a line.

## Stacked bar

```ts
datasets: parts.map((part) => ({
  type: "bar" as const,
  label: part.label,
  data: part.values,
  backgroundColor: part.color.fill,
  stack: "total", // same string = same pile
}))
options: {
  ...CHART_BASE,
  interaction: INDEX_INTERACTION,
  scales: {
    x: { stacked: true, ticks: { font: { size: 10 }, autoSkip: true, maxTicksLimit: 15 } },
    y: { stacked: true, beginAtZero: true },
  },
}
```

- `stacked: true` goes on **both** axes. A series meant to stand beside
  the pile takes a different `stack` string.
- A total in the tooltip (`footer` callback) sums the points whose
  `dataset.stack` is the pile's — not every point, lines included.
- Six parts at most; group the tail into "Other" in the coordinates file.
- Order the parts the same way in every chart of the product.

## Combo (bar + line)

The chart `type` is `"bar"`; each dataset sets its own `type`.

```ts
{
  type: "line" as const,
  label: "Target",
  data: extendForStepped(values),
  borderColor: color.solid,
  borderWidth: 2,
  borderDash: [5, 5],
  fill: false,
  stepped: "before" as const,
  pointRadius: 0,
  pointHoverRadius: 0,
  pointHitRadius: 10,
  stack: "targetLine", // its own stack, or it is piled on the bars
  order: 0,            // drawn above the bars
}
```

```ts
/** Repeat the last value so the last step has a width. */
export const extendForStepped = (values: readonly number[]): number[] =>
  values.length === 0 ? [] : [...values, values[values.length - 1]];
```

- Labels get one trailing `""` to match the extended series.
- A running total over per-period bars squashes the scale. Either show
  both as running totals, or put the total on a second axis — and then
  label both axes, or keep it in the tooltip only on a hidden axis
  (`{ type: "linear", axis: "y", display: false }`).

## Stepped line

For a total that changes at events. Same line preset as the combo;
`borderWidth: 3` for the main series, 2 for the others.

Area between two series: `fill: "origin"` on the lower one, `fill: "-1"`
on the one above, same `stack`, fill at alpha 0.25.

## Smooth line

```ts
export const LINE_SMOOTH = {
  borderWidth: 3,
  fill: false,
  tension: 0.3,
  pointRadius: 4,
  pointHoverRadius: 6,
  pointHitRadius: 10,
  pointBorderColor: "#ffffff",
  pointBorderWidth: 2,
} as const;

dataset: { label, data, borderColor: color.solid, pointBackgroundColor: color.solid, ...LINE_SMOOTH }
options: {
  ...CHART_BASE,
  interaction: INDEX_INTERACTION,
  plugins: { legend: { position: "top", labels: { boxWidth: 12, usePointStyle: true, font: { size: 10 } } } },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 10 } } },
    y: { beginAtZero: true, ticks: { font: { size: 10 } } },
  },
}
```

- On a dark theme the white point border becomes the palette's background
  colour, or is dropped.
- A secondary or optional series is dashed (`borderDash: [5, 3]`) and
  added only when it has a non-zero value.
- `tension` above 0.4 draws values that do not exist between points.

## Daily series

A year is 365 points; labelling each gives a wall of rotated dates.

```ts
dataset: { ...line, pointRadius: 0, pointHitRadius: 10, tension: 0.2, borderWidth: 2 }
options: {
  ...CHART_BASE,
  animation: false,
  interaction: INDEX_INTERACTION,
  scales: { x: { ticks: { autoSkip: false, maxRotation: 0 } } },
  plugins: { tooltip: { callbacks: { title: (items) => fullDate(items[0].dataIndex) } } },
}
```

The coordinates file builds the labels: a label only on the days a reader
counts in, `""` elsewhere.

| Span | Label on |
| --- | --- |
| Up to a month | Each week start |
| Up to a quarter | The 1st and the 15th |
| Up to two years | Month starts |
| Longer | Years |

The tooltip title gives the full date from the point. Gap-fill missing
days in the coordinates (carry the last value for a stock, zero for a
flow) — say which in a comment, the two are different claims.

For thousands of points see the decimation note in
`data-performance.md`.

## Pie and doughnut

```ts
dataset: { data, backgroundColor: parts.map((p) => p.color.fill), borderColor: surfaceColor, borderWidth: 2 }
options: {
  ...CHART_BASE,
  cutout: "60%", // doughnut only
  plugins: {
    legend: { position: "right", labels: { boxWidth: 12, font: { size: 10 } } },
    tooltip: { callbacks: { label: (ctx) => `${ctx.label}: ${format(ctx.parsed)} (${share(ctx.dataIndex)})` } },
  },
}
```

- Six parts at most, largest first, the tail grouped.
- The share is computed in the coordinates file, from the same total the
  chart shows.
- `borderColor` is the background the chart sits on, so slices are
  separated on both tones.
- Negative values cannot be drawn: use a bar.

## Scatter

```ts
dataset: { label, data: points, backgroundColor: color.fill, borderColor: color.solid, pointRadius: 4, pointHoverRadius: 6 }
options: {
  ...CHART_BASE,
  parsing: false, // points are already { x, y }
  scales: {
    x: { type: "linear", title: { display: true, text: xTitle } },
    y: { title: { display: true, text: yTitle } },
  },
}
```

Both axes take a title: a scatter without them cannot be read. The
tooltip names the item, not only its coordinates.

## Actions

### Click-through on a bucket

```ts
export const bucketClick =
  <T,>(buckets: readonly T[], onBucket: (bucket: T) => void): ChartOptions["onClick"] =>
  (_event, elements) => {
    const bucket = elements.length > 0 ? buckets[elements[0].index] : undefined;
    if (bucket !== undefined) {
      onBucket(bucket);
    }
  };
```

`buckets` is the array the labels were built from — the same length and
order, with no total row left in it.

### Legend outside the canvas

Set `plugins.legend.display: false` and render the legend from the same
series list the display used.

```ts
export const toggleSeries = (
  chart: Chart,
  seriesIds: readonly string[],
  id: string
): boolean => {
  const index = seriesIds.indexOf(id);
  if (index === -1) {
    return true;
  }
  const visible = !chart.isDatasetVisible(index);
  chart.setDatasetVisibility(index, visible);
  chart.update();
  return visible;
};
```

Hidden state lives in the chart instance: if the instance is recreated,
reset the legend's state with it. Better, do not recreate it.

### Hover that dims the other columns

A plugin that redraws on `mousemove` with the hovered index, scales the
alpha of the other bars in `beforeDatasetDraw`, and restores the original
colour in `afterDatasetDraw`. Store the hovered index per chart in a
`WeakMap<Chart, number | null>`; call `chart.draw()`, not
`chart.update()`. Multiply the existing alpha (× 0.6), do not replace it.

### Guide line on the hovered column

An `afterDraw` plugin reading `chart.getActiveElements()[0]?.element.x`
and stroking a 1–1.5 px line across `chart.chartArea`. No state needed.

### External HTML tooltip

Only when the native tooltip cannot carry the content. Use
`tooltip: { enabled: false, mode: "index", intersect: false, external }`.

- One element per chart, created once in the canvas's parent (which gets
  `position: relative`), reused on every call.
- Build its content with DOM nodes and `textContent`, not an HTML string
  of labels: a series label can come from user data.
- Place it on the side opposite the cursor, and clamp it to the chart
  area. Check its width against the narrowest container the chart mounts
  in.
- Swatches use the solid colour.
- One implementation per project, parameterised (font size, max width) —
  not a copy per chart.
