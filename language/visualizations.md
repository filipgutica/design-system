# Data visualizations

Turn retrieved data into an inspectable snapshot and a readable visualization. Keep source queries, measurement semantics, and presentation separate.

## Establish the measurement

1. Read any supplied dashboard's live query definition and freeze its exact time bounds. State the population, grouping, unit, aggregation, sampling, and denominator before collecting a large dataset. Honor the team's chosen source: raw events, distinct entities, and aggregate counters answer different questions.
2. Discover the available source and its schema. Keep source-specific retrieval rules in the owning project. Use aggregate queries for counts and rankings; raw samples support inspection, not totals.
3. Retrieve every requested filter combination. Use one measurement contract throughout each view, including Total, every category, and Other. Reconcile grouped counts against an independent aggregate when available. Record unavailable checks rather than inferring zero or silently changing the source.

Proceed when the source and scope are explicit and the retrieved coverage supports the requested view. A discrepancy is a measurement investigation before it is a visual-design problem. Never fix a discrepancy with an unexplained multiplier.

## Build the view

Follow the repository's design system, or this design system's `DESIGN.md`. Inline views inherit host fonts and theme; standalone exports use the same design system's tokens. Use semantic success/warning/error colors with text labels. Preserve readability when fitting overview and detail together; relax height before shrinking table text below 12px or hiding requested rows.

- For additive count breakdowns with a group filter and a time picker, use the bundled renderer and [snapshot contract](visualizations/count-snapshots.md). It derives totals and percentages from the same cells, rejects incomplete or inconsistent input, and uses one render function for initial and interactive states.
- For latency, distributions, time series, or non-additive estimates, choose the appropriate chart and retain the same measurement and delivery checks. Do not force these into the count renderer or add percentile values together.
- For activity over days, follow [Dashboards and trends](#dashboards-and-trends).

The count renderer accepts a normalized JSON snapshot; it does not query a provider. `<language>` is the folder that holds this file:

```sh
node <language>/visualizations/build-count-report.mjs snapshot.json report-inline.html --mode inline
node <language>/visualizations/build-count-report.mjs snapshot.json report.html --mode standalone --tokens <language>/tokens.css
```

Choose readable density for the actual number of items. Keep the overview and requested detail together without hiding important categories on narrow screens. The count-table layout and responsive behavior are described in the snapshot contract. Exact codes and category classes must have different labels.

## Dashboards and trends

Open the [dashboard example](visualizations/dashboard.html) and switch periods. To reuse it, replace the synthetic counts and start date in the script. Generate the initial seven days of markup from the same data for readers without JavaScript.

| Part | Use it for | Recipe |
| --- | --- | --- |
| Stat tile | One total for the period | [Trend tile](components.md#trend-tiles): value, then the signed change or the coverage |
| Sparkline | The shape of that total, with no values to read off | `.stat-trend` in the tile: one muted line from zero |
| Trend chart | One or two series on one scale, by day | `.dashboard-plot`: hairline grid from zero, a mark on each recorded day, and each name at the end of its line |
| Exceptions | The days that need a look | A short list by reason, each date a link to its row |
| Daily evidence | Every value behind the view | A table in a closed disclosure |

Lay them out in that order: one period control beside the title, the tiles, the chart with the exceptions beside it, then the evidence. At tablet width and below the exceptions go under the chart. The period control changes every part at once. Use a [segmented control](components.md#segmented-control) for two to five periods.

**Count what was recorded**

- Keep a missing day as `null`, never `0`. A measured zero is `0`. Every part shows the two differently: no mark against a mark on the baseline, and "No data" against "0" in the table.
- Check each source’s measured dates. A fresh upload can carry old counts. When only some sources report, label the total partial, leave a gap in the trend, and name the missing sources beside the daily counts.
- Total only the recorded days, and give the coverage beside a total that is not complete, such as "3 of 7 days recorded".
- Compare a period with the one just before it, of the same length, and only when every day in both is recorded. Leave today out until it ends.
- Name the time zone that sets the day.

**Draw it**

- Tell series apart by mark and name as well as colour: a square in `--color-muted` for the first and a dot in `--color-accent` for the second. For more than two, draw one small chart for each on the same scale. When a chart library uses dashed lines, keep gaps wider than the dashes and mark each measured value.
- Keep axis and series labels in HTML, so they stay readable when the plot narrows.
- Give the plot `role="img"` and a name with the period, and each series' range and coverage. The table holds the values.
- Send the first period's view in the HTML, so the page reads the same before its script runs. Show the period control only once the script can answer it.

## Keep the view minimal

Charts follow [Minimal by default](DESIGN.md#minimal-by-default): the data carries the view, and every mark, label, and line of text earns its place.

- **Emphasise the selection.** Every point, line, and label stays at full strength. Only the intervals of the points that are not selected fade, to about 20% opacity; the selected point keeps strong intervals and an accent ring, so colour is not its only cue. Never remove an interval, a provisional mark, or a sample size to quiet the view.
- **Cells carry a value and an icon.** In a matrix or heatmap, each cell shows its value and a direction or status icon, on a fill or nothing, not a border of its own. The verdict word, such as Better or Worse, shows only on cells with a clear result, the ones that take a status fill; an unclear cell shows the icon alone. Every cell's accessible name holds the full words: the row, the column, the value, and the verdict.
- **One key line.** Name the icons, line styles, and states on one line under the chart, not in a legend box, as [Mark the exceptions](DESIGN.md#minimal-by-default) asks.
- **Short captions.** Start with how to read the chart, such as "Up and left is better", in one or two sentences. Method notes and multiple-comparison caveats go in a closed disclosure beside the chart.
- **Direct labels.** Label points and series beside their marks, and move a label that would overlap another.
- **Bigger, not busier.** Give the space these cuts free to the chart and its key values.

## Verify and deliver

Read [delivery guidance](visualizations/delivery.md) for inline rendering, portable export, and the Claude UX brief.

Check the actual generated file in light and dark at desktop and mobile widths. Exercise every group/time combination present in the snapshot: summary totals, row coverage, percentage denominators, zero/empty states, and status colors must remain correct. Check initial DOM and accessibility text before scripts run as well as after changing filters.

Use a Claude UX subagent when requested, or when the host's design delegation rules require one. Give it the exact artifact and a way to render the full file; a reconstructed subset is not a review of the artifact. Report whether controls were exercised or only inferred. Apply concrete findings and recheck affected behavior; use another judging round only when requested or unresolved findings justify it.

Return the requested inline view and, when requested, a clickable standalone HTML file ready to attach elsewhere. Show the captured UTC window and snapshot behavior. Use synthetic data in reusable templates and public examples. Keep credentials out of exports and store live snapshots only in authorized destinations outside public repositories. Do not upload or publish an artifact merely because an export was requested.
