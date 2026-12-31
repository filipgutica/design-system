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
| Stat card | One total for the period | [Stat card](components.md#stat-card): value, then the percentage change or the coverage, in one short line, then the sparkline. `StatCard` in a `StatCards` group in `@filipgutica/react-ui` |
| Sparkline | The shape of that total. A pointer reads one day, on every stat card at once | [Sparkline](components.md#sparkline) in the stat card: one accent line with a fading fill, or bars for a count. The card's [readout](components.md#stat-card) is for a pointer only, so the chart or the table carries every value too. In `@filipgutica/react-ui`, give `StatCard` the values in its `sparkline` prop. It draws them with `Sparkline` |
| Trend chart | One to three series on one scale, by day | `.dashboard-plot` in a card: 2px lines on three hairlines from zero. One line has a fading fill, and two or three have a mark and a name at the end of each. `LineChart` in `@filipgutica/react-ui` |
| Exceptions | The days that need a look | One [row](components.md#list-row) for each day, newest first: the date, its reason in `--color-muted`, and a chevron. The whole row opens that day in the table, with no underline |
| Breakdown list | One figure by source, such as jobs by site | Named rows with a thin bar each, on one scale from zero. A row can filter the chart. `BarList` in `@filipgutica/react-ui` |
| Coverage strip | Which days each source reported | One bar for each day: full came, short is missing, blank was not due. `CoverageStrip` in `@filipgutica/react-ui` |
| Daily evidence | Every value behind the view | A table in the chart's card. An icon-only toggle in the card's head swaps it with the plot at the same height, so the page does not move |

Lay them out in that order: one period control beside the title, the stat cards, then the chart, which holds the evidence, with the exceptions beside it. At tablet width and below the exceptions go under the chart. The period control changes every part at once. Use a [segmented control](components.md#segmented-control) for two to five periods.

**Let the reader explore it**

With more than three metrics, or a figure with sources to compare, show one metric at a time in place of a chart for each:

- Make each stat card a button. The selected card's trend, breakdown, and evidence fill one panel under the stat cards, so the page stays about one screen tall.
- Put the breakdown list beside the trend. Selecting a source narrows the trend and the evidence. A first row for all of them clears it.
- Keep the period, metric, and source in the address, so Back undoes a choice and a link opens the same view.
- On a phone the panel is below the stat cards. Move focus to it on a press, and give it a link back.
- Name each exception in one line at the top, as a control that opens its days. State only facts about the evidence there, never a score.
- Give the method and the long tables a place from [Detail has a place](DESIGN.md#minimal-by-default), not a stack of disclosures. Nothing the page used to show may become unreachable.

**Count what was recorded**

- Keep a missing day as `null`, never `0`. A measured zero is `0`. Every part shows the two differently: a break in the line against a line that reaches the baseline, and "No data" against "0" in the table.
- Check each source’s measured dates. A fresh upload can carry old counts. When only some sources report, label the total partial, leave a gap in the trend, and name the missing sources beside the daily counts.
- Total only the recorded days, and give the coverage beside a total that is not complete, such as "3 of 7d recorded".
- Compare a period with the one just before it, of the same length, and only when every day in both is recorded. Leave today out until it ends. Give the change as a percentage of the prior period, as the plain difference when the prior period is zero, or in points when the figure is itself a percentage.
- Name the time zone that sets the day.

**Draw it**

In an app that already uses `@filipgutica/react-ui`, use its charts. When you build a new chart component, draw its SVG with `d3-scale` and `d3-shape`, and keep both out of its props. [Chart drawing](decisions.md) has the reason.

- **Line.** 2px, solid, with round joins, straight between days, and from edge to edge of the plot. No dot on each day: the line is the shape, and the exact values are in the table, and in a tooltip when the chart has one. Mark the latest value only when there are two or more coloured lines, and always a recorded day between two missing ones, which a line cannot draw.
- **Fill.** A line on its own, or with only an earlier period beside it, has a fill down to zero in its own colour: 24% at the top, fading to nothing. It stops at a missing day. Two or more coloured lines have none, because fills that overlap make a colour that is in no key.
- **Grid.** Three 1px lines in `--color-border-subtle`: zero, the middle, and a round top. No axis line and no tick marks. Labels are `--text-xs` in `--color-muted`: those three values, and the first, middle, and last day.
- **Colour.** Use `--color-series-1`, `--color-series-2`, and `--color-series-3` in order, never a status colour. In every theme they stay apart in simulations of the two red-green colour blindnesses, protanopia and deuteranopia. For more than three, draw one small chart for each on the same scale. A series keeps its colour when a filter hides another.
- **More than colour.** With two or more coloured lines, each has its own mark, a dot, a square, and a diamond, at the end of its line and beside its name.
- **Shared stretch.** Where two lines run on the same values, the one on top hides the other, which then looks like missing data. In a chart without a tooltip, draw the lower line wider there, so both show.
- **Earlier period.** Draw what the reader compares with, such as the prior week, as a dashed line in `--color-muted` under the current one. Dashes mean only this. Its key shows a dash.
- **Head.** The chart's title is a small label, `--text-sm` in `--color-muted`. A figure, when the chart has one, goes under it in `--text-2xl`, with its change in a [chip](components.md#stat-card) beside it. Leave it out when the selected stat card already shows it.
- **Bars.** Narrow, with `--radius-mark` at most and a 1px gap between stacked parts.
- **View.** A choice between views inside the card, such as by day or by model, is a [plain segmented control](components.md#segmented-control). A chart with one view keeps the icon-only toggle for its values.
- **Card.** Give each chart a card: `--color-surface-raised`, `--shadow-surface`, `--radius-panel`. Stat cards and charts share one `--space-4` grid.
- Keep axis and series labels in HTML, so they stay readable when the plot narrows.
- Give the plot `role="img"` and a name with the period, and each series' range and coverage. The table holds the values.
- Send the first period's view in the HTML, so the page reads the same before its script runs. Show the period control only once the script can answer it.

## Keep the view minimal

Charts follow [Minimal by default](DESIGN.md#minimal-by-default): the data carries the view, and every mark, label, and line of text earns its place.

- **Emphasise the selection.** Every point, line, and label stays at full strength. Only the intervals of the points that are not selected fade, to about 20% opacity; the selected point keeps strong intervals and an accent ring, so colour is not its only cue. Never remove an interval, a provisional mark, or a sample size to quiet the view.
- **Cells carry a value and an icon.** In a matrix or heatmap, each cell shows its value and a direction or status icon, on a fill or nothing, not a border of its own. The verdict word, such as Better or Worse, shows only on cells with a clear result, the ones that take a status fill; an unclear cell shows the icon alone. Every cell's accessible name holds the full words: the row, the column, the value, and the verdict.
- **One key line.** Name the icons, line styles, and states on one line under the chart, not in a legend box, as [Mark the exceptions](DESIGN.md#minimal-by-default) asks.
- **Short captions.** Start with how to read the chart, such as "Up and left is better", in one or two sentences. Method notes and multiple-comparison caveats go behind the information icon beside the chart's title.
- **Direct labels.** Label points and series beside their marks, and move a label that would overlap another.
- **Bigger, not busier.** Give the space these cuts free to the chart and its key values.

## Verify and deliver

Read [delivery guidance](visualizations/delivery.md) for inline rendering, portable export, and the Claude UX brief.

Check the actual generated file in light and dark at desktop and mobile widths. Exercise every group/time combination present in the snapshot: summary totals, row coverage, percentage denominators, zero/empty states, and status colors must remain correct. Check initial DOM and accessibility text before scripts run as well as after changing filters.

Use a Claude UX subagent when requested, or when the host's design delegation rules require one. Give it the exact artifact and a way to render the full file; a reconstructed subset is not a review of the artifact. Report whether controls were exercised or only inferred. Apply concrete findings and recheck affected behavior; use another judging round only when requested or unresolved findings justify it.

Return the requested inline view and, when requested, a clickable standalone HTML file ready to attach elsewhere. Show the captured UTC window and snapshot behavior. Use synthetic data in reusable templates and public examples. Keep credentials out of exports and store live snapshots only in authorized destinations outside public repositories. Do not upload or publish an artifact merely because an export was requested.
