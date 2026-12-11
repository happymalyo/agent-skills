# Feeding a chart: queries, cache, CPU, database load

A chart shows a dozen to a few hundred numbers. Everything here follows
from making the database produce exactly those numbers, once, and keeping
them until they change.

This matters most on usage-billed platforms — serverless functions billed
by active CPU time, databases billed by compute time, rows read or
connection count — where a chatty chart costs money and hits quotas long
before it feels slow.

## 1. One aggregated query per chart — no N+1

```sql
SELECT date_trunc('month', ordered_at AT TIME ZONE $tz) AS bucket,
       SUM(amount)                                        AS total,
       SUM(amount) FILTER (WHERE status = 'paid')         AS paid
FROM orders
WHERE tenant_id = $1
  AND deleted_at IS NULL
  AND ordered_at >= $from AND ordered_at < $to
GROUP BY 1
```

| Do | Not |
| --- | --- |
| Group and sum in the database | Fetch rows and `reduce` them in the browser — a page is capped, so a busy period shows a truncated total with nothing to signal it |
| Every series as a column of one query (`SUM(…) FILTER (WHERE …)`) | One query per series |
| One query for the whole period | One query per month, per bar, or per row of a list |
| `JOIN` the relation the sum needs | Load rows, then a query per row for its relation |
| Zero-fill missing buckets on the server | Let the client guess which buckets exist |

Signs of N+1:

- a data hook called inside `.map`;
- `Promise.all(ids.map(fetchOne))` or an `await` inside a loop on the
  server;
- an ORM `include` / lazy relation walked row by row;
- a request count in the network tab, or a statement count in the query
  log, that grows with the number of bars.

Correctness that rides with the aggregate:

- **Bucket in the user's time zone**, not UTC: a sale at 00:30 local on the
  1st belongs to the new month. Bounds are half-open: `>= from AND < to`.
- **Apply the same filters as the screen the chart sits on**: tenant,
  soft deletes, draft or cancelled states, and — if records are versioned
  — the current version only. A join to a versions table without that
  filter double-counts silently.
- **Two charts showing the same measure call the same function** and share
  one response shape, so they cannot drift apart.
- **Sum integers.** Money travels in minor units (cents); convert once for
  display.

Comparing two periods: one query over both, grouped by `(year, bucket)`.
Two bounded queries are acceptable; a query per period is not.

## 2. Shape of the answer

```ts
interface SeriesResult {
  /** Every bucket present, silent ones at zero. */
  buckets: { bucket: string; total: number; paid: number }[];
  /** False when every bucket is zero: the chart shows its empty state. */
  hasAny: boolean;
}
```

A missing bucket and a zero bucket are different claims ("not measured"
against "nothing happened"); the server fills them so the client never has
to decide. Detail rows behind a bucket are a separate, paginated endpoint,
fetched when the bucket is opened.

## 3. Caching

Client (React Query, SWR or the project's equivalent):

- **Freshness is a decision.** Give every chart query an explicit
  freshness window: seconds for figures that follow the user's own edits,
  minutes for slow-moving ones. A zero window refetches on every mount and
  window focus.
- **Share the query.** Charts reading the same measure with the same input
  use the same hook and the same key, so one request serves all of them.
  Normalise the input (sorted, no `undefined` against missing key) or two
  equal inputs become two requests.
- **Gate it.** No fetch while the panel is collapsed, the tab hidden, the
  chart off-screen or the input incomplete.
- **Invalidate, do not poll.** Freshness comes from invalidating after a
  mutation (or a push event), never from a refetch interval.
- **A new period is a new loading state.** Keeping the previous period's
  bars under the new label reads as real figures.

Server:

- Cache an aggregate only when it is expensive *and* shared between users
  of the same tenant; key it by tenant and input, and invalidate it on
  write. An aggregate that is cheap with the right index needs no cache.
- Closed periods (last year, last month once closed) do not change: they
  can be cached long, or precomputed into a summary table refreshed on
  write.
- HTTP caching (`Cache-Control`, a CDN) only for data that is not
  per-user, or with a key that carries the tenant.

## 4. CPU

Server — what active-CPU billing counts:

- Aggregation happens in the database. Loading rows to loop over them in
  the function pays CPU, memory and transfer for work the database does
  better.
- The payload is the chart's numbers, not the rows behind them.
- Independent queries run concurrently (`Promise.all`), not in sequence —
  wall time is not CPU time, but it holds the connection and the instance.
- Nothing is recomputed per request that does not depend on the request.
- No server rendering of the canvas: charts are client-only.

Browser:

- Memoize coordinates, data and options; keep empty arrays as module-level
  constants. An unstable identity makes the chart update and animate
  again.
- Hover state must not rebuild the chart. Keep it in a ref or inside the
  plugin and repaint with `chart.draw()` or `chart.update("none")`.
- Never destroy and recreate a chart for a change `update()` can carry.
- Large lines: `parsing: false` with pre-shaped `{ x, y }` points,
  `normalized: true` when sorted, `pointRadius: 0`, `animation: false`.
- Thousands of points: the built-in `decimation` plugin
  (`algorithm: "lttb"` or `"min-max"`). It only applies to line datasets
  on a linear or time x axis with `parsing: false`. Better still,
  downsample in the query — the points never leave the database.
- Load the chart code lazily so it stays out of the first bundle.

## 5. Database load and quotas

- **Bound the read**: a range on an indexed column, always. No aggregate
  over all time behind a chart that shows a year.
- **Index what the query filters and groups on** — typically
  `(tenant_id, date)`. Check the plan (`EXPLAIN`) for any new aggregate on
  a large table; a sequential scan per chart refresh is the usual cause of
  a burnt compute quota. Propose a new index explicitly, as a migration;
  do not add one silently.
- **Read only what is summed**: no `SELECT *`, no relations loaded to
  read one column.
- **One statement per measure per refresh.** Count them in the query log.
- **No fan-out on mount**: a dashboard of eight tiles must not issue eight
  variations of the same aggregate. Share the query (§3), or serve the
  dashboard from one endpoint that runs the aggregates concurrently.
- **Connections are a quota too**: use the pooled connection, release it
  promptly, and never hold one across an unrelated `await`.
- **Nothing on a timer.** No polling, no background refresh of a chart
  nobody is looking at; on a serverless database this is what keeps
  compute from ever scaling to zero.

## 6. Checking it

1. Open the page with the network tab: one request per measure.
2. Hover, resize, toggle the legend: no new request.
3. Leave and return within the freshness window: no new request.
4. Change the period: one request, a loading state, then new bars.
5. Read the server's query log for one refresh: one statement per
   measure, each with a bounded range.
