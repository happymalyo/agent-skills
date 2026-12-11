# Setup: registration, client-only import, theme palette

Create these once per project, only if the project has no equivalent.
Adapt paths, aliases and file naming to the project.

## Registration

```ts
// charts/chartSetup.ts
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

export { Chart };
export { Bar, Doughnut, Line, Pie, Scatter } from "react-chartjs-2";
```

`registerables` includes every controller, element, scale and built-in
plugin (legend, tooltip, filler, decimation). Registering piecemeal saves
bundle size but makes a missing piece a runtime error; do it only when the
project measures its bundle and asks for it.

Global plugins of the project are registered here too, once. A plugin
passed in a component's `plugins` prop is local to that chart.

## Client-only import

Chart.js needs a canvas. In a server-rendering framework, load the
components on the client only. With Next.js:

```tsx
// charts/DynamicCharts.tsx
"use client";

import dynamic from "next/dynamic";

export const Bar = dynamic(
  () => import("./chartSetup").then((m) => ({ default: m.Bar })),
  { ssr: false }
);
// …same for Line, Pie, Doughnut, Scatter
```

Feature code imports from this file. In a client-only app (Vite, CRA),
import from `chartSetup` directly. Either way the engine stays out of the
first bundle when charts are below the fold.

## Theme palette

```ts
// charts/chartTheme.ts
import type { ChartOptions } from "chart.js";

export type ChartTheme = "light" | "dark" | "mixed";

export interface ChartPalette {
  /** Titles and legend labels. */
  text: string;
  /** Ticks and axis titles. */
  muted: string;
  /** Grid lines and axis borders. */
  grid: string;
}

const FIXED: Record<"light" | "dark", ChartPalette> = {
  light: { text: "#1f2937", muted: "#6b7280", grid: "#e5e7eb" },
  dark: { text: "#e5e7eb", muted: "#9ca3af", grid: "rgba(255, 255, 255, 0.16)" },
};

/** Map these to the project's design tokens. */
const TOKENS = {
  text: "--chart-text",
  muted: "--chart-muted",
  grid: "--chart-grid",
} as const;

const isDarkContext = (element: Element): boolean =>
  element.closest(".dark, [data-theme='dark']") !== null ||
  (element.closest(".light, [data-theme='light']") === null &&
    window.matchMedia("(prefers-color-scheme: dark)").matches);

export const resolveChartPalette = (
  theme: ChartTheme,
  element: Element | null
): ChartPalette => {
  if (theme !== "mixed") {
    return FIXED[theme];
  }
  if (!element) {
    return FIXED.light;
  }
  const style = getComputedStyle(element);
  const read = (name: string) => style.getPropertyValue(name).trim();
  const fallback = FIXED[isDarkContext(element) ? "dark" : "light"];
  return {
    text: read(TOKENS.text) || fallback.text,
    muted: read(TOKENS.muted) || fallback.muted,
    grid: read(TOKENS.grid) || fallback.grid,
  };
};
```

Replace the `FIXED` values and `TOKENS` names with the project's design
tokens. If the project already exposes foreground / muted / border
variables, point `TOKENS` at them rather than adding `--chart-*` ones.

### Applying it

```ts
type CartesianOptions = ChartOptions<"bar" | "line" | "scatter">;

export const applyPalette = <T extends CartesianOptions>(
  options: T,
  palette: ChartPalette
): T => {
  const scales = options.scales ?? { x: {}, y: {} };
  return {
    ...options,
    color: palette.text,
    scales: Object.fromEntries(
      Object.entries(scales).map(([id, scale]) => [
        id,
        {
          ...scale,
          ticks: { ...scale?.ticks, color: scale?.ticks?.color ?? palette.muted },
          grid: { ...scale?.grid, color: palette.grid },
          border: { ...scale?.border, color: palette.grid },
          title: { ...scale?.title, color: palette.muted },
        },
      ])
    ),
    plugins: {
      ...options.plugins,
      title: { ...options.plugins?.title, color: palette.text },
      legend: {
        ...options.plugins?.legend,
        labels: { ...options.plugins?.legend?.labels, color: palette.text },
      },
    },
  } as T;
};
```

Pie and doughnut have no scales: set `color` and the legend label colour
only.

The display file calls `applyPalette` last, on the options it built, so no
chart sets these colours by hand.

### Following the app's mode (`mixed`)

```tsx
// charts/useChartPalette.ts
import { type RefObject, useLayoutEffect, useState } from "react";
import {
  type ChartPalette,
  type ChartTheme,
  resolveChartPalette,
} from "./chartTheme";

export const useChartPalette = (
  theme: ChartTheme,
  anchor: RefObject<Element | null>
): ChartPalette => {
  const [palette, setPalette] = useState(() =>
    resolveChartPalette(theme === "mixed" ? "light" : theme, null)
  );

  useLayoutEffect(() => {
    const read = () => setPalette(resolveChartPalette(theme, anchor.current));
    read();
    if (theme !== "mixed") {
      return;
    }
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class", "data-theme"],
    });
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", read);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", read);
    };
  }, [theme, anchor]);

  return palette;
};
```

- The anchor is a **hidden sibling** of the chart (`<span ref hidden />`),
  or the sized container itself — never a wrapper without a box around
  the canvas.
- `useLayoutEffect` reads the palette before the first paint, so the chart
  never flashes in the wrong colours.
- The palette object changes identity only when the mode changes; the
  memoized options then change once, which is the one legitimate redraw.

## Series colours

A project palette gives each role a solid colour and a fill:

```ts
export const SERIES_COLORS = {
  primary:   { solid: "#3b82f6", fill: "rgba(59, 130, 246, 0.7)" },
  warning:   { solid: "#f59e0b", fill: "rgba(245, 158, 11, 0.7)" },
  negative:  { solid: "#ef4444", fill: "rgba(239, 68, 68, 0.7)" },
  positive:  { solid: "#22c55e", fill: "rgba(34, 197, 94, 0.7)" },
  secondary: { solid: "#6366f1", fill: "rgba(99, 102, 241, 0.7)" },
  accent:    { solid: "#ec4899", fill: "rgba(236, 72, 153, 0.7)" },
} as const;
```

Name colours by role, not by hue, and replace these with the project's
brand values. Bars use `fill` with a 1 px `solid` border; lines use
`solid`. If the product lets users configure colours, they come from that
setting and this palette is only the default.

## The thin component

```tsx
export const CostBreakdownChart = ({ theme = "mixed" }: { theme?: ChartTheme }) => {
  const anchor = useRef<HTMLSpanElement>(null);
  const palette = useChartPalette(theme, anchor);
  const { data: rows = EMPTY_ROWS, isLoading } = useCostBreakdown();

  const coordinates = useMemo(() => toCoordinates(rows), [rows]);
  const { data, options } = useMemo(
    () => buildDisplay({ coordinates, theme, palette }),
    [coordinates, theme, palette]
  );

  if (isLoading) {
    return <ChartSkeleton />;
  }
  return (
    <div className="h-64">
      <span ref={anchor} hidden />
      <Bar data={data} options={options} />
    </div>
  );
};

const EMPTY_ROWS: CostRow[] = [];
```

Loading, empty and error states are the component's job. An empty chart
shows a sentence, not empty axes.
