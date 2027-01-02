# Design language

A shared visual language for personal products, applications, documentation, tools, mockups, artifacts, dashboards, charts, and inline explainers. Claude and Codex follow this file. Take inspiration from the clarity and restraint of [Linear](https://linear.app/), [Codex](https://openai.com/codex/), [Director](https://director.sh/), and [T3 Code](https://t3.codes/): clear hierarchy, a balanced page frame, and real product evidence. Adapt their principles to the task; use original copy and assets.

## Scope and precedence

1. The user's current request wins.
2. A repository's own design system owns its tokens and components.
3. Other personal work follows this language. Use a consistent palette, type family, and component vocabulary across projects.

Interaction, flows, states, interface copy, and accessibility checks follow the `interface-design` skill. This file owns visual hierarchy and composition.

## Two layers

The language has a reusable core and a replaceable identity layer.

| Layer | What it holds | A new project |
| --- | --- | --- |
| Core | Tokens, depth, controls and their states, focus, motion, accessibility, and forced colors | Adopts it as is |
| Identity | The terminal folio look of the personal sites: the `~/name` header, the project registry, and terminal plates | Replaces it with its own |

A new project keeps `tokens.css` unchanged and sets the identity inputs (`--color-project`, `--color-project-dark`, `--font-ui`, `--font-mono`, `--radius-base`, and `--color-accent-text`, `--color-nav-current-text`, and `--color-segmented-current-text` when the hue cannot carry them at 4.5:1) on `:root` in its own stylesheet, or loads a theme file. A theme file sets the last two for it; its hue must carry `--color-accent-text` itself, which the contrast tests check for every shipped theme. [Component specs](components.md) mark each component Core or Identity, and [decisions](decisions.md) record why each choice was made and which options were rejected. Read both before you build or change a component.

Choose the identity once per project, from its subject: the materials, vernacular, and audience of its world, as the [terminal folio](#identity-layer-terminal-folio) takes its marks from the terminal and Markdown tools it presents. When the subject is unclear, propose one and confirm it with the owner. Two limits come first. An identity the owner already set for a family of projects, such as the folio for the personal sites, stays as it is. Personal work keeps the shared type family and neutrals ([Scope and precedence](#scope-and-precedence)), so its subject sets only the hue and the identity marks. Within those limits, check the choice against what you would pick for any similar project, and revise any part you would pick whatever the subject. A palette from the Signs of a templated interface in `interface-design`'s craft rules fits only when the subject itself calls for it, and in personal work only as the hue. A page never picks its own identity.

## Apply the right format

Choose the format before styling. A public product page and an application screen need different density.

For a screen that people already know from other products, such as a checkout, an inbox, or settings, first look at two or three real products that do the job well. Keep what their readers expect, such as the total beside the button that places the order, and use this language for the look.

| Format | Composition | First useful content |
| --- | --- | --- |
| Product page | Centered wide frame, compact top navigation, expressive heading, left-aligned copy | Product purpose, one primary action, real product image |
| Documentation or CLI tool | Centered frame containing navigation and article; compact heading and readable prose | Setup command or the information needed for the task |
| Lesson or long-form article | Documentation frame; prose at `--measure`, figures may use the full article width | The question the lesson answers, then the first idea, with a contents list ("On this page") beside the column |
| Application | Task-sized navigation and content panes; compact controls and rows | Working content and its relevant actions |
| Inline visualization | Fit the conversation width and inherit the host appearance | The comparison, explanation, or interaction itself |

For data-driven charts, filterable reports, or portable HTML artifacts, read [Data visualizations](visualizations.md). It owns measurement consistency, reusable count rendering, filter checks, and inline/standalone delivery. Project-specific source queries stay in the owning project.

Center the **container**, not every sentence. Align header, content, images, and footer to deliberate shared edges. Bound prose with `--measure`; let useful images, tables, and component previews use the available frame.

## Files and examples

- `tokens.css`: the values of the default theme, Graphite Indigo, generated from the token source (`tokens/core.json` and `tokens/themes/graphite-indigo.tokens.json`) in `@filipgutica/design-system`. Other themes ship as `themes/<id>.css`, which set only a theme's inputs: its hue pair, and any fonts, base radius, or neutrals it brings; load one after `tokens.css`, in its cascade layer or a later one, on `:root`. To change a value, edit the JSON there and run `pnpm tokens:build`; do not edit `tokens.css` by hand. The identity inputs sit in one block at the top.
- `ui-sdk.css`: experimental. Draws ui-sdk's headless parts as the component specs do; see [ui-sdk](#ui-sdk-experimental).
- `components.md`: one spec for each component, with anatomy, states, Do and Don't lines, keyboard and screen-reader behavior, motion, and forced colors. Read it for any component work.
- `components.html`: every component in each of its states, in plain HTML and CSS on `tokens.css`. Copy component markup and styles from there.
- `conversation.css`: the conversation components' styles (message row and group, assistant conversation, message body, answer actions, hover toolbar, thread panel, side panel, composer with its formatting field and toolbar row, tool-call disclosure, link card, and mention), the list row and app bar of the application screen around them, and the quiet action's shared recipe. `components.html` links it, so it is their one source. Load it after `tokens.css`, unlayered, as the catalogue does; the parts these components hold, such as the badge and the button, come from their own components.
- `feedback.css`: the badge's and the alert's styles, with their status tones. It and `conversation.css` size and stroke the icons they hold (the alert's icon, the resolution note's check, the link card's icon, and the icons of the app bar, the side panel's actions, and the composer's rows), so a page supplies only the SVG sprite, not an icon class. `components.html` links it, so it is their one source; ui-sdk has no badge or alert part. Load it after `tokens.css`, unlayered.
- `tasks.css`: the task components' styles (task row, task entry, due presets, and undo bar), the stat card's count cards, and the dialog's edit sheet. A page opts in by loading it after `tokens.css` and its own dialog styles, unlayered; it changes no other component. `components.html` links it, so it is their one source.
- `scrollbar.css`: an opt-in slim scrollbar, `.scroll-slim`, for an element that scrolls ([Scrollbars](#layout-and-spacing)). Load it after `tokens.css`, unlayered; it changes nothing until an element takes the class. `components.html` links it for its own rail.
- `decisions.md`: the choices behind the components, and the options they replaced.
- `reference.html`: an application example, and a Foundations catalogue (`#foundations`) of every token: type, color with contrast, spacing, shape, borders, elevation, focus, and motion.
- `docs.html`: a balanced documentation shell and compact setup command, with a one-page site's "On this page" rail.
- `guide.html`: a guide on a site with several pages: the page rail, and the sticky contents list beside the column, with its narrow-frame and phone forms.
- `product.html`: a restrained product-page hierarchy with illustrative product evidence.
- `visualizations/dashboard.html`: a dashboard with stat cards and their sparklines, a daily chart that shows its gaps, one period control, and the daily evidence. [Dashboards and trends](visualizations.md#dashboards-and-trends) gives its rules.
- `DESIGN.md`: selection rules and acceptance criteria. It names tokens rather than repeating their values.

Token names depend on where the page runs. This file uses the `tokens.css` names.

| Context | Variable names to write |
| --- | --- |
| Standalone HTML | The `tokens.css` names. Import or inline `tokens.css`, and copy component styles from `components.html`; link `feedback.css` for the badge and alert, `conversation.css` for the conversation components, `tasks.css` for the task components, and `scrollbar.css` for the opt-in slim scrollbar. |
| Site on a component library built on this design language | The `tokens.css` names that the library declares. The library's own documentation lists any it lacks and any helper behaviour. |
| Other repository | That repository's own tokens and components, matched to these roles by meaning. |
| Inline visual | The host's supplied CSS variables and font, with no separate page shell. |

## Core

### Character

Controls use quiet depth and familiar shapes: borderless surfaces with one tight shadow at rest that sink when pressed or filled in.

- **Minimal by default.** Start from less: fewer words, boxes, and controls, and larger evidence. See [Minimal by default](#minimal-by-default).
- **Quiet surfaces, clear hierarchy.** Neutral paper and graphite backgrounds, with color reserved for the project hue, links, and meaningful states. Contrast, type, alignment, and proximity carry the structure.
- **Purposeful space.** Compact elements within a group, larger gaps between groups. Every gap should help a reader understand a relationship.
- **Evidence before decoration.** Show the actual product, command, or example. Use restrained framing so the evidence remains the focal point.
- **Fewer competing choices.** Make the next useful action obvious and group secondary destinations separately.
- **Precise and readable.** Consistent edges, measured prose, tabular numbers, comfortable line height, and meaningful text contrast.

### Typography

- Use `--font-ui` for prose, every heading, labels, and controls, and `--font-mono` for code, identifiers, keys, and terminal captures. The identity layer decides where else mono appears, never on a heading.
- Controls and dense application content use `--text-md`; secondary text uses `--text-sm`. Paragraphs and substantial article text use `--text-reading` with `--leading`. Bound reading text with `--measure` and introductory copy to a slightly shorter line.
- Documentation titles use `--text-3xl`; section headings use `--text-xl` and sit above their content. Application titles use `--text-2xl` or smaller, and application section headings use `--font-ui` at `--text-xl` or smaller.
- Use `--weight-regular`, `--weight-medium`, and `--weight-semibold`. Keep the source text's case; never transform it. Sentence case and restrained tracking make hierarchy easier to scan.
- Use `--color-muted` for secondary information and metadata, and `--color-text` for essential labels and instructions.

### Theme and color

- Inline visuals inherit the host theme. They do **not** need an independent theme switch.
- Standalone pages follow the OS by default. A visible theme control is optional: include it when the user requests one, the product already has one, or choosing/comparing themes serves the task. Token inspection and UI-library documentation are valid uses; a simple chart or explainer usually is not.
- To show part of a page in the other mode, such as a dark panel in a light page, set `data-theme="dark"` or `"light"` on that element (a `.dark` class works too) and give it its own background, such as `var(--color-bg)`. Every token that changes with the mode resolves again inside it; do not copy dark values by hand. The subtree takes its mode's text colour; on an element with both, `data-theme="light"` wins over `.dark`. A theme written by hand sets its hue pair once, on `:root`: `tokens.css` switches `--color-accent` between `--color-project` and `--color-project-dark` by mode, so the rule works after `tokens.css`, in its cascade layer or a later one. A theme that also sets neutrals or text on the hue repeats those light values on `:root [data-theme="light"]` and the dark ones on the selectors of the dark subtree block at the end of `tokens.css`, beside its `:root` and root dark rules, so they hold in a subtree too; a theme file from the token build does this already.
- Existing products retain their theme preferences and persistence contracts. Where a standalone choice is needed, System removes the override and explicit Light/Dark choices set it. Wrap storage access in try/catch.
- Use neutral `--color-bg`, `--color-surface`, and `--color-surface-raised` (paper in light, graphite in dark) to separate regions. Use `--color-text` and `--color-muted` for the main hierarchy.
- Each project sets one hue, and `--color-accent` follows it. The hue fills the one primary action in each decision group, and marks identity and selection: current items, the selected tab's text, and checked or selected controls. It is never a fill for secondary buttons, cards, or wells. Check it at 3:1 for marks and bars, and at 4.5:1 wherever it colours text, on every surface it sits on. `--color-accent-text` on an `--color-accent` fill must reach 4.5:1 for each hue; a hue that misses does not colour text or carry a label there.
- `--color-link` with an underline marks a link inside a sentence. A link that stands on its own, in a row, a card, or a list, has neither: see [links outside prose](#minimal-by-default). A second link in a table row, beside the one that opens it, keeps a [faint underline](components.md#table), and so does an [entity badge](components.md#entity-badge) that is a link. `--color-focus` is the accent (`--color-accent`) and outlines keyboard focus on every role but fields, which turn their edge the accent instead (see [focus](components.md#rules-for-every-control)). Where color marks a checked or selected state, use `--color-accent` as a fill, tint, or mark; `--color-link` never marks one, and a focus ring marks only focus, never selection.
- Navigation and selection: the current page, the selected tab, and a selected list row take the same quiet fill, tinted with the accent, with accent text where it reaches 4.5:1 on that fill (another readable colour otherwise), and no underline, bar, or shadow, so a selected item is exactly as tall as a hovered one. An in-page location takes a short accent pip without a fill in strips and contents lists; in a section rail it takes the current page's fill instead. Keep raised-control hover and keyboard focus separate from these states. [Component specs](components.md#navigation-list) give the values.
- Status colors mean state and have a text or icon label. Status surfaces are soft tints of their status color (the `--color-*-surface` tokens). Outside badges, the danger button label, and field error text, status foreground colors go on icons; numbers and labels beside them stay in `--color-text` or `--color-muted`. Keep restrained syntax colors separate from the action palette.
- Verify light and dark appearance where supported, regardless of whether a switch is visible. Check text contrast rather than assuming a muted token is accessible at every size.

### Layout and spacing

- Use the `--space-*` rhythm and flex/grid `gap`. Use smaller gaps within a group and larger gaps between groups. Documentation sections use `--space-12`, stepping down to `--space-8` on phones. Product sections use `--space-24` total separation, stepping down to `--space-16` at tablet width. Give each section gap one owner so adjoining padding does not double it.
- Size type, spacing, and controls in rem through the `--text-*`, `--space-*`, and `--control-*` tokens, so text and controls follow the reader's font-size setting. A literal that sizes text, padding, a gap, or a line height is rem too (pixels ÷ 16). Keep hairlines, focus rings, shadows, and breakpoints in px.
- Product pages use `--page-wide`; documentation uses `--page-max`, optionally combined with a thin navigation column. Center the combined shell, not only the article inside an edge-pinned sidebar.
- Tool and docs introductions stay compact. Preserve the direct route to install commands and useful captures.
- Use two named breakpoints. Write desktop styles first, then override them at these widths:

  | Name | Media query | What changes |
  | --- | --- | --- |
  | Tablet | `@media (max-width: 800px)` | Multi-column layouts become one content column. Touch controls use `--control-touch`: `tokens.css` sets `--control-sm`, `--control-md`, and `--control-lg` to it. |
  | Phone | `@media (max-width: 640px)` | Side gutters drop from `--space-6` to `--space-4`, and section gaps take their phone step. |

  Use `@media (min-width: 801px)` only for a rule that applies to desktop alone. An application frame's phone/desktop switch, the [app bar](components.md#app-bar) against the sidebar, uses the complementary range pair `@media (width <= 800px)` and `@media (width > 800px)` instead, so no fractional width, as a zoomed page can have, falls between them and shows neither or both. One documented exception: the tool-home hero splits at `@media (min-width: 1024px)`, with the title across the top, the lede on the left, and the install block and facts on the right. Below 1024px it stacks in source order. Pages add no viewport breakpoint beyond the table and the hero split. A pane that must collapse at its own width uses a container query, as the detail column in `reference.html` does.
- Density: an application screen has one size for each place, not a range. In an application screen, buttons, fields, and segmented controls are `sm`, `--control-sm` tall (28px), the main action included: it stands out by its primary fill, not its size. Chips stay 24px, their own size. Rows in a table or list, such as the console's monitor list, and rail and navigation rows, are `--row` tall; their body text is `--text-sm` and their metadata `--text-xs`. Documentation and product pages keep the default `md`. At tablet width every touch target grows to `--control-touch`; a small filled button draws 32px inside its target ([Button](components.md#button)). On a coarse pointer a field's text is at least 16px at every width, with pinch zoom left on ([Text input and textarea](components.md#text-input-and-textarea)). The console in `reference.html` uses these sizes. This density is control size; how much a screen shows is [Minimal by default](#minimal-by-default).
- [Navigation](#navigation) is a strip of 6 links or fewer, or a section rail that moves into a drawer at tablet width. A sticky side rail taller than the window scrolls its link list, not the element that draws its divider, so an overlay scrollbar sits clear of the line. A contents list beside the reading column is sticky. When the frame is too narrow for it, a container query moves it into a closed disclosure before `main`, and at tablet width the labelled trigger opens it instead ([Navigation list](components.md#navigation-list)). Keep wide code, tables, and charts scrolling inside their containers.
- An application frame is as tall as the window (`100dvh`), and the window never scrolls. The navigation, the page, and an open panel each scroll on their own, and only when they are too long. If the window scrolled the page, its scrollbar would sit right beside the panel's. On a phone the [app bar](components.md#app-bar) stays above the page that scrolls: the two are a column `100dvh` tall, and the page takes the height the bar leaves.
  - Give every flex or grid parent between the frame and a scroller `min-height: 0`, make each scroller `position: relative`, and put its padding on the content inside it, so a sticky row meets its edge. Do not hide the window's overflow instead: that cuts content off. A popup is `position: fixed` and no taller than the room it has, so it does not make the page longer.
  - The browser does less for a scroller than for the window, so the app does it. A new page starts at its top, Back returns to the reader's place, and Space, Page Down, the arrow keys, Home, and End scroll the page when nothing has focus.
  - Documentation and product pages scroll the window.
- Scrollbars are the browser's own by default. Where a classic one looks heavy beside quiet content, such as a rail or a panel's body, put `.scroll-slim` from `scrollbar.css` on the element that scrolls. It draws a thin bar with a clear track and a `--color-border` thumb. It only paints: overflow and any reserved gutter stay the element's own, and so does the scrollbar of a scroller inside it. Do not style `::-webkit-scrollbar`, which replaces macOS overlay scrollbars. Do not hide a scrollbar unless something else shows the overflow, as the fade does on [tabs](components.md#tabs) and a [navigation strip](components.md#navigation-list); a strip that hides its scrollbar keeps it hidden. In forced colors the system's scrollbar colours win.
- On an application screen, a table that runs past the bottom of the window scrolls its rows in place, under a header that stays put, so the page's title, the column names, and the pager stay in view. Measure the room from where the table starts, less its pager; a fixed height is wrong on the next page. Give the header cells the fill of the page or card they sit on and an inset bottom rule, set `scroll-padding-top` to the header's height so a focused row is not hidden under it, and return to the first row on a new page, sort, or search. A group's heading stays put right under the header, so add its height to that padding. Where rows stack on a phone, or less than about 20rem is left, let the page scroll instead: a scroll area inside a small screen traps the thumb.
- Where a list and the detail of its selected row no longer fit side by side, show one at a time, not the detail below the list, where a tap seems to do nothing. A first visit opens on the list, and a reload keeps an open detail open. A click, a tap, or Enter on a row puts its detail in the list's place and moves focus to the detail's title; arrow keys only move the selection. The bar then holds only the way back, named for the list. That button and the browser's Back both return to the list, with focus on the same row. `reference.html` does this below its two-column width.
- Keep main headings, actions, and product evidence visible on load. Scrolling should reveal more content without being required to make existing content appear.

### Shared edges

A page looks settled when its parts start in the same places. Check these edges by measuring them, not by eye: they hold within half a pixel at every width and zoom.

- **The text edge.** On an application page the breadcrumb, the title, each section title, a table's first column, and the first mark or word of every row start at one edge, the page's padding. The last column, the title's action, and a row's last control end at the other.
- **A resting shape sits on the edge; a passing one reaches past it.** A button, a field, and the selected [tab](components.md#tabs) put their own outline on the edge. A row whose fill shows only on hover or when it is selected keeps its text on the edge, and its fill reaches past by the row's inline padding, as a negative margin. The page's padding is never less than that.
- **Lines are as wide as the text.** A divider between rows, or between sections, runs from one text edge to the other, and never as far as a fill.
- **Two columns in a sidebar.** The collapse button, the page icons, and the avatar share one centre line at the leading edge. The app's name, every page name, and the reader's own name start on a second line, `--space-3` after the icons, which leaves the wider avatar `--space-2` clear of its name. A group's label starts at the icons' leading edge. Nothing on either line moves when the sidebar folds.
- **One line across the frame.** The sidebar's identity row and the page's first row have the same middle, so the frame reads as one bar. Section titles side by side share a line too: give their rows one height, whether or not they hold an action.
- **Three text levels in a section.** The section's title is semibold `--color-text`. What names a row is medium `--color-text`, and its other values are regular. Column names, terms, times, and counts are `--color-muted`, one step smaller, or both. A column name is never as strong as the title above it.

### Surfaces

- Start with headings, content, and whitespace. Use a `--color-border-subtle` divider where it clarifies a boundary.
- Each surface role has one recipe:

  | Role | Use for | Fill | Border | Radius | Shadow |
  | --- | --- | --- | --- | --- | --- |
  | Page | The canvas and example stages | `--color-bg` | None | None | None |
  | Well | Screenshots, figures, and inset previews other than example stages | `--color-surface` | `--color-border-subtle` | `--radius-panel` | None |
  | Code block | Source code: a frame that holds the header, with the source in an inset panel | Frame: `--color-surface-raised`; panel: `--color-code` | Frame: `--color-border-subtle`; panel: transparent 1px | Frame: `--radius-panel`; panel: `calc(var(--radius-panel) - var(--space-1))` | Frame: `--shadow-surface`; panel: none |
  | Panel | Cards, forms, charts, and detail views | `--color-surface-raised` | Transparent 1px | `--radius-panel` | `--shadow-surface` |
  | Field | Inputs, selects, textareas, and search fields | `--color-field-bg`; disabled: `--color-well` | `--color-field-edge` | `--radius-field` | `--shadow-field`; disabled: none |
  | Track | Segmented and switch tracks, and selected radio cards | `--color-well` | Transparent 1px | Segmented tracks: `--radius-control`, or `--radius-pill` when icon-only; switch tracks: `--radius-pill`; radio cards: `--radius-panel` | `--shadow-sink` |
  | Dialog | Dialogs, drawers, and slideouts, which cover the page with a backdrop | `--color-surface-raised` | Transparent 1px; the shadow's ring draws the edge | `--radius-panel` | `--shadow-dialog` |
  | Floating layer | Menus, popovers, pickers, and everything else that opens over content without a backdrop | `--color-surface-floating` | `--color-floating-edge` | `--radius-panel` | `--shadow-floating` |

- A floating layer stands apart from whatever it opens over, a dialog and a card included. In dark, its fill is a step lighter than a raised surface. In both themes, a real border draws its edge, because a shadow barely shows on a dark surface and a browser may not draw it. Inside it, a hovered or active row takes `--color-floating-hover`, a checked option keeps the layer's own fill, and dividers take `--color-floating-edge`, because the page's hover and divider colours barely show there.
- Borders stay 1px and transparent on buttons, quiet actions, tracks, panels, and radio cards, so forced colors can draw them. Fields keep `--color-field-edge`. `--color-border` keeps unchecked checkbox and radio edges visible. The toggle card is a named exception: a visible `--color-border-subtle` edge and no rest raise. Invalid fields show a `--color-error` edge, except in forced colors, where the system edge wins. Figures, example frames, code block frames, and dividers use `--color-border-subtle`.
- Shape follows role. Things of one height share one corner: rows, labelled actions, quiet actions, and fields are all 10px, so a tab, a button, and an input beside each other match; only a lone icon on its own fill is round. The border, not the shape, tells a field from an action: a field draws its `--color-field-edge` border, and an action's border is transparent, with its fill, raise, or tint marking it. A 15px rectangle holds content, a 5px rectangle is a small mark inside text or a row, a pill is a small state mark, and a circle is a lone icon that acts on its own fill. The scale's ratios (a half, one, one and a half) are Astryx's; the circle is this system's own. Every corner but the pill and the circle follows one theme input, `--radius-base` (10px by default): rows, actions, and fields take it, small marks half of it, and containers one and a half times it, so a theme that changes it keeps the scale's ratios. Pick a new component's radius from its role in this table, not from the component it looks like.
- Every rounded rectangle is a squircle, which here means `superellipse(1.6)`, a curve between a round corner and CSS's own `squircle` keyword: `tokens.css` sets `corner-shape: superellipse(1.6)` on every element in its `base` layer. At the same radius it comes about 0.7 as far in from the corner as a circle's arc, so `--corner-scale` multiplies the rectangle radii by 1.4 where the browser supports `corner-shape`, and a 14px squircle looks about as round as a 10px corner. A radius cannot pass half a box's height, so 14px is also the longest that a 28px control draws whole: small, medium, and large controls share one corner. Elsewhere, today in Safari and Firefox, the scale is 1 and the corners are plain round ones, as the table gives them. Pills, circles, and `50%` corners stay truly round: write `corner-shape: round` beside `--radius-pill`, `--radius-circle`, or `50%`, and `corner-shape: inherit` beside `border-radius: inherit`, because `corner-shape` does not inherit.

  | Role | Shape | Token | Members |
  | --- | --- | --- | --- |
  | Acts, or sets a value in place with every option shown, on one line | 10px | `--radius-control` | Buttons with a text label other than the labelled contents trigger and its no-JavaScript summary, quiet actions other than the project-menu trigger, icon-only ones included, text segmented controls, the hover toolbar, and a row's swipe actions. A segmented option is concentric with its track, and a chip, the same 24px tall, takes the same corner |
  | A lone icon that acts on its own fill | Circle | `--radius-circle` | Icon-only buttons (primary, secondary, and danger), the composer's send button included, and the reader's own initials in an account trigger |
  | Small state mark | Pill | `--radius-pill` | Status badges, a change beside a figure, switch tracks and knobs, slider and progress tracks, score pips, the in-page location pip, and the icon-only segmented track |
  | A place, or a row you pick | 10px | `--radius-inline` | Navigation rows, group labels, breadcrumb links, the package catalogue's site name, tabs, list rows, a table row's fill and its group bands, a task row's edit target, menu rows, message rows, the account trigger, an app's identity mark, and an entity's icon tile |
  | Something you type in, a control whose label wraps, or a one-line control that is not an action | 10px | `--radius-field` | Inputs, textareas, search fields, the app search trigger, multiselects, toggle cards, due presets, pager links, and one-line controls that are not actions: the select, the project-menu trigger, the labelled contents trigger and its no-JavaScript summary, and the skip link |
  | Holds other things | 15px | `--radius-panel` | Wells, plates, panels, cards, radio cards, alerts, code blocks, a message's code blocks, the reader's bubble in an assistant conversation, link cards, example frames, tool-call details, composers, count cards, and floating layers |
  | A small mark inside text or a row | 5px | `--radius-mark` | Checkboxes, a task list's box, an open todo's mark, keyboard keys, mentions, entity badges, a stat card's readout, and a message's inline code |

  - A circle holds one icon and no text. An icon-only button is a box of equal width and height at every size, with `--radius-circle`. `--radius-circle` has the pill's value, 999px, and its own role: no button takes `--radius-pill`, and no action takes `50%`. An icon with no fill at rest is a [quiet action](components.md#quiet-action), a tile with the control corner.
  - A pill never holds text that can wrap: a status badge and a change beside a figure are the only pills with text, and each stays on one line. A control whose label can wrap, such as a toggle card or a radio card, is a rectangle.
  - Nested rectangles are concentric: a rectangle that sits closer to a rounded container's edge than the container's radius takes that radius minus the gap. Option rows in a select picker, the rows of a floating menu, such as the project menu, and a code block's source panel, each `--space-1` inside a panel, take `calc(var(--radius-panel) - var(--space-1))`, and the hover toolbar's buttons `calc(var(--radius-control) - var(--space-1))`. A multiselect's choice badges, their remove buttons, its count, and its clear button sit `--space-1` inside the field and take `calc(var(--radius-field) - var(--space-1))`. A segmented control's options sit 2px (`--inset`) inside the track's outer edge, its 1px border and 1px of padding, and take `calc(var(--radius-control) - var(--inset))`, measured from the outer edge as Astryx's segmented control does, because the track's border is part of its visible curve. An icon-only segmented control's track takes `--radius-pill` and its options `calc(var(--radius-pill) - var(--inset))`: a circle on a square option, and a pill while the thumb glides. A radio card's preview takes the panel corner minus its own `--inset`, the card's padding and 1px border. A shape with more room than the plain round corner, such as a field in a dialog, keeps the radius of its role.
  - No action looks like a pill, in a browser with squircles or without. At 24px tall, a plain 10px corner nearly is one, so a chip takes 2px less, and the 32px hover toolbar takes the control corner, not the panel's.
  - Round marks (radios, a task row's check, slider thumbs, badge dots, and the busy spinner) take `50%`, a fill inside a shape inherits its corners, and an edge that meets another shape takes `0`. A page writes no other literal radius.
- Avoid nesting panels. A [card](components.md#surface-and-card) holds one named section of an application screen, or one of a few parallel options that a reader compares. Running prose belongs in open sections. Product screenshots need one frame, not a frame around a frame.
- [Depth](#depth) gives each role its shadow. Stable hover states keep normal content quiet.

### Depth

Each depth tier has one token. [`tokens.css`](tokens.css) holds every shadow value, including the dark ones. Pages and components use the tokens and write no shadow of their own. Only zero-blur lines in a token colour are exempt: focus rings and dividers. A focused field's inset line is a token too (`--shadow-field-focus`, `--shadow-field-focus-invalid`).

| Tier | Token | Use for |
| --- | --- | --- |
| Control | `--shadow-raise` | Idle buttons, unselected radio cards, switch knobs, and segmented thumbs |
| Container | `--shadow-surface` | Panels, cards, source code (not inside an example frame), command plates, and terminal captures |
| Pressed or well | `--shadow-sink` | Tracks, pressed buttons, selected radio cards, and fields in dark (through `--shadow-field`; light fields take none) |
| Selected row | `--shadow-nav-current` | An open list row inside your own message, whose fill is close to its own |
| Dialog | `--shadow-dialog` | Dialogs, drawers, and slideouts |
| Floating | `--shadow-floating` | Menus, popovers, and pickers |

- Idle controls and containers take no outer light highlight and no blur wider than 2px. In dark mode, controls take a faint inset top edge and containers a faint 1px ring, so no halo shows.
- A pressed button sinks and moves 1px down; see [Button](components.md#button).

### Components

[`components.md`](components.md) specifies each component and [`components.html`](components.html) shows its states. These composition rules apply across them:

- A component library may build several recipes as one component where they overlap in behaviour or markup, or where one component is simpler to use. A select that filters as the combobox does needs no prop to choose between them. A text input whose `type="number"` draws the number field uses the prop it already has. Each recipe still sets its own look and behaviour here; the library decides how to package them.
- Build each control from the owning library's component or class, and style a link that acts as a button with the button's classes. A page adds layout only: size, spacing, and position. A local copy of a control drifts from the library, even when it uses the same tokens.
- A page's own element rules, such as its heading, paragraph, and image type, go in `@layer base`, so a component's rules outrank them. An unlayered `h2` rule outranks every layered rule and restyles the title of a dialog, drawer, slideout, or viewer as a page heading.
- One clearly primary action per visible decision group, filled with the hue. Other actions are secondary, ghost, or text buttons.
- Use a segmented control for two to five short options that apply at once, a select for longer lists, and radio cards for options that need descriptions.
- Callouts carry a real caveat, not decorative emphasis.
- Lists and properties: align short labels, values, and metadata. Use definition lists for terms and short meanings; use tables for actual comparisons.
- Figures: number them when the prose refers to any of them, and then number them all. Place a figure beside the paragraph that explains it, once the terms it uses have been introduced.
- Source code sits in a theme-matched panel with syntax colours, inset in the code block's frame; multiline samples may have a small descriptive header and Copy action. Put useful setup context above a command; omit repeated language labels.
- Examples: show a live component on a stage above its code, in one frame, with Copy in the code's corner. The stage sits on the page background. See [code block with a live example](components.md#with-a-live-example).
- A screenshot opens at full size in a [viewer](components.md#viewer) when clicked; use a native accessible trigger and restore its focus on close.

### ui-sdk (experimental)

[ui-sdk](https://ui-sdk.dev) gives headless, accessible components that an agent can read and operate through its agent bridge. `ui-sdk.css` draws their parts as this file and [`components.md`](components.md) specify. Use ui-sdk only where no owning library covers the framework or the component, such as a control that `@filipgutica/react-ui` lacks; where an owning library has the component, use the library's.

- Pin every `@ui-sdk/*` package to the exact version `ui-sdk.css` names, `0.1.0-beta.5`. Do not load `@ui-sdk/core/web.css`, its `--ui-*` variables, or the unversioned `https://ui-sdk.dev/web.js`.
- Load a stylesheet that starts with `@layer ui-sdk, base, components;` first, then `tokens.css` and `ui-sdk.css`. ui-sdk adds the little CSS its behaviour needs to `@layer ui-sdk` at run time, so the declaration keeps it below the design system, and `ui-sdk.css` sits in `components`, above the base as the [component rule](#components) requires. With Tailwind, put the declaration above `@import "tailwindcss"`, so Tailwind's utilities still outrank the components.
- Supported components, with each variant, size, and state of its [component spec](components.md). `ui-sdk.css` draws the composition given for each; where ui-sdk's own examples differ, such as a choice card's `data-slot="stack"` and `"hint"` spans or a text `DialogClose`, follow the composition here:
  - [Button](components.md#button): no `data-variant` is primary; `data-variant="secondary"`, `"ghost"`, `"danger"`, or `"text"` picks another, and `data-size="sm"` or `"lg"` a size. A button whose `onClick` returns a promise is busy until it settles: it dims and shows the spinner, so do not add ui-sdk's `data-show="pending"` content. A button rendered as a link (`render={<a href=… />}`) keeps the button's look.
  - [Field wrapper](components.md#field-wrapper) and [Text input and textarea](components.md#text-input-and-textarea): `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `Input`, and `Textarea`, with `data-size="sm"` or `"lg"` on an `Input`.
  - [Checkbox and radio](components.md#checkbox-and-radio): each `Checkbox` or `Radio` as a direct child of a `<label data-slot="label">` with its text, and radios inside a `RadioGroup`. `data-size="sm"` or `"lg"` goes on the label.
  - [Radio card group](components.md#radio-card-group): a `RadioGroup` of `<label data-slot="card">` cards, each holding a `<strong>` title, an optional `<span>` description, and the `Radio`. `ui-sdk.css` does not draw the optional preview; give the picture the declarations of `.choice-preview` in `components.html`.
  - [Switch](components.md#switch): a `Switch` with its `SwitchThumb`, as a direct child of a `<label data-slot="label">` with its text, so the whole row toggles it. `data-size="sm"` or `"lg"` goes on the label.
  - [Toggle button](components.md#toggle-button): a `Toggle` whose first child is an empty `ToggleIcon`, drawn as the switch track, then a `<span>` with the label and an optional `<small>` description. `data-size="sm"` or `"lg"` goes on the `Toggle`.
  - [Select](components.md#select): `Select`, `SelectTrigger` with `SelectValue`, `SelectContent`, and `SelectItem`, inside a `Field` for the label and error. `data-size="sm"` or `"lg"` goes on the trigger. The item draws the check, so `SelectItemIndicator` is optional.
  - [Dialog](components.md#dialog): `DialogBackdrop` and `DialogContent`. The content holds a `<header>` (a `<div>` with `DialogTitle` and `DialogDescription`, then an icon `DialogClose` with an `aria-label`), the body in one element, and an optional `<footer>` whose actions are `Button`s, such as `<DialogClose render={<Button data-variant="secondary" />}>`. On phones it is a bottom sheet.
  - [Segmented control](components.md#segmented-control): a horizontal `SegmentedControl` with its `SegmentedControlIndicator` first, then the `SegmentedControlItem`s. `data-size="sm"` or `"lg"` and `data-icon-only` go on the control. ui-sdk owns the keyboard model: a radio group with arrow keys between options.
  - [Tabs](components.md#tabs): `Tabs` with a horizontal `TabsList` (its `TabsIndicator` first, then the `TabsTab`s) and a `TabsPanel` for each tab. The list scrolls when it overflows.
  - [Slider](components.md#slider): a horizontal `Slider` with `SliderValue` and `SliderControl` > `SliderTrack` > `SliderIndicator` and `SliderThumb`, inside a `Field` for its label. `data-size="sm"` or `"lg"` goes on the `Slider`.
  - [Progress](components.md#progress): `Progress` with a value, `ProgressLabel`, `ProgressValue`, and `ProgressTrack` > `ProgressIndicator`.
  - [Drawer](components.md#drawer): `Drawer` with `side="left"` or `"right"`, `DrawerBackdrop`, and `DrawerContent` holding a `<header>` (`DrawerTitle`, then an icon `DrawerClose` with an `aria-label`) and the body in one element. It draws the navigation drawer on either side; the [slideout](components.md#slideout)'s width and footer are unsupported.
  - [Overflow menu](components.md#overflow-menu): `Menu`, `MenuTrigger`, `MenuContent`, `MenuItem`, `MenuSeparator`, and `MenuItemIcon`. Supply the More SVG as the trigger's child and an item-specific `aria-label`; use `align="end"` on `MenuContent` (its default 4px offset matches `--space-1`). Render each `MenuItem` as a button with `render={<button type="button" />}`; for disabled items, pass both `disabled` and `render={<button type="button" disabled />}` so the native button and ui-sdk agree. `destructive` on the last item draws the danger text through ui-sdk's `data-destructive`; separate it with `MenuSeparator`. `data-open`, `data-highlighted`, and `data-disabled` come from ui-sdk, not the app. `MenuItemIcon` wraps an app-supplied 16px SVG.
    - Beta.5 keyboard limitation: ui-sdk highlights disabled items instead of skipping them. With a native disabled button, focus stays on the preceding item and Down Arrow stops there; Up Arrow, Home, and End still reach the items after it. Use the plain-HTML recipe when disabled-item skipping is required; this stylesheet cannot correct ui-sdk's navigation.
- At tablet width and below, the menu trigger and items, buttons, inputs, select triggers, toggle buttons, segmented tracks, tabs, sliders, and choice and switch rows grow to `--control-touch` (44px) for touch, at every size; segmented options sit inside the track's 2px inset, so they are 40px, and a small filled button draws 32px inside a 44px tap area. The catalogue's size specimens keep their sizes.
- Where ui-sdk drives a behaviour, it differs from the spec:
  - The segmented thumb and the tab fill glide with both edges together over 260ms, without the stretch, because ui-sdk does not say which way a choice moved before it moves them.
  - A glide runs while the pointer or focus is in the control, so a re-measure then, such as on a resize, glides too.
  - While focus is in a segmented control or tab list, its labels fade over 260ms, hover included, so a choice's labels cross-fade with the glide.
  - ui-sdk times the drawer's slide, and under reduced motion it fades the drawer over 150ms instead of showing it at once.
  - The progress indicator animates its width, not a transform.
- Under reduced motion, a scrolling tab list's clipped edges do not fade: a scroll-driven animation draws the fade, and the `tokens.css` base stops every animation.
- Any other ui-sdk component or part is unsupported: it renders unstyled. That includes `InputGroup`, `InputClear`, a mixed (indeterminate) checkbox, a `Toggle` with an icon, `ToggleGroup`, the switch choice card, the select's search, groups, and clear button, `presentation="sheet"` or `"auto"` on a select, dialog, or menu (ui-sdk places the sheet, and its panel is not drawn), a `DialogClose` outside the dialog's `<header>` that is not rendered as a `Button`, `AlertDialog`, the dialog [viewer](components.md#viewer), vertical segmented controls, tabs, and sliders, an indeterminate progress, and a drawer from the top or bottom (ui-sdk places it, and its panel is not drawn). Unsupported menu parts include `MenuGroup` and group labels, checkbox/radio items and their indicators and groups, submenus (triggers and content), shortcuts, context triggers, and the pending state of an item, which ui-sdk marks with `data-pending` and `aria-disabled` but not `data-disabled`. Use the owning library's component or the [`components.html`](components.html) recipe, or add a spec and its `ui-sdk.css` rules first. Do not style an unsupported part on a page.
- This file owns the look and the load order. The ui-sdk skill and the docs in the installed `@ui-sdk/*` package own which component to use, composition, `render`, ARIA, and the agent bridge. `interface-design` owns states and copy. The repository's own testing rules apply, not the ui-sdk skill's `test.fails` advice.
- To let an agent operate the page, create the bridge with `createAgent()` before the app renders; the agent reads with `snapshot()` and acts with `act()`. The app decides whether to expose it, through `createAgent` or WebMCP, and which actions to allow.

### Navigation

[`components.md`](components.md) specifies each navigation component. These rules decide which one a page uses and how they agree.

- **Levels.** Each level has one component and one marker.

  | Level | Answers | Component | Marker |
  | --- | --- | --- | --- |
  | Global | Which site? | Site header and project switcher | `aria-current="page"` on the registry row |
  | Local | Which page of this site? | Section rail, or a navigation strip of 6 links or fewer | `aria-current="page"`: the current-page fill |
  | In-page | Where am I on this page? | Section rail rows, or a contents list's rows, that point to `#id` | `aria-current="location"`: the current-page fill in a rail, a pip in strips and contents lists |
  | Sequential | What comes next? | Pager | `rel="prev"` and `rel="next"` |
  | Path | How do I get back up? | Breadcrumbs above the page title, on every page below the site's home page; never in the header | The current page as text with `aria-current="page"` |
  | Find | Where is X? | Find field that filters the rail; in an app with more than one kind of record, [app search](components.md#app-search) | A live match count |

- **`aria-current`.**
  - `page` goes on the link whose path matches the URL, ignoring the hash, and on one link in each landmark at most.
  - `location` goes on the in-page link for the section in view.
  - A link carries one marker, and page outranks location. Never put `page` on a link to `#id`.
  - Use `step` for wizards and `true` for other sets.
- **Choosing a component.**
  - A link (a navigation row or a strip) when the destination has its own URL.
  - Tabs for panels about one object when no URL changes.
  - A segmented control when the choice changes how the same content shows.
  - Never mix URL-changing items and panel items in one set, and never give links `role="tab"`.
- **Landmarks.**
  - Give every `<nav>` a unique name, and leave "navigation" out of it, because screen readers add that word.
  - Order: skip link, banner (the header), local navigation, `main`, contentinfo. Focus follows that order. At tablet width the section rail's labelled trigger comes before `main`.
- **Scroll offset.**
  - One offset: `html { scroll-padding-top }`, equal to any sticky bar plus `--space-4`. In an [application frame](#layout-and-spacing) the page that scrolls takes the offset and the smooth jumps instead of `html`, and counts only a bar that sticks inside it. Sections do not set `scroll-margin-top`.
  - In-page jumps glide: the `tokens.css` base sets `html { scroll-behavior: smooth }` under `prefers-reduced-motion: no-preference`, and reduced motion keeps them instant. Script that moves the page for its own bookkeeping, such as putting a position back, passes `behavior: 'instant'`.
- **Location tracking.**
  - The current section is the last tracked heading, in page order, whose top has passed the scroll-padding inset. At the bottom of the page, the last tracked heading is current.
  - After a jump (a click, a hash change, or a deep link), the target stays current until the reader scrolls away from where it landed.
  - A group heading counts as its group's first row.
- **Single-key shortcuts.**
  - Allowed only with an off switch, saved in storage and wrapped in `try`/`catch` (WCAG 2.1.4).
  - Ignored while focus is in an editable element or a modal dialog is open.
  - Shown with a visible [keyboard key](components.md#keyboard-key) hint and `aria-keyshortcuts`.
  - The only one is `/`, which focuses Find.
- **One app search.** Find covers a single-page catalogue and a small site. An app with more than one kind of record, such as projects, people, and files, has one [app search](components.md#app-search) for all of them, which Ctrl K or ⌘K opens from any page. It finds things and opens their pages. It holds no actions or commands. Those keys include a modifier, so they need no off switch. See [decisions](decisions.md).

### Interaction and motion

- Show visible focus and accessible names. A visual simplification must preserve useful controls, caveats, and keyboard paths.
- Every focusable element but a field draws one ring, `outline: var(--focus-width) solid var(--color-focus); outline-offset: var(--focus-offset)`, with no glow, over its own raise or sink shadow. The `tokens.css` base sets it. `--color-focus` is the accent, which reaches 3:1 on `--color-bg`, `--color-surface`, and `--color-surface-raised` in both themes; a terminal capture sets `--color-focus: var(--color-project-dark)`. Do not give a role its own ring colour. Fields (input, select, textarea, search) draw no ring: focus turns the edge `--color-accent` with a 2px inset line (`--shadow-field-focus`), and the fill stays. [Component specs](components.md#rules-for-every-control) give the values. Use an inset offset (`calc(var(--focus-width) * -1)`) only where a scrolling or clipping parent would cut the ring, or inside a segmented control; add a comment that names the reason. Keep the focus default in `@layer base`, so a component's own focus rule can refine it. Pointer hover never draws the outline.
- Keep product navigation distinct from in-page section links. Current page and current section are different markers (`aria-current="page"` and `"location"`); see [Navigation](#navigation). Open sibling project links in the same tab; indicate a new tab only when the link opens one.
- Use `--duration-fast` for hover/press and `--duration` for menus/panels. Animate opacity or transform only where it explains a state change. A component spec may set its own timing, as the segmented control's glide does.
- Keep content visible without reveal effects, entrance sequences, or continuous decorative animation. Honor reduced motion, including anchor scrolling.
- An interactive figure first renders as complete static content, so it reads the same without JavaScript; enhancement adds controls, not information. Give each state a text label and announce live results politely. A lesson needs one interactive figure at most; keep the rest static.
- **Open one dialog at a time.** A dialog, drawer, or slideout never opens another one. Do the second task inside the first, such as picking guests in the event form, or give it a page. A question that comes up inside a dialog, such as whether to delete an item or discard unsaved changes, replaces that dialog's content or footer until it is answered. With unsaved changes, Escape and a click on the backdrop ask it too. A menu, a select, or a tooltip inside a dialog is fine.
- **Nothing moves under the reader.** Reserve the room of what arrives late: give an image its size or `aspect-ratio`, draw a count over its icon, and keep a button's width while it is busy. New rows wait behind a control such as "Show 3 new", or join below what the reader sees.
- **Make the whole row the target.** Where a row in a list or a table opens something, a click anywhere on it does so, with the row-hover fill. One link in the row names it, and only that link takes a Tab stop for opening it. Another control in the row keeps its own click and its own Tab stop. Never add a small "View" link instead.
- **Load with one skeleton.** The first load of a list, table, or record shows placeholders in the shape and height of what will arrive, with one label for screen readers. Show the empty state only after loading has finished, and keep what is on screen through a refresh. A spinner is for an action in progress, or for a result whose shape is unknown.
- Data views account for loading, empty, error, and recovery states. Heuristics guide design; browser evidence validates the result.

### Copy and density

- Lead with a plain description and a useful action. Keep one idea per short paragraph. Product pages can explain value without unsupported superlatives or invented statistics.
- Name the thing, not the feeling. A heading or a button says what it holds or does: "Files", "Storage", and "Upload files", not "Your files, finally free", "Room to breathe", and "Let's go!".
- Say each point once. Put exact payloads, logs, or long reference text behind a useful disclosure when appropriate.
- Keep table cells short. Put rules, thresholds, and caveats next to what they govern.
- Label illustrative data and demo outcomes clearly. Credit upstream creators when presenting a derivative product.
- Use monochrome line icons sparingly; give an icon a purpose beyond filling space.

### Work screens

For application screens where a reader works through items that belong to several people, such as a home page, a record, or a table of records.

- **What waits on the reader goes in notifications.** A bell in the application frame, in the same place on every page, counts what is new and opens the list. Each item says what to do and what it is about, opens the page where the reader does it, and leaves the list once it is done. Seeing that page marks it read, whichever way the reader got there. Do not repeat the list on the home page, which starts with its main action. Build it from a [quiet action](components.md#quiet-action), a floating layer, and [list rows](components.md#list-row), with a dot on each new item. For a screen reader, the bell's name holds the count, such as "Notifications, 3 new", and each new item says "New".
- **A table names who each row waits for.** Give that a column of its own, and put the reader's own rows first.
- **The next step is in view.** A record opens at its top, on its name, its state, and what happens next. A conversation opens with its newest message in view.
- **A shared step is said once.** When every item in a list waits for the same step, say it once above them, and give each item one line with only what differs.
- **An open question sits by its answer.** Keep the question the reader must answer directly above the message field, in view while the conversation scrolls.
- **A card for a section, a divider for its rows.** On a screen with several named sections, such as a client's page with its apps, files, and details, each section is a [section card](components.md#surface-and-card), so the reader sees where one ends and the next begins. Dividers separate the rows inside it and never stand between two cards. A page that holds one thing, such as a single table, form, or conversation, stays open on the page, and so does a table under its page's title. A side panel or a dialog is a container already, so its sections stay open there with a divider between them.
- **A thing with a page of its own has an icon.** Give each kind of thing in the product, such as a client, an app, or a file, one icon, and use that icon everywhere the kind appears: in the navigation, before the page title, and before its name in a list or table. It says what the thing is, so it repeats on every row of its kind. A plain value, a heading, or a status gets no such icon.
- **One badge for a thing you refer to.** Where a line names a record in passing, such as a shipment, an order, a client, or who added a file, show one [entity badge](components.md#entity-badge): the kind's icon and the name, on one line. What the reader seldom needs, such as which agent and on whose behalf, is in the badge's details.
- **Repeated actions stay quiet.** A secondary text action on every row of a list, such as Edit, is a ghost button, so the buttons do not outweigh the data. A [table](components.md#table) puts its rows' actions in a menu instead. An icon-only one is a quiet action, and a recovery action such as Retry keeps its button.
- **Long sets open in place.** Show the first few and a row that names the number left, such as "Show 4 more files". It adds the rest under them and moves focus to the first one added.

### Task lists

For a screen where the reader adds, completes, and edits short items, most often on a phone.

- **Two targets when a row does two jobs.** A [task row](components.md#task-row) completes and edits, so it splits into a check and an edit target, each `--control-touch` at tablet width. It is the exception to one target for the whole row, to one-line rows, and to one control in a [list row](components.md#list-row); a list that only opens items keeps those rules.
- **Adding never stops.** After each [task entry](components.md#task-entry) the field is empty, focused, and ready, and the on-screen keyboard stays up. Unsent text survives a reload.
- **A time is shown before it is set.** Each [due preset](components.md#due-presets) shows its exact day and time, and "No date" is the reset.
- **A gesture is a shortcut.** Swipes and a context menu are opt-in [row actions](components.md#row-actions), and each action is also in the row's visible More button. A swipe never deletes. The rows of a table take the same swipes where they stack, as on a phone.
- **Save first, then hold, then offer the way back.** A ticked task is saved at once, holds its place for 1.5 seconds, and leaves an [undo bar](components.md#undo-bar). It also stays in the completed list.
- **Nothing the reader typed is lost.** A failed save stays in view with Retry, and a conflict asks in the [edit sheet](components.md#edit-sheet), above the keyboard, with the reader's text in place.

### Monitoring screens

For a screen that watches work the reader did not start by hand, such as builds, jobs, or coding agents. It answers three questions in this order: what needs me, what looks wrong, and what is moving.

- **What needs the reader is the headline.** Count it in the page title, such as "Two things need you". Give each item a raised [card](components.md#surface-and-card) at the top: an icon, the item, why it waits and for how long, and one primary action named for the act, such as "Review pull request", whose accessible name also holds the item. This list is the screen's subject, so it stays on the page even where [notifications](#work-screens) also carry it.
- **Everything else is one row.** Lead each [list row](components.md#list-row) with a state icon, then the item, a state of one to three words, and the chevron. Every row has its icon here, because the states are mixed and none is the default. Only a failure takes `--color-error`. Order the rows by what looks wrong, then what is moving, when the page loads or the reader takes an update. Between those, no row moves: an item that starts to need the reader changes its row's state and the count in the title at once, and becomes a card with the next update.
- **Draw known steps.** When every item passes the same few steps, such as build, review, and test, show them as short segments in one fixed order. On the item's own page, name each segment. Fill what passed, half-fill what is running, outline in `--color-accent` what waits for the reader, fill a failed step `--color-error` with a gap cut through it, and leave the rest `--color-border`. The words beside the segments name the step that failed or waits, such as "Review failed", and each segment's name and state are in the accessible text.
- **Finished work is one line.** "3 finished since 09:12" is a button that opens the list in place.
- **Waiting is not working.** On a timeline, draw work as a bar, waiting as a thin line, and time with no report as a dashed line. Give each person, agent, or machine its own lane, indent the ones another started, and open a lane's exact times from its row.
- **Silence is unknown.** When a source stops reporting, show its items as unknown and say when it last reported. Never show the last state as current, and never draw silence as idle, passed, or failed.
- **Nothing needs you is a claim.** Say it only while every expected source has a current report. When one is missing or late, count only what is confirmed and name the source.
- **A screen that only watches offers no control it lacks.** What takes the reader to the place where they act is a link, even when it looks like a button. Leave out Retry, Approve, and Stop when the screen cannot do them.

### Minimal by default

Every interface built with this language starts minimal: application screens, mockups, artifacts, dashboards, charts, and the interface parts of documentation and product pages. Prose in lessons, documentation, and product pages keeps the [copy rules](#copy-and-density). A word, box, or control stays only when it changes what the reader knows or can do; remove anything that repeats what is already in view. Give the space that frees to the evidence, such as a chart or a key value, not to more items.

- **Status in one sentence.** A view's summary sentence carries its status, the numbers behind it, and a status icon. Use an [alert](components.md#alert) only for a caveat or an action the summary cannot carry: one per view at most, and never one that repeats a sentence, badge, or heading in view.
- **One meta line.** Context, such as who ran it, the scope, the size, and liveness ("still running"), sits on one muted line under the title, joined with " · ". Its details open from that line.
- **One-line rows.** Data rows in a table or list are one line, `--row` tall. An [entity row](components.md#list-row) in a short list has a second line of text for the next step. Show a direction, trend, or unit as a glyph (↑ or ↓) and put the words in the accessible name. Secondary detail goes in the selected row's detail. Without room for columns a row takes [a few lines](#records-in-a-narrow-space).
- **Mark the exceptions.** Status columns, badges, and status icons show only the values that differ from the default. The default has no mark, and one key line names it. A [narrow row](#records-in-a-narrow-space) has no column name to read the gap by, so there the default is plain muted text. Drop an icon that repeats a badge or label in the same row; an icon that says what kind of thing the row is stays.
- **Primary action in reach.** A row or card shows its primary next action as a button, plus either one secondary button or, for two or more secondary actions, one [overflow menu](components.md#overflow-menu) trigger. A failed or blocked item keeps its recovery action, such as Retry, Resume, or Reconnect, visible. In a [table](components.md#table), all of a row's actions sit in its Actions menu, so every row looks the same and the data leads.
- **Forms.** A field takes a description only for a format, limit, or consequence its label does not state. No intro sentence restates the fields. When a form is longer than the window, its actions stay in reach in an [action bar](components.md#action-bar), which sits on the page background with a hairline divider, without a panel or shadow.
- **Containers group.** Never nest a panel, card, or well in another. A component's own parts, as its spec draws them, are fine, such as a code block's source panel. So are controls and alerts inside a container or a dialog. A figure is a well, so it sits on the page, not in a card. Grid cells take a fill or nothing, not a border each. A stat card never sits in another card.
- **Critique, then cut again.** When a screen works, go through it once more as its reader and ask of each word, box, and control what they would miss without it. Take out what has no answer, and repeat until a pass finds nothing. The usual ones are a welcome line, stat cards that lead to no action, filters on a list that fits the screen, and a time nobody uses.
- **Detail has a place.** A stack of closed text disclosures, such as "Daily counts", "How it's measured", and "Machines", is a page that has not decided what matters. Each label is one more thing to read, and it hides what it holds. Put each kind of detail here instead:

  | Detail | Where it goes |
  | --- | --- |
  | One sentence the reader needs | On the page, as a muted line |
  | A definition, a method note, or a caveat | An information icon beside the title it explains. It is an icon-only [quiet action](components.md#quiet-action) that opens a small floating layer on a press, so it works by touch and keyboard |
  | The values behind a chart | The chart's own card: an icon-only toggle in its head swaps the plot for the table |
  | Another view of the same thing | A choice in the view's [segmented control](components.md#segmented-control) or [tabs](components.md#tabs) |
  | One item's record | A [slideout](components.md#slideout) that its row opens |
  | Logs, payloads, tool calls, settings, and questions with answers | A disclosure, closed. Use one where the reader scans labels for the one to open |

  Never hide a warning, an error, or a needed step in any of them.
- **Links outside prose.** A row of underlined words reads as noise. Make the whole row or card the target: its text stays `--color-text`, the fill turns `--color-row-hover` under a pointer, and a 16px chevron at the end of a row says that it opens. List such items one to a [row](components.md#list-row), each with its reason beside it, not as a run of links under a heading. An action that does not navigate is a button.

Never cut these:

- Accessible names that keep the full words: verdict, direction, and status.
- A second signal beside colour.
- Safety, cost, and consent text, and the confirmation of a destructive action.
- Recovery paths, and an error's fix.
- Uncertainty cues: intervals, provisional and partial marks, sample sizes, and "may be chance". They may be faint; they stay.
- Labels on illustrative data.
- Loading, empty, and error states.
- Keyboard paths, visible focus, and target sizes.

Measure each screen you build or revise. Count its words, boxes, and controls with `interface-design`'s `ui-check.mjs --count`, at 1280px wide, for the whole page and the tool's first screen, and report the counts before and after. A count that rises needs a reason. There is no fixed budget.

- Words are visible text tokens. The count leaves out screen-reader-only text, so cutting visible words never means cutting accessible names.
- For the count, a box is any element with three or more visible borders, or any shadow, so raised buttons count too.
- Controls are buttons, links, fields, selects, and summaries.

### Records in a narrow space

A phone or a side panel has no room for columns, so there a record reads as words: what it is, how it is, and the few things that matter about it. These are the slots of a row, for a [table](components.md#table) whose rows stack and for any list of records.

| Slot | What goes in it | How it looks |
| --- | --- | --- |
| `name` | What the record is called. Every row has one. | The row's heading, in `--text-lg` semibold. It wraps, and is never cut |
| `end` | The record's state or, in a list of changes, the one figure each row is about, such as "+120" | At the end of the name's line, in `--text-md`. Where the name's longest word leaves no room, it goes to the next line, still at the end. An exception is a [badge](components.md#badge), and the usual state is plain `--color-muted` text |
| `action` | The row's [overflow menu](components.md#overflow-menu) | After `end`, on the same line |
| `main` | The one thing people look for next, such as a place or a customer | A line of its own, in `--text-md` `--color-text` |
| `quiet` | What tells two records apart, in four short phrases at most | One run of phrases with commas between them, in `--text-sm` `--color-muted` |
| `input` | A field to fill in for this record | Its label at the start, with its limit below in `--text-sm` `--color-muted`, such as "4 of 6 ready", and the field at the end |

- **Fill them in order.** Name the record, say how it is, then give the one thing people look for next. The rest is `quiet`, or stays on the record's own page. Most rows need three lines.
- **Phrases, not fields.** Merge the values that belong together: "4 of 6 ready", not "Ordered 6, Ready 4, Waiting 2". Leave out a value that is empty, zero, or the same in every row.
- **A label only where a value needs one.** "Ada Lovelace" and "Aisle 4, bay 2" say what they are. A bare number, a date, or a yes does not, so its phrase has the word: "14 bays", "due 12 Jan 2027". Where nobody wrote the phrase, the label stands right beside its value: "Bays 14".
- **Details of one record.** Lead with the one fact that decides what to do, such as "1 of 3 still out", with the state at the end of its line. The other facts follow in a [description list](components.md#description-list), each label beside its value.
- **Nothing is lost to a screen reader.** Each value stays in its place under its column's name, also where a phrase says it or the row leaves it out. A phrase that says a value again is `aria-hidden`, so the value is read once. A link, a button, or a field is never in a hidden part.

## Identity layer: terminal folio

The personal sites are terminal tools that read Markdown and paths, so their identity comes from that world. A new project replaces this section with its own identity and keeps the core.

- **Mono identity.** `--font-mono` (JetBrains Mono) sets code, identifiers, keys, and terminal captures, and the folio's small marks: the `~/name` header and the project menu, metadata facts, step numbers, and the footer. Titles and section headings never use it. `fonts.css` self-hosts Inter and JetBrains Mono; without it, the tokens fall back to the system stack.
- **Headings.** Every page title and section heading is `--font-ui`, semibold, with no decorative mark before it. The icon of a thing with a page of its own, on its page in an application, is not one. Page-level section headings (h2) on documentation, CLI tool, article, and product pages have a `--color-border-subtle` rule above the section; application and inline-visualization section headings, and every h3 or lower, have none. Product pages and tool homes may use a `--text-display` title, stepping down to `--text-display-sm` on phones; keep a short heading measure, place supporting copy and the primary action nearby, and let the first product image enter the initial desktop viewport.
- **Hue marks.** The hue also draws the `~/` header mark, step numbers, and the `$` prompt.
- **Header.** Personal product sites share a compact static header: a mono `~/name` identity with the `~/` in `--color-accent`, a project switcher, useful page links, appearance controls, and a solid `--color-text` rule below. Use the shared project registry for names, order, and destinations; the design-system site's header starts with the same switcher. The identity is the same on every page, and the links sit at the same x on every page; the page's path goes in [breadcrumbs](components.md#breadcrumbs) above its title. Keep a gallery's existing application navigation structure.
- **Appearance.** Personal pages share the built-in System/Light/Dark choice, through the header's picker. An explicitly selected custom gallery theme overrides that choice until the reader selects a built-in appearance. Preserve installed themes.
- **Terminal plates.** Commands use the normal code block and its source well (`--color-code`) in light and dark. A shell command gets a `$` prompt in `--color-accent`, drawn by CSS so it never enters copied or accessible text. Short commands use a headerless compact row with an accessible Copy control. Terminal captures keep the neutral `--color-terminal` plate, with a mono status-line caption below the screen; tabs on a capture switch to mono.
- **Steps.** A real sequence is an ordered list with mono numbers in `--color-accent` on a ruled leading column, an h3 title per step, and an optional result note on the last step.

## Avoid recurring clutter

- Decorative eyebrows, numbered markers on unordered content, and badge rows that repeat the title.
- Multiple cards around ordinary prose, ornamental grids, glows, gradients, pill-shaped cards, and hover lifts.
- Tinted wells or panels used for decoration.
- A coloured border down the leading edge of a row, card, alert, or error. Mark the exception with a badge or an icon, and give an alert its tint. The `Highlight` edge that a component spec gives its current or selected item in forced colors stays, because fills drop there.
- Display typography on dense tool screens, or tiny application typography on a product landing page.
- A mark such as `##` before a heading, which repeats down the page and competes with the content.
- Large blank gaps that push the action or evidence away from the introduction.
- Centered long paragraphs, excessively faint text, and horizontal page overflow.
- Theme controls added automatically to inline charts and explainers.
- An alert that repeats the summary sentence, or a status icon beside a badge that says the same.
- A bordered box around each grid cell, or a sticky bar drawn as a panel with a shadow.
- Helper text that restates its label.
- A row of secondary buttons on every list row.

## Acceptance

- [ ] The format matches the reader's task, and the next useful action is clear.
- [ ] Header, content, imagery, and footer have deliberate shared edges; wide-screen margins feel balanced.
- [ ] Typography distinguishes title, section, body, and metadata without competing focal points.
- [ ] Product evidence is real or clearly illustrative; factual caveats and attribution remain present.
- [ ] Both supported themes are readable, with theme controls only where useful.
- [ ] At 390, 720, and 1280 px wide there is no horizontal page scroll, and the page's own viewport media queries use only `max-width: 640px`, `max-width: 800px`, `min-width: 801px`, the application frame's `width <= 800px` and `width > 800px` pair, and the documented `min-width: 1024px` hero split.
- [ ] Keyboard, focus, touch, deep links, and reduced motion work across relevant states.
- [ ] Every control is the owning system's component or class, never a local copy built from its tokens; spacing uses its tokens; each panel and visual effect has a purpose.
- [ ] Each status sits in one sentence or one alert, and nothing in view repeats it.
- [ ] Nothing moves when content loads, one skeleton stands in for a first load whose shape is known, and no dialog opens another.
- [ ] Rows that open something are one target, with no coloured leading edge outside forced colors.
- [ ] Rows are one line, and each item shows its primary action plus one secondary button or one menu trigger at most. A table's row shows only its menu trigger.
- [ ] Words, boxes, and controls are counted before and after, and nothing on the never-cut list is gone.
- [ ] Control states match between `components.html`, the example pages, and the owning library: hover, press, focus, disabled, busy, invalid, and forced colors.
