# Component specs

One section for each component in the design language. Write any framework's version of a component from its section. [`components.html`](components.html) shows each state as static markup, and [`tokens.css`](tokens.css) holds the values. The [decisions](decisions.md) record why each choice was made.

Each section has these parts: anatomy, states, then Do and Don't, keyboard and screen reader, motion, and forced colors. A part that does not apply says "None", with the reason. Do names the choice to make, and Don't names the mistake to avoid; neither repeats the spec. A section may add tokens and parts of its own. Sizes are in CSS pixels at the default 16px root font size. Type, spacing, and control sizes are set in rem (pixels ÷ 16), so they follow the reader's font-size setting; borders, focus rings, and shadows stay in pixels. A percentage mix means `color-mix(in srgb, A n%, B)`.

## Layers

| Layer | What it holds | A new project |
| --- | --- | --- |
| Core | Tokens, depth, controls and their states, focus, motion, accessibility, forced colors | Adopts it as is |
| Identity | The terminal folio look: the `~/name` header, the project registry, terminal plates, captures, and the section rail | Replaces it with its own |

The identity layer reads only the identity tokens (`--color-project`, `--color-project-dark`, `--font-ui`, `--font-mono`, `--radius-base`) and the terminal tokens. A core component never depends on an identity component.

## Groups

The sections follow the catalogue's purpose groups, in this order. Each component keeps its layer.

| Group | Components |
| --- | --- |
| Actions | Button, quiet action, overflow menu, chip, action bar |
| Selection | Checkbox and radio, radio card group, switch, toggle button, segmented control |
| Inputs | Text input and textarea, select, combobox, multiselect, number field, field wrapper, slider |
| Feedback and status | Progress, score, badge, alert |
| Containers and overlays | Surface and card, figure, dialog, drawer, slideout, account panel |
| Data display | Description list, table, stat card, sparkline, list row, entity badge |
| Navigation | Navigation list, section rail, find field, app search, breadcrumbs, pager, tabs, skip link, keyboard key, app sidebar, app bar |
| Conversation | Message row, message group, assistant conversation, message body, answer actions, hover toolbar, thread panel, side panel, composer, tool-call disclosure, link card, mention |
| Tasks | Task row, task entry, due presets, undo bar |
| Code and examples | Code block |
| Identity | Command plate, terminal capture, site header, page type and helpers |

A control's **States** line names each interactive state it has. In `components.html` each control section lists the same states in `data-states`, and the Control states table shows them; a test checks the three agree.

## Rules for every control

- **Sizes.** `sm`, `md`, and `lg` use `--control-sm`, `--control-md`, and `--control-lg` for height (28px, 32px, and 36px, Astryx's scale), with `--text-sm`, `--text-md`, and `--text-lg`. A control with no size is `md`. An application screen sets every control at `sm`, its main action included ([density](DESIGN.md#layout-and-spacing)). At tablet width (`max-width: 800px`) controls of every size grow to `--control-touch` (44px): `tokens.css` sets `--control-sm`, `--control-md`, and `--control-lg` to it there, so a control sized from them needs no touch rule. A small filled [button](#button) draws 32px there and keeps a 44px tap area. Only the catalogue's size specimens keep their sizes; each sets the three back on itself.
- **Borders.** Every control keeps a 1px border, transparent unless its section says otherwise, so forced colors can draw an edge.
- **Depth.** Each control takes its shadow from the [depth tiers](DESIGN.md#depth).
- **Hover.** Hover fills apply only where the pointer can hover. Put every `:hover` rule that sets a background, shadow, border colour, or text colour in `@media (hover: hover)`, because a touch screen keeps `:hover` on the last element tapped. The pressed tint stays outside the query: it shows only while a finger is down.
- **Press.** Only a button has a pressed state; see [Button](#button). A [quiet action](#quiet-action) tints on press without sinking. Other controls have no `:active` treatment: they show their latched state as their section says.
- **Focus.** One ring for every role but fields: `outline: var(--focus-width) solid var(--color-focus); outline-offset: var(--focus-offset)` (2px, 3px), with no halo or glow. `--color-focus` is the accent (`--color-accent`), which reaches 3:1 on `--color-bg`, `--color-surface`, and `--color-surface-raised` in both themes. It sits around primary, danger, and selected controls too. Do not give a role its own ring colour; where a variant must recolour the ring, set only `outline-color`. The ring is drawn over the control's own raise or sink shadow, which does not change. It goes on the visible part of a composite control: the switch track, the radio card, and the slider thumb. A terminal capture sets `--color-focus: var(--color-project-dark)`, the dark-theme accent, which reaches 3:1 on the capture in both page themes. In forced colors, a control that opts out of adjustment (a checked box, the switch track) sets `outline-color: CanvasText`; a pressed segmented option, whose inset ring sits on its own `Highlight` fill, sets `HighlightText`. Inside a scrolling or clipping parent, the ring is inset (`outline-offset: calc(var(--focus-width) * -1)`), and a comment names the reason. Only `:focus-visible` shows a ring; pointer hover never does.
- **Field focus.** Fields (input, select, textarea, and the search wrapper) draw no ring. On `:focus-visible` (the search wrapper uses `:has(input:focus-visible)`) the 1px edge turns `--color-accent`, and `--shadow-field-focus` (`inset 0 0 0 2px`, the accent at 18% over transparent) draws a muted accent line inside it, with `outline: none`. The fill does not change in either theme. An invalid field keeps its `--color-error` edge while focused, and its inset line is `--shadow-field-focus-invalid` (`--color-error` at 18%). Forced colors drop the inset line, so a focused field there draws `outline: var(--focus-width) solid Highlight; outline-offset: -1px`.
- **Cursor.** An enabled control shows `cursor: pointer`, and so does a label that wraps or follows an enabled checkbox, radio, or switch. The `tokens.css` base sets it with no specificity, so a component's own cursor, such as a busy button's `wait` or a slider's `grabbing`, wins. A label right after an enabled choice counts as that choice's label, so write a choice's label after it or around it. An editable combobox (an `input`, `textarea`, or `contenteditable` one) keeps the text cursor.
- **Disabled.** Opacity 0.58, `cursor: not-allowed`, and no hover or press. Buttons drop their shadow. Fields drop theirs and fill with the `--color-well` well (the grey well in light; the same as rest in dark). Other controls keep theirs. Use the native `disabled` attribute. A link styled as a button has no disabled state: use `<button disabled>`.
- **Invalid.** Fields only: `aria-invalid="true"` and a `--color-error` border (not in forced colors; see [field focus](#rules-for-every-control)). Other controls show an invalid state through the [field wrapper](#field-wrapper)'s error text. Link the error text with `aria-describedby` or `aria-errormessage`.
- **Motion.** Hover and press transitions use `--duration-fast` with `--ease-out`. State changes such as a switch knob use `--duration`. Under `prefers-reduced-motion: reduce`, transitions are instant.

## Button

Layer: Core.

- **Anatomy.** A native `<button>` with a label and an optional 16px leading icon. A link that should look like a button is an `<a>` with the same classes and no underline. Medium weight, `-0.01em` tracking, line height 1.25, `--radius-control` (a rounded rectangle, with the field and row corner). Horizontal padding is `--space-2` (8px) at `sm`, 10px at `md`, and `--space-3` at `lg`, and an `sm` button's icon sits 6px from its label. An icon-only button carries `data-icon-only` and holds one 16px icon and no text. It is a circle: its width equals its height at every size, with no padding and `--radius-circle`. Only primary, secondary, and danger have an icon-only form.
- **Variants.**

  | Variant | Rest | Hover | Pressed |
  | --- | --- | --- | --- |
  | Primary | `--color-accent` fill, `--color-accent-text`, `--shadow-raise` | `--color-button-hover` | `--color-button-hover`, `--shadow-sink` |
  | Secondary | `--color-control-thumb` fill, `--color-text`, `--shadow-raise` | `--color-text` 8% into `--color-control-thumb` | `--color-well` fill, `--shadow-sink` |
  | Ghost | Transparent, `--color-muted`, no shadow | `--color-row-hover` fill, `--color-text` | `--color-well` fill, `--shadow-sink` |
  | Danger | `--color-error-surface` fill, `--color-error` mixed 75% with `--color-status-ink` (85% in dark), `--shadow-raise` | `--color-error` 10% into `--color-error-surface` | `--color-error` 16% into `--color-error-surface`, `--shadow-sink` |
  | Text | Transparent, `--color-link`, underlined, 4px padding | No change | No change |

- **States.** Rest, hover, pressed, focus-visible, disabled, and busy. Pressed also moves the button 1px down, for every variant but text, and applies to `aria-pressed="true"`. Busy sets `aria-busy="true"` and `disabled`, so the button takes no hover or press, with `cursor: wait`. It shows a 14px spinner before the label: a 2px `currentColor` ring with a transparent right edge, turning once every 700ms. Keep the label while busy. An icon-only button has no room for both, so the spinner replaces its icon, and its `aria-label` stays the same.
- **Do.** One primary button in each decision group, labelled with a verb for its result, such as "Save changes". Every other action in the group is secondary, ghost, or text. Give a lone icon a circle when it is the one icon action in its group that needs a fill, such as Send or Update, and put it at the end of its row. Keep a label to one or two words on one line, and let the page say the rest: "Confirm" at the end of an order.
- **Don't.** The danger variant on an action the reader can undo. Danger marks an action that destroys something. An icon-only ghost or text button: a lone icon with no fill at rest is a quiet action, because the two look the same at rest and would hover in different shapes. A label that says again what the page is about, such as "Confirm quantities and ship order".
- **Label.** One short label on one line: a verb, and its object only where the page does not say it. A form, a dialog, or a record's page is the context, so its main action is "Confirm" or "Ship", not "Confirm quantities and ship order". Two actions that could be confused keep their objects, such as "Cancel order" beside "Keep order". A label wraps only as a fallback, for large text or a long translation: one that wraps at 320px at the default text size is too long.
- **Danger label.** Check the label at 4.5:1 on the rest, hover, and pressed fills. Where the mix misses, use the first of `--color-text`, black, and white that reads on all three.
- **Keyboard and screen reader.** Native button behavior: Enter and Space activate it. An icon-only button needs `aria-label`.
- **Touch.** At tablet width (`max-width: 800px`) a button is at least `--control-touch` tall, and an icon-only button grows to a `--control-touch` circle. An `sm` primary, secondary, or danger button draws 32px tall: at its natural width with a label, 36px at least, so a row of short actions, such as Edit or Yes and No, stays light, and as a 32px circle with an icon alone, such as Send. A pseudo-element centred on it takes taps over at least `--control-touch` each way. A margin above and below it, and on every side of a circle, keeps that room clear, so the tap areas of rows and circles never overlap. Keep `--space-2` between two labelled buttons.
- **Motion.** Fill and shadow transition over `--duration-fast`. Reduced motion slows the spinner to 1.4s instead of stopping it, so the busy state stays visible. The `tokens.css` base holds that exception.
- **Forced colors.** The transparent border draws as the system button edge.

## Quiet action

Layer: Core.

- **Anatomy.** A native `<button>`, or the `<summary>` of a menu. Transparent fill, a transparent 1px border, `--radius-control`, and `--color-muted`. The project trigger overrides the corner with `--radius-field`, because it opens a menu and does not act (see [Site header](#site-header)). The content is centred in the box. An icon-only action holds an SVG icon, never a text glyph such as ×, because a font draws a glyph's ink off the centre of its box. Give the shared recipe zero specificity (`:where()`), so each component sets the action's size, place, and resting colour. On a docs page, Copy, close, Full size, and the project trigger are `--control-md` (32px) tall, and `--control-touch` at tablet width.
- **States.** Hover turns the text `--color-text` and fills `currentColor` at 6% over transparent, only where the pointer can hover (`@media (hover: hover)`). Pressed fills `currentColor` at 12%, with no sink. Focus-visible is the focus ring, inset where the parent clips. An open menu keeps its trigger at the 6% hover tint, below the press. The code block's Copy is `--color-muted` at rest and takes the block's text colour (`--color-code-text`) on hover and while its tick shows. A disabled quiet action follows the shared [disabled](#rules-for-every-control) rule.
- **Do.** Use it for an action inside a component: Copy in a code block or command list, close in a dialog or drawer, Full size on a capture, the project trigger, and the overflow menu trigger. Use it too for any icon-only action that needs no fill at rest, such as the utilities in a sidebar footer or Help at the end of an action bar. In a row of controls it is a square at that row's control size, and it grows to `--control-touch` at tablet width.
- **Don't.** A labelled action that stands on its own in the page, such as Save or Next. That is a button. A lone icon that needs a fill at rest, such as Send: that is an icon-only button, a circle.
- **Keyboard and screen reader.** Native button behavior. An icon-only action needs `aria-label`.
- **Motion.** Fill and colour change over `--duration-fast` with `--ease-out`.
- **Forced colors.** The transparent border draws as the system edge.

## Overflow menu

Layer: Core.

- **Anatomy.** A trigger and a menu of actions. The trigger is an icon-only [quiet action](#quiet-action), `--control-sm` square, holding the SVG "more" icon (three dots, never a text glyph). Its `aria-label` names the item it acts on, such as "More actions for API latency", and it carries `aria-haspopup="menu"` and `aria-expanded`. The menu is a floating layer, as the project menu is: `--color-surface-floating`, a 1px `--color-floating-edge` border, `--radius-panel`, `--shadow-floating`, and `--space-1` padding, at least 180px wide, opening `--space-1` below the trigger, or above it when the viewport has no room below, and aligned to its end edge, so the trigger sits at the end of its row, card, or toolbar. Each item is a `<button role="menuitem">`, `--row` tall with `--space-3` side padding, in `--color-text`, with corners concentric with the menu, `calc(var(--radius-panel) - var(--space-1))`, and an optional 16px leading icon, by the [option icon](#select) rule. Its focus ring is inset, as on the project menu's rows. A destructive item comes last, after a separator (`role="separator"`, a 1px `--color-floating-edge` line), with the danger button's text colour.
- **States.** The trigger takes the quiet action's hover, press, focus-visible, and disabled states; while the menu is open it keeps the 6% hover tint, below the press, and `aria-expanded="true"`. An item is highlighted while a pointer hovers it or it has keyboard focus: it takes `--color-floating-hover`, and keyboard focus also draws the focus ring. A disabled item uses the native `disabled` attribute, opacity 0.58, and no hover fill, and the arrow keys skip it, as reka-ui's DropdownMenu does.
- **Do.** Use it for two or more secondary actions of a row, card, or toolbar, ordered by how often they are used. In a table, use it for all of a row's actions, even a single one. Put a destructive action last, after a separator, and confirm it in a dialog, or in the one that is already open.
- **Don't.** The item's primary action, except in a task row's menu, which repeats what its gestures do, a recovery action such as Retry on a failed item, a menu with one action, or links to other pages. Those stay buttons or links. A table's Actions menu holds all of these for its row.
- **Keyboard and screen reader.** The WAI-ARIA menu button pattern. Enter, Space, or Down Arrow on the trigger opens the menu and focuses the first item; Up Arrow opens it on the last. Down and Up Arrow move between items and wrap, Home and End go to the first and last, and a printable character moves to the next item that starts with it. Enter or Space runs the item and closes the menu. Escape closes it and returns focus to the trigger; Tab closes it and moves on; a press outside closes it. After an item runs, focus returns to the trigger, unless the action opens a dialog, which returns focus to the trigger when it closes, or asks a question in the dialog that holds the menu, which [takes focus](#dialog). Items take `tabindex="-1"`, so the menu adds no Tab stops.
- **Motion.** None: the menu opens and closes at once, as the project menu does.
- **Forced colors.** The trigger and menu borders draw as system edges. A highlighted item, from a pointer or keyboard focus, opts out of adjustment and takes `Highlight` with `HighlightText`; the separator takes `CanvasText`.
- **Touch.** At tablet width (`max-width: 800px`) the trigger and each item grow to `--control-touch`.

## Chip

Layer: Core.

- **Anatomy.** A link, or a `<button>` when it fills in a composer, 24px tall (`1.5rem`) with `--space-2` inline padding, holding a label and an optional 14px leading icon in `--color-muted`, 6px (`0.375rem`) from the label. A 1px `--color-border-subtle` edge, no fill, `calc(var(--radius-control) - 0.125rem)` corners, so a chip this short does not look like a pill, `--text-sm`, and `--color-text`. Chips sit in a list (`<ul>`) named for what they offer, such as "Suggestions": a wrapping row with a `--space-2` gap, centred under an empty composer.
- **States.** Rest, hover (a `--color-row-hover` fill), and focus-visible (the focus ring). A chip that does not apply is left out, not dimmed.
- **Do.** Offer two to four next steps under an empty composer, each named for its result, such as "Review last night's run". A chip either fills in the composer or opens a screen.
- **Don't.** A chip for a status or a category, which is a badge, or a chip that sends a message on its own.
- **Keyboard and screen reader.** A native link or button in Tab order; the list's name says what the chips are. A chip that fills in the composer moves focus to the composer's field, with the text in place and nothing sent.
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`.
- **Forced colors.** The edge draws in the system colour, and the hover fill drops.
- **Touch.** At tablet width (`max-width: 800px`) a chip grows to `--control-touch`.

## Action bar

Layer: Core.

- **Anatomy.** The actions that end a long page, such as a form or an order, in a bar that sticks to the bottom edge of what scrolls (`position: sticky`). `--color-bg` fill, a 1px `--color-border-subtle` rule above, `--space-3` above and below, and no panel or shadow. It holds the primary action last, and before it at most one other thing: a secondary action, or a short field that belongs to the action, such as the ship date. They sit at the end, `--space-2` apart, on one bottom line. It is the last element of the page's content, so at the end of the page it rests under it.
- **States.** None: the bar is static. Its controls keep their own states, and a field's error shows under the field.
- **Do.** Use it when the action that ends the task is below the fold, such as shipping an order with many lines. Give the scrolling element a `scroll-padding-bottom` of the bar's height and `--space-4`, so a focused control is never behind it.
- **Don't.** A bar on a page that fits the window, or in a dialog, which has its own footer. A warning, a summary, or a third control in the bar: it goes in the page, where it can take the room it needs. A toast over the bar: it shows above it.
- **Phone.** At `max-width: 640px` the bar reaches both edges of the screen and stays one row: the other thing keeps its width, and the primary action takes the rest. The primary action's label stays on [one line](#button). Padding is `--space-2` above, and below it `--space-2` or the phone's safe area, whichever is more.
- **Short.** In a window less than 30rem tall, such as a phone on its side, the bar does not stick, because it would cover much of the page.
- **Keyboard and screen reader.** The bar comes last in the page's order, so Tab reaches it after the fields, and it takes no landmark or role. No part of what has focus is behind it ([WCAG 2.4.12](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-enhanced.html)).
- **Motion.** None: the bar does not move.
- **Forced colors.** The rule draws in the system colour, so the bar keeps its edge.

## Checkbox and radio

Layer: Core.

- **Anatomy.** A `<label>` around the box and its text, with a gap of about 9px. The box is 16px at `sm`, 18px at `md`, and 20px at `lg`. Checkbox corners are `--radius-mark`; a radio is round. The row is at least the control height of its size, and the label takes that size's text: `--text-sm` at `sm`, `--text-md` at `md`, and `--text-lg` at `lg`.
- **Tokens.** Unchecked: `--color-surface-raised` fill and a 1px `--color-border` edge. Checked: `--color-accent` fill and edge, with a check mark in `--color-accent-text`. A checked radio shows a 5px `--color-accent` ring around a `--color-surface-raised` centre.
- **States.** Rest, checked, focus-visible (the focus ring on the box), and disabled.
- **Do.** Checkboxes for options the reader can pick in any combination. Radios for one choice from a short list that stays in view.
- **Don't.** A label written as a question, such as "Send updates?", or as a negative, such as "Don't email me". Name the option: "Email me updates".
- **Keyboard and screen reader.** Native `<input type="checkbox">` or `type="radio"`. Space toggles a checkbox. Arrow keys move between radios in a named `radiogroup` or `<fieldset>`.
- **Motion.** None: the box fills and the mark appears at once, as a native input's do.
- **Forced colors.** Native inputs keep system colors. A custom-drawn box redraws in `Highlight` when checked.

## Radio card group

Layer: Core.

- **Anatomy.** A grid of cards (`repeat(auto-fit, minmax(160px, 1fr))`, `--space-3` gap). Each card is a `<label>` with a title, an optional muted description, and a 16px round indicator in the top right corner. The native radio stays inside the card. An optional preview sits under the text: an `aria-hidden` picture as wide as the card's padding allows, in an inset frame of one fixed ratio.
- **Tokens.** Unselected: `--color-surface-raised`, `--shadow-raise`, transparent border, `--radius-panel`, `--space-3` padding. Hover: `--color-surface-muted` 45% into `--color-surface-raised`. Selected: `--color-well` fill and `--shadow-sink`, with the indicator filled `--color-accent` and an `--color-accent-text` check. The selected card has no accent ring. Preview: `--color-surface` fill, 1px `--color-border-subtle` edge, `calc(var(--radius-panel) - var(--inset))` corners, where `--inset` is the padding plus the 1px border, concentric with the card, and `--color-muted` lines, `--space-2` below the text.
- **States.** Rest, hover, selected, focus-visible (the focus ring over the card's raise or sink), and disabled.
- **Do.** Use radio cards when the reader chooses by a description, such as plans or deploy modes. Give each card a title and one line on what differs. Add a preview when the options differ in how something looks: the same subject in every card, with the effect in its description too.
- **Don't.** Radio cards for options that a title alone explains. Use radios. A preview that shows a difference its description does not say.
- **Keyboard and screen reader.** One Tab stop for the group; arrow keys change the selection. Name the group.
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`.
- **Forced colors.** The selected indicator uses `Highlight` with `HighlightText`. A preview's lines take `CanvasText`.

## Switch

Layer: Core.

- **Anatomy.** A `<button role="switch" aria-checked>` that contains the track, and a separate `<label for>` with an optional description. The button's hit area is at least 32px wide and the control height tall. The track is 44×22 with a pill radius; the knob is 18px, inset 2px. `sm` scales both by 0.8 and `lg` by 1.2.
- **Tokens.** Off track: `--color-border` 90% into `--color-well`, `--shadow-sink`, transparent 1px border. Knob: `--color-surface-raised` with `--shadow-raise`. On: `--color-accent` track, `--color-accent-text` knob moved 22px to the right.
- **States.** Off, on, focus-visible (the focus ring goes on the track, not the hit area), and disabled.
- **Do.** Use a switch for a setting that applies the moment it changes. Its label names the setting, such as "Dark mode", and stays the same when on or off.
- **Don't.** A switch in a form that applies on submit. Use a checkbox there.
- **Keyboard and screen reader.** Space and Enter toggle it. The label names it; the description is linked with `aria-describedby`.
- **Motion.** The knob's transform and the track's fill change over `--duration` with `--ease-out`.
- **Forced colors.** Track: `ButtonText` edge on `Canvas`, with a `ButtonText` knob. On: `Highlight` track with a `HighlightText` knob.

## Toggle button

Layer: Core.

- **Anatomy.** A `<button aria-pressed>` with a switch track at the start, then a label and an optional `--text-xs` muted description. `--radius-field` corners (a labelled card, so wrapped labels sit square), `--space-2` `--space-3` padding, `--color-surface-raised` fill, a 1px `--color-border-subtle` edge, and no shadow. The visible edge and the missing raise are a named exception; see [decisions](decisions.md).
- **States.** Rest, hover (`--color-border` edge), pressed (the track turns on as in the switch and carries the state; the card takes `--color-accent` at 8% over `--color-surface-raised` and a hairline of `--color-accent` at 35%), focus-visible, and disabled.
- **Do.** Use it for an on or off option whose label sits inside the control, such as "Wrap lines" in a viewer's toolbar.
- **Don't.** A toggle button for an action that runs once, such as Refresh. It stays on until pressed again; an action is a button.
- **Keyboard and screen reader.** A native button; Space and Enter toggle `aria-pressed`.
- **Motion.** The card's fill and edge change over `--duration-fast` with `--ease-out`; the track moves as the switch does.
- **Forced colors.** As for the switch track.

## Segmented control

Layer: Core.

- **Anatomy.** A `role="group"` with an accessible name, containing one `<button aria-pressed>` for each option. The track is undivided: `--color-well` fill, `--shadow-sink`, a transparent 1px border, 1px of padding, and `--radius-control`, and it is the control height (`--item`), so an `sm` filter lines up with the `sm` buttons beside it. Its options sit 2px (`--inset`, the border plus the padding) inside its outer edge, with 2px between them, as in Astryx's segmented control: each button is `--item` minus 4px tall, with line height 1, so the label sits centred, and `--space-2` padding at `sm` and `--space-3` at `md` and `lg`, and square when icon-only. Each button is its own thumb: a `::before` layer that fills it, behind the label. Its corners are concentric with the track from the outer edge, `calc(var(--radius-control) - var(--inset))`, a named exception to the row corner. At tablet width a control of any size sets `--item` to `--control-touch`, so its options grow to the touch size less their 4px total inset, and icon-only options stay square. An icon-only control (`data-icon-only`) has a `--radius-pill` track and round options, `calc(var(--radius-pill) - var(--inset))` on a square box, so the thumb is a circle at rest and a pill while it glides. A text control keeps the control-corner track and its concentric options.
- **Tokens.** Labels are `--color-muted`. The pressed option's thumb is `--color-control-thumb` with `--shadow-raise` and no ring. Its label is `--color-segmented-current-text`: `--color-accent` where it reaches 4.5:1 on the thumb, on the page and on a surface, and otherwise the first of `--color-text`, black, and white that does. An icon-only option needs 3:1. Hover on an unpressed option shows the thumb at 45% and turns the label `--color-text`.
- **Plain.** `data-variant="plain"` drops the track's fill and shadow, for a choice inside a card, such as a chart's view. The pressed option has a `--color-text` fill at 10% and a `--color-text` label. The sizes, spacing, and states stay the same. Use the track on the page itself.
- **States.** Rest, hover, pressed, focus-visible (an inset ring, so it hugs the thumb instead of crossing into the next option), and disabled.
- **Do.** Use it for two to five short options that apply at once and change how the same content shows, such as a view mode or the System, Light, and Dark choice.
- **Don't.** A segmented control that switches between panels of content. Use tabs.
- **Keyboard and screen reader.** Each option is its own Tab stop; Space and Enter press it. Icon-only options use the label as `aria-label` and `title`.
- **Motion.** Hover fades the label colour over `--duration-fast` with `--ease-out`. When the reader changes the choice, one thumb glides from the old option to the new one. Start the new thumb's left and right edges where the old thumb was, then animate each edge home with CSS `ease`. The leading edge takes 260ms and the trailing edge 300ms, so the thumb stretches a little on the way. Labels cross-fade their colour over 260ms. If a glide is cut short, start the next one from the thumb's current position. There is no motion on first render, on a value restored from storage, or on a theme change: allow glides only after the first frame. Reduced motion moves the thumb at once.
- **Forced colors.** The pressed option draws `Highlight` behind `HighlightText`. Its focus ring is `HighlightText`: the option opts out of adjustment, and its inset ring sits on its own `Highlight` fill.

## Text input and textarea

Layer: Core. A textarea uses the same field recipe.

- **Anatomy.** A native `<input>` or `<textarea>`. Full width, line height 1.35. Input heights follow the control size, and horizontal padding is about 9px, 10px, or 11px. Fields side by side have one height, and none runs past its column.
- **Tokens.** Fill `--color-field-bg` (`--color-surface-raised` in light, the sunk `--color-well` well in dark), text `--color-text`, placeholder `--color-muted` at full opacity, corners `--radius-field`, border 1px `--color-field-edge` (`--color-border-subtle`), shadow `--shadow-field` (none in light, `--shadow-sink` in dark).
- **States.** Rest, focus-visible (the accent edge and inset line from [field focus](#rules-for-every-control)), disabled (the `--color-well` well, no shadow), invalid (`--color-error` border), and invalid while focused (`--color-error` border and a `--color-error` inset line). A textarea keeps the same padding at the top and bottom as at the sides, and resizes vertically only.
- **Do.** A textarea for an answer longer than one line, and `type="search"` for a field that filters.
- **Don't.** A label or an instruction that lives only in the placeholder. It disappears as the reader types.
- **Keyboard and screen reader.** Each field has a visible `<label>`. A search field is the one exception: its leading magnifier and an accessible name that names the search (`aria-label`, or a visually hidden `<label>`) stand in for the visible label. A field inside a [field wrapper](#field-wrapper) gets its description and error ids from it.
- **Motion.** None: the focus and invalid edges change at once, so a state shows as soon as it applies.
- **Search.** `type="search"` keeps the native clear button, quieted to a 12px cross drawn with a `mask` (1.5px round strokes) and filled `--color-muted`, with `--space-2` before it. Hover fills it `--color-text`. The cross sits at the input's trailing edge, so inside a field wrapper with an icon or key hint the input takes the free space (`flex: 1`, `min-width: 0`) and the wrapper carries the width. The wrapper carries the field fill, edge, shadow, and focus, so the input inside it draws nothing. In forced colors the cross opts out of adjustment and fills `CanvasText`, so the mask keeps a visible fill.
- **Date and time.** A native `<input>` with `type="date"`, `"time"`, `"datetime-local"`, `"month"`, or `"week"`, so a phone opens its own picker. The `tokens.css` base takes off its native appearance, because iOS otherwise adds the field's padding and border to its height and its width, and no `box-sizing` or `min-width` can stop it. The value starts at the field's start edge.
- **Forced colors.** The border draws as the system field edge. The inset line drops, so a focused field draws a `Highlight` outline just inside its edge. The system edge replaces the `--color-error` edge, so the invalid state relies on its error text there; see [known gaps](decisions.md#known-gaps).
- **Touch.** On a coarse pointer a field's text is at least 16px at every width, because iOS zooms into a smaller field on focus and the page then scrolls sideways. On a field, the `tokens.css` base sets `--text-xs`, `--text-sm`, and `--text-md` to 16px, so size a field with a token and it grows; a larger size stays as it is. Never turn off pinch zoom to stop the jump.

## Select

Layer: Core.

- **Anatomy.** A native `<select>` with the input's field recipe and a chevron on the right. Draw the chevron in `currentColor`, or with an 8px border corner in `--color-muted` turned 45°. Right padding leaves room for it at every size.
- **Picker.** Where `appearance: base-select` is supported, the open list is a floating layer: `--color-surface-floating`, a 1px `--color-floating-edge` border, `--radius-panel`, `--shadow-floating`, 4px padding, at least the select's width, and at most `min(20rem, 50dvh)` tall. Options are at least 32px tall (44px on coarse pointers), with `--space-2` `--space-3` padding and corners of `--radius-panel` minus 4px. Hover fills `--color-floating-hover`. An `--color-accent` check at the end marks the checked option. The check carries the state: the option's `--color-row-selected` fill equals `--color-surface-floating`. Keyboard focus is the focus ring, inset because the list scrolls. Other browsers keep the native picker.
- **Option icon.** A select, a [combobox](#combobox), a [multiselect](#multiselect), and a [menu](#overflow-menu) follow one rule.
  - Use an icon when it helps the reader find or recognise an option: each option is a thing the product already shows with that icon, or that has its own logo or photo, such as a person, a project, a file, or a place, and then one kind icon may repeat on every row; the list mixes kinds of things, and the icon tells them apart; the option is something to see, such as a layout, an alignment, or a chart type; or it is a state that already has an icon in the product, or a common menu action with a standard one.
  - Leave it out for plain values, such as days, amounts, roles, yes or no, and sort orders, when any option in the group has no clear icon, and when in doubt.
  - Every option in a group has one, or none does. They share one style and one size, 16px, `--space-2` before the label, in `--color-muted` unless it is a logo or a photo.
  - The label always says everything, so the icon is hidden from screen readers. The closed field shows the chosen option's icon before its label. A native picker without `appearance: base-select` leaves it out.
- **States.** Rest, focus-visible, disabled, invalid, and invalid while focused, as for the input.
- **Do.** Use a select for one choice from more than five options, in a predictable order: alphabetical, numeric, or by frequency of use. In an app with a component library, use that library's component for every control that has one, the select included: this native recipe is for pages without one.
- **Don't.** A first option that acts as the label, such as "Choose a region". The label goes above the field.
- **Keyboard and screen reader.** Native select behavior. A visible `<label>`.
- **Motion.** None: as for the input, and the picker opens at once.
- **Forced colors.** The closed field as for the input, including the `Highlight` focus outline. The picker is native.

## Combobox

Layer: Core.

- **Anatomy.** An editable `<input role="combobox">` in the [field](#text-input-and-textarea) recipe, with the [select](#select)'s chevron at the end, and a listbox in the select's picker recipe below it. Typing filters the options; the list keeps their order. Options may have the select's [icon](#select); the field shows the chosen one's before the text, and hides it while the reader types. Options may sit in groups, each under a heading in `--text-xs`, semibold, `--color-muted`, with a 1px `--color-floating-edge` rule between groups. Typing searches every group and hides a group, heading and rule included, that has no match. When nothing matches, the list holds one row, "No matches", in `--text-sm` `--color-muted`, which cannot be chosen.
- **States.** Rest, focus-visible (field focus), open, disabled, invalid, and invalid while focused. In the open list, pointer hover fills `--color-floating-hover`; the active option, the one the arrow keys reach, takes the same fill and the inset focus ring, because DOM focus stays in the field. An `--color-accent` check marks the chosen option, as in the select.
- **Do.** Use a combobox to choose one value from a long or growing list that the reader can name, such as a product, a location, or a supplier.
- **Don't.** A combobox for about 15 options or fewer, which is a select, or a free-text field that only suggests values. Typed text never chooses by itself: on leaving the field, it goes back to the chosen option's label, even when it names another option.
- **Keyboard and screen reader.** `aria-expanded`, `aria-controls` naming the listbox, `aria-autocomplete="list"`, and `aria-activedescendant` naming the active option. Typing opens the list and filters it. ArrowDown opens the list or moves down, and ArrowUp moves up. Only Enter on the active option, or a click on an option, chooses it and closes the list. Typed text never chooses by itself: Tab, or leaving the field another way, keeps the choice and puts its label back, even when the text matches another option exactly. The first Escape closes the list and puts the chosen label back; a second Escape clears the text and the choice. The chosen option's check is decorative and stays out of its name (empty alternative text, `content: "✓" / ""`); `aria-selected` carries the state. The chevron is a button out of the Tab order (`tabindex="-1"`) that opens and closes the list. A visually hidden `role="status"` element announces the match count after a 500ms pause, as in the [find field](#find-field). A visible `<label>`.
- **Motion.** None: the list opens, closes, and filters at once, as the select's picker does.
- **Forced colors.** The field as for the input. The active option draws a `Highlight` outline inside its edge, and the chosen option's check draws in `CanvasText`.
- **Touch.** At tablet width (`max-width: 800px`) the field and each option grow to `--control-touch`, and the chevron becomes a `--control-touch` square, with the field's end padding to match.

## Multiselect

Layer: Core.

- **Anatomy.** A [combobox](#combobox) that takes several choices. The [field](#text-input-and-textarea) recipe is a wrapper, one control height tall and never taller, around these parts in order: a choice badge for each choice, a count of the choices that do not fit, the text input, a button that clears every choice, and the combobox's chevron. Parts sit `--space-1` apart. It is searchable as the combobox is, with no setting: typing filters the options, in groups too. The list is the combobox's, with a check on each chosen option.
- **Choice badge.** 24px tall (20px in a `sm` field), filled `--color-surface-muted`, with a transparent 1px border and corners of `--radius-field` minus `--space-1`, so it sits in the field's corner. It holds the optional [option icon](#select) at 14px, the label in `--text-sm` and `--color-text`, and a remove button with a 12px cross in `--color-muted`. It is at most 12rem wide, and a longer label ends in an ellipsis. The ellipsis is never the only form of a name: hover, or the arrow keys reaching the badge, shows the full label in a tooltip that stays while the pointer is on it and that Escape closes, and on touch the open list shows it. A badge never takes a status tone or a colour of its own.
- **Count.** Badges stay in the order they were chosen. The ones that do not fit on the line become one "+3" after the last badge, drawn as a badge without a cross. The first badge shortens to stay, down to 7rem. Where there is less room than that, no badge shows, and the count reads "4 chosen" and names them all. When the reader types, badges give way so the input keeps 6rem. Hover, keyboard focus, or a tap on the count opens a floating layer in the [select](#select)'s picker recipe, above the field where there is room. It names the hidden choices with their icons, at most eight, then "and 4 more" in `--color-muted`. It stays open while the pointer is over the count or the layer, and Escape closes it without moving focus or changing a choice. The two layers never show together: the open list marks every choice, so hover and focus do nothing then, and a tap or click on the count closes the list and opens the layer.
- **States.** Rest, hover (a `--color-row-hover` fill on a remove button, the count, and the clear button), focus-visible (field focus; a badge the arrow keys reach and the count take the focus ring, inset), open, disabled (badges without a cross, and no clear button), invalid, and invalid while focused. The placeholder and the clear button show only without and with choices, respectively.
- **Do.** Use a multiselect to choose any number of values from a list of more than about seven, such as the people or places a report covers, and give options icons by the option icon rule. Where the reader must see every choice to finish the task, such as a final check, a comparison, or removing several, show the choices as a list on the page, with a way to add to it.
- **Don't.** A multiselect for a few options that fit on the page, which are checkboxes. A field that only says "3 chosen" when it has room for a badge, or that grows a line with each choice and moves the fields below it.
- **Keyboard and screen reader.** As the combobox, with these differences. The list has `aria-multiselectable="true"`. Enter, or a click, on an option adds or removes it, empties the typed text, and keeps the list open. Escape closes the list, and so does leaving the input; both empty the typed text, and neither changes the choices. Backspace in an empty input removes the last choice, also one that the count holds. ArrowLeft from the start of the input moves to the badges, where the arrow keys move between them, Backspace or Delete removes one and moves to the badge that takes its place, or to the input when none does. Any other key but Tab returns to the input. A remove button and the clear button move focus to the input. Tab stops at the count, the input, and the clear button. Remove buttons stay out of the Tab order and are named "Remove" and the label. No button sits inside another. The input's description names the choices, the count's name includes the choices it hides, and a visually hidden `role="status"` element announces what was removed and how many choices are left.
- **Motion.** None: badges, the count, and both layers come and go at once.
- **Forced colors.** The field and the list as for the combobox. Each badge draws its border in the system colour, and icons and crosses take the text colour.
- **Touch.** At tablet width (`max-width: 800px`) the field grows to `--control-touch` and a badge to 32px. A remove button, the count, and the clear button take a tap over the field's full height, and a remove button is 32px wide.

## Number field

Layer: Core.

- **Anatomy.** A wrapper in the field recipe, which carries the fill, edge, shadow, and focus as the [search](#text-input-and-textarea) wrapper does. Inside it, left to right: a decrease button, the input, an optional unit, and an increase button. The input is `type="text"` with `inputmode="numeric"`, or `inputmode="decimal"` for a fraction, in tabular numbers and aligned to the end. The unit, such as "pcs" or "kg", is `--text-sm` `--color-muted` with `--space-1` before it. Each button is a square [quiet action](#quiet-action) the height of the control, which spans the wrapper's 1px edges (a -1px margin on its outer sides), with a 16px minus or plus in `--color-muted`, and `--radius-field` corners, so its tint meets the field's own corners on its outer side. The wrapper does not clip its contents, because a clip would also cut the buttons' tap area along the edge they span. The value shows with the locale's digit grouping, such as "1,200", and is written back in that form when the field loses focus.
- **States.** Rest, focus-visible (field focus on the wrapper, through `:has(input:focus-visible)`), disabled, invalid, and invalid while focused. A button at its limit (`min` or `max`) is disabled. A button tints on hover and press as a quiet action does.
- **Do.** Use a number field for an exact amount that the reader may change by a few steps, such as a quantity or a reorder point. Show the unit in the field, and set `min` and `max` when the amount has limits.
- **Don't.** A number field for a code made of digits, such as a part number, an order number, or a postcode. Use a text input, because steps and digit grouping would change it. Don't use the native `type="number"`, which changes the value on a scroll and shows its own spinner.
- **Keyboard and screen reader.** The input takes `role="spinbutton"` with `aria-valuenow`, and `aria-valuemin` and `aria-valuemax` when they are set, and a visible `<label>`. ArrowUp and ArrowDown change the value by one step, Shift with an arrow by ten steps, and Home and End jump to `min` and `max`. With a unit, `aria-valuetext` reads the value with it, such as "1,200 pcs", and the visible unit is `aria-hidden`. The buttons are out of the Tab order (`tabindex="-1"`), because the arrow keys do the same, and are named for their action with the label, such as "Increase quantity". A held button repeats its step after a 400ms pause.
- **Motion.** None: the value changes at once.
- **Forced colors.** The wrapper as for the input. The minus and plus draw in `ButtonText`, and a disabled button's sign draws in `GrayText`.
- **Touch.** At tablet width (`max-width: 800px`) the field grows to `--control-touch`, and the decrease and increase buttons are `--control-touch` squares, because they span the wrapper's edges.

## Field wrapper

Layer: Core.

- **Anatomy.** A grid with a 6px gap: label, control, then a description or an error. The error replaces the description.
- **Tokens.** Label `--text-sm` semibold `--color-text`. Description `--text-sm` `--color-muted`. Error `--text-sm` `--color-error`.
- **States.** Rest, and invalid: the error replaces the description, and the control takes its own invalid state.
- **Do.** Write the error as the fix, such as "Enter a date after today", and the description as a format or limit, such as "Up to 64 characters". Leave the description out when the label is enough.
- **Don't.** A description that repeats the label, or an error that only says "Invalid".
- **Keyboard and screen reader.** The label's `for` names the control. The control points `aria-describedby` at the description, and `aria-errormessage` at the error with `aria-invalid="true"`.
- **Motion.** None: the error replaces the description at once, so it is never half shown.
- **Forced colors.** The label, description, and error all take the system text colour, so the error's words must say what is wrong.

## Slider

Layer: Core.

- **Anatomy.** A 6px track with `--radius-pill` and `--color-surface-muted`, an `--color-accent` range, and a round thumb (16px, 18px, or 20px) with a 2px `--color-accent` edge and a `--color-surface-raised` fill. The current value follows the track as `--text-sm` text in tabular numbers, in an `<output>` whose `for` names the slider.
- **States.** Rest, dragging (`cursor: grabbing`), focus-visible on the thumb, and disabled.
- **Do.** Use a slider for an approximate value in a range, such as volume or opacity, and show the current value as text beside it.
- **Don't.** A slider for a value the reader must set exactly, such as a port or a price. Use a text input.
- **Keyboard and screen reader.** The thumb has `role="slider"`, `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and a name. Arrow keys step; Home and End jump to the ends. A native `<input type="range">` styled to match is acceptable. The `<output>` sets `aria-live="off"`, because the slider already announces its value.
- **Motion.** None: the thumb and the range follow the pointer or the arrow keys at once.
- **Forced colors.** The range redraws in `Highlight` with `forced-color-adjust: none`. The thumb keeps the system colours.

## Progress

Layer: Core.

- **Anatomy.** A track about 9px tall with a 1px `--color-border-subtle` edge, `--radius-pill`, and `--color-surface-muted`, holding an `--color-accent` indicator moved with `translateX`.
- **States.** None: a progress bar takes no input, so it has no interaction states. Its value follows `aria-valuenow`.
- **Do.** Use it for a task with a known end, such as an import, and name it for the task.
- **Don't.** A progress bar for a measured value, such as disk usage or a rating. It shows a task moving to its end; use text or a score.
- **Keyboard and screen reader.** `role="progressbar"` with a name and `aria-valuenow`, or a native `<progress>`.
- **Motion.** The indicator's transform moves over `--duration-fast` with `--ease-out`.
- **Forced colors.** The indicator redraws in `Highlight` with `forced-color-adjust: none`.

## Score

Layer: Core.

- **Anatomy.** A row of 8px round pips (`--radius-pill`) with 3px gaps, then the value in medium weight and `/max` in muted regular weight, in tabular numbers. Empty pips have a 1px `--color-border` edge; filled pips are `--color-accent`.
- **States.** None: a score is static, so it has no interaction states.
- **Do.** Use it for a value out of a fixed maximum, such as 4/5, and keep one maximum across a list so the rows compare.
- **Don't.** A score for a percentage or an open-ended count. Write the number as text.
- **Keyboard and screen reader.** The pips are `aria-hidden`; the text value carries the score.
- **Motion.** None: a score is static.
- **Forced colors.** Filled pips redraw in `Highlight` with `forced-color-adjust: none`.

## Badge

Layer: Core.

- **Anatomy.** An inline pill: `--radius-pill`, 2px by 6px padding, `--text-xs`, medium weight, and a transparent 1px border. A tone's dot sits `--space-1` from the label.
- **Tokens.** Neutral: `--color-surface-muted` fill, `--color-muted`, no dot. Status tones (success, warning, danger, info): the tone at 22% over `--color-surface-raised`, text of the tone mixed 75% with `--color-status-ink` in light and 85% in dark, and a leading 6px dot in `currentColor`.
- **States.** None: a badge is static text. Its tone is a variant, not a state.
- **Do.** A one- or two-word status or category on an item, such as "Healthy" or "Beta", with a status tone only when it is a status.
- **Don't.** A badge that repeats the title, or a status or category badge on every row with the same value. Badge the exceptions; an identity mark, such as the Agent badge on each agent's message group, is the one badge that repeats. An icon beside a badge that says the same. A badge that names a person, an app, or another thing, which is an entity badge.
- **Keyboard and screen reader.** Static text; the label carries the meaning, never the colour alone.
- **Motion.** None: a badge is static.
- **Forced colors.** Fills drop and the transparent border draws as the system edge, so each badge reads as an outlined label. The tone dot opts out of adjustment (`forced-color-adjust: none`) and draws in `CanvasText`, the label's colour; the label still carries the status.

## Alert

Layer: Core.

- **Anatomy.** An optional 16px icon, an optional title, and short text. The title, in semibold, names the problem. The text under it says what to do next. Several quantities or names are a list, never one long sentence: one to a line on a phone, and side by side where they fit. `--space-3` `--space-4` padding, `--space-1` between the lines, `--radius-panel`, and a transparent 1px border.
- **Tokens.** Neutral: `--color-surface`. Status tones use their `--color-*-surface` tint; the icon takes the status colour. The title and the text are `--color-text` in every tone, never `--color-muted`.
- **States.** None: an alert is static content. Its tone is a variant, not a state.
- **Do.** Use an alert for a caveat or status message the reader needs before acting. When action is needed, name it, such as "Reconnect the source to resume sync". Name the problem first and the next step second, such as "Waiting for 2 display stands" and "Ship what is ready now, or wait for the rest".
- **Don't.** An alert for decoration or routine emphasis. A short status label is a badge; explanations and recovery instructions stay in an alert. An alert that repeats the summary sentence, a badge, or the heading in view, or a second alert in the same view. A coloured border down its leading edge: the tint and the icon carry the tone.
- **Keyboard and screen reader.** Static content. Use `role="status"` or `role="alert"` only for a message that appears while the reader works. Its `<ul>` has no markers, so it takes `role="list"`: without it, Safari doesn't tell VoiceOver that it is a list.
- **Motion.** None: an alert shows at once, with no entrance animation.
- **Forced colors.** Fills drop and the transparent border draws as the system edge. The icon takes `CanvasText`, the text colour, because an SVG keeps the status colour it sets; the text carries the message.

## Surface and card

Layer: Core.

- **Anatomy.** A panel: `--color-surface-raised`, transparent 1px border, `--radius-panel`, and `--shadow-surface`. A card adds a header (title in `--text-md` medium weight, with actions at the end), a body, and an optional footer above a `--color-border-subtle` rule in `--text-sm` muted text. Header and body padding is `--space-4`; padding is compact (`--space-3`) or default (`--space-4`). A section card holds one named section of an application screen: its title is `--text-lg` semibold, so it stands above the names in its rows, a count may follow it in `--color-muted`, a `--color-border-subtle` rule closes the header, and the same rule separates the rows of its body. Section cards stand `--space-4` apart.
- **States.** None: a panel is static. Controls inside it keep their own states.
- **Do.** On an application screen with several named sections, such as Apps, Files, and Details on a client's page, use a card for each section, and also for a few parallel, self-contained items that a reader compares, such as plans or projects. Inside a card, a divider separates the rows.
- **Don't.** A panel inside a panel, cards around ordinary prose, a card around the only table, form, or conversation on a page, or a card in a side panel or dialog, where a divider separates the sections.
- **Keyboard and screen reader.** A card's title is a heading at the next level of the page outline.
- **Motion.** None: panels do not lift on hover or animate in.
- **Forced colors.** The shadow drops and the transparent border draws as the system edge, so each panel keeps its outline.

## Figure

Layer: Core.

- **Anatomy.** A well (`--color-surface`, 1px `--color-border-subtle`, `--radius-panel`, `--space-5` padding, or `--space-4` on phones) with a caption below it in `--text-sm` muted text. Wide content scrolls inside the well. A figure number is `--color-text` in medium weight.
- **States.** None: a figure is static.
- **Do.** Caption every figure with what it shows. When the prose refers to one figure by number, number them all.
- **Don't.** A screenshot of code or of a component. Show code as text, so the reader can copy it, and a component live.
- **Keyboard and screen reader.** A `<figure>` with a `<figcaption>`, so the caption names the figure.
- **Motion.** None: a figure is static.
- **Forced colors.** The well's fill drops, and its edge draws in the system colour.
- **Identity.** On folio sites the caption is mono.

## Dialog

Layer: Core.

- **Anatomy.** A floating layer centred on an `--color-overlay` backdrop, at most 512px wide and 672px tall. It has a header (title in 18px semibold with an optional muted description, and a 32px close button, `--control-touch` at tablet width), a body that scrolls, and an optional footer on `--color-surface` with its actions at the end. Rules between the parts are `--color-border-subtle`. On phones it becomes a bottom sheet with rounded top corners. Keep the actions visible while the body scrolls. Allow the actions to wrap, and let the whole sheet scroll when the header and actions leave too little room to read the body.
- **Tokens.** `--color-surface-raised`, a transparent 1px border, `--radius-panel`, `--shadow-dialog`. The close button is a [quiet action](#quiet-action).
- **States.** Closed and open. When focus lands on the dialog itself, it shows the focus ring.
- **Do.** Use a dialog for a short task the reader must finish or cancel before the page continues, such as confirming a deletion. Title it with that task.
- **Don't.** A dialog that opens without the reader asking, such as on page load, one that opens another dialog, or one that holds a long form. A long form gets its own page.
- **Keyboard and screen reader.** `role="dialog"`, `aria-modal="true"`, named by its title. Focus moves in on open and is trapped. Escape closes it, and focus returns to the trigger. With unsaved changes, Escape asks before it closes. A question inside the dialog takes focus when it appears; when the reader goes back, focus returns to where it was. A native `<dialog>` opened with `showModal()` provides most of this.
- **Backdrop.** A tap or click on the backdrop, outside the dialog, does what Escape does: it closes the dialog and returns focus to the trigger, or asks first about unsaved changes. Only a press that starts outside counts: a drag that starts inside the dialog and ends outside leaves it open. Safari does not support `closedby="any"`, so a script closes it.
- **Motion.** None: it opens and closes at once. Only the drawer and the slideout slide, because they enter from an edge.
- **Forced colors.** The shadow drops and the transparent border draws as the system edge, so the dialog keeps its outline over the page.

### Viewer

- **Anatomy.** A dialog that shows one screenshot, terminal capture, or figure at full size. It is a named exception to the dialog's task rule: the reader opened it to look, so it has no footer, and its header's close button, Escape, and the backdrop close it. The header holds only the title, in the dialog's 18px semibold `--font-ui` type, centred on the close button. The body is one scroll region with `--space-4` padding. The viewer is as wide as its content, up to the viewport minus `--space-8`, and as tall, up to the dynamic viewport height (`dvh`) minus `--space-8`.
- **Size.** Full size is the content's own CSS size, such as a 2x screenshot at half its pixel width. The content scales down to fit the body's width only while it keeps at least 70% of that size; below 70% its text is too small to read, so it stays at full size and the body scrolls in both directions. A terminal capture follows the same 70% rule in its panel.
- **Title.** The short name of what it shows, such as "Ticket screenshot" or "Build capture", not the image's alt text. The alt text stays on the image.
- **Do.** Open every screenshot, capture, or figure that the page shows smaller than its full size in a viewer, from a native button or link, so all of them open the same way.
- **Don't.** A footer with a Close button, a long alt text as the title, or a phone viewer that shrinks a screenshot to the screen's width so that its text cannot be read.
- **Keyboard and screen reader.** As for the dialog. The scroll region is focusable and named by the title, so the arrow keys scroll it; its focus ring is inset, because the body clips it. Focus returns to the trigger on close.
- **Phones.** At `max-width: 640px` it is the dialog's bottom sheet at full width, up to the dynamic viewport height minus `--space-4`. The scroll region contains its overscroll, so a pan that reaches the edge does not scroll the page behind.
- **Motion.** None: as for the dialog.

### Edit sheet

- **Anatomy.** A dialog that edits one item from a list, such as a task: its fields in the body, and Cancel and Save in the footer. On a phone it is the dialog's bottom sheet. `.edit-sheet`, from `tasks.css`, on the dialog keeps it above the on-screen keyboard: the page's script sets `--sheet-height` to `visualViewport.height` and `--sheet-inset` to the height the keyboard covers, on open and on each `resize` and `scroll` of `visualViewport`, but not while the page is pinch-zoomed. Without them it is the plain dialog.
- **Do.** Open it from the item's own row, with the item's current values. Keep it to the few fields that the reader changes often.
- **Don't.** A save that overwrites someone else's change without asking, or one that closes the sheet before the item is saved.
- **Changed elsewhere.** When the item changed after the sheet opened, Save asks in the footer: it says what the item is now, and offers "Use theirs", which needs no save and leaves any failed one to retry, and "Keep mine". Going back leaves the question open, so the next Save asks it again. The reader's own text stays in the fields until they choose.
- **Saving.** Until the save ends, Save is busy, the fields are `readonly`, and the presets are `disabled`, so nothing typed is left behind.
- **Failed save.** The sheet stays open with the reader's text and says what to do in the footer, above the same Save.
- **Unsaved changes.** Escape, Cancel, Close, and the backdrop ask "Discard your changes?" in the footer when a field differs from the item, and close at once when none does.
- **Keyboard and screen reader.** As for the dialog. Opened from the keyboard, focus goes to the first field; opened by a tap, it goes to the sheet, so the on-screen keyboard waits until the reader picks a field. On close, focus returns to the item's row, or to "Show completed" when the row has left the list.

## Drawer

Layer: Core.

- **Anatomy.** Navigation in a dialog fixed to the leading edge (the left in a left-to-right page), full height, `min(--sidebar-width + 48px, 100vw - 48px)` wide, with a header (title and close button) and a body that scrolls on its own. It is a floating layer with square corners: `--color-surface-raised`, a transparent 1px border, and `--shadow-dialog`. The close button is a [quiet action](#quiet-action). The family's navigation triggers sit at the start, so the drawer opens from the start too.
- **Current row.** The drawer opens on the current row, scrolled to the centre of the body. A keyboard open moves focus to that row; a tap moves focus to the body, so no ring shows and no on-screen keyboard opens. An open with the `/` shortcut moves focus to the [find field](#find-field), which stays pinned at the top of the body while the list scrolls under it.
- **States.** Closed, open, and closing: `data-closing` keeps it open while it slides out.
- **Do.** Use a drawer for navigation that does not fit on the page, such as phone navigation or a section rail at tablet width, and open it from a named button.
- **Don't.** Filters, settings, or detail in a drawer: they go in a slideout. The page's main task stays on the page.
- **Moved sidebar.** A navigation drawer may hold an application's whole sidebar, moved there at tablet width: its named groups and, in a footer below the scrolling body, an [account trigger](#account-panel), above a 1px `--color-border-subtle` rule with `--space-2` `--space-4` padding. Its header shows the app's identity (a mark and the app's name, in the title type, as text that is not a heading and names the dialog) and Close, before the links. Filter, settings, and detail panels still go in a [slideout](#slideout).
- **Keyboard and screen reader.** As for the dialog. Following an in-page link inside the drawer closes it and moves focus to the link's destination (given `tabindex="-1"` if it is not focusable), not back to the trigger. Modified clicks (a new tab or window) leave it open.
- **Backdrop.** A tap or click on the backdrop, outside the drawer, closes it, the same way Escape does, and focus returns to the trigger. Only a press that starts outside counts: a drag that starts inside the drawer and ends outside leaves it open. Safari does not support `closedby="any"`, so a script closes it.
- **Page behind.** While the drawer is open, until it has slid out, the page behind it does not scroll: the root takes `overflow: hidden`, which keeps the reader's position. The page reserves the scrollbar gutter all the time (`scrollbar-gutter: stable` on the root), so hiding a classic scrollbar does not reflow it.
- **Motion.** It slides in over `--duration` and out over `--duration-fast`, with `--ease-out`, while the overlay fades. Reduced motion shows and hides it at once.
- **Forced colors.** As for the dialog: the shadow drops and the edge draws in the system colour.

## Slideout

Layer: Core.

- **Anatomy.** A modal panel that slides in from an edge and holds filters or secondary detail. It is the [drawer](#drawer)'s floating layer, with square corners, on the `--color-overlay` backdrop. It has a header (the drawer's title type and a close button, a [quiet action](#quiet-action)), a body that scrolls on its own, and an optional footer on `--color-surface` with its actions at the end, as the [dialog](#dialog)'s footer. Rules between the parts are `--color-border-subtle`.
- **Edge.** The page names the edge. The default is the trailing edge (the right in a left-to-right page); the top and the bottom are allowed. The leading edge belongs to the navigation drawer. A side slideout is full height and `min(75%, 384px)` wide; a top or bottom slideout is full width and as tall as its content, up to 75% of the dynamic viewport height.
- **States.** Closed, open, and closing: `data-closing` keeps it open while it slides out.
- **Do.** Use a slideout for filters, settings, or the detail of a selected item that the reader opens beside the page and closes to go on, and open it from a named button, such as Filters.
- **Don't.** Navigation in a slideout: that is the drawer's job. The page's main task stays on the page, and a short task that needs an answer is a dialog.
- **Keyboard and screen reader.** As for the dialog. Every close returns focus to the trigger; a link inside it is not the drawer's in-page exception.
- **Backdrop.** As for the drawer: a tap or click on the backdrop closes it, the same way Escape does, and a drag that starts inside and ends outside leaves it open.
- **Page behind.** As for the drawer: the page behind it does not scroll until it has slid out.
- **Phones.** At `max-width: 640px` the footer's actions stack at full width in source order, so the primary action, last, sits nearest the thumb. A side slideout keeps its 75% width, so the page still shows beside it.
- **Touch.** At tablet width (`max-width: 800px`) the close button and the footer's actions grow to `--control-touch`, as every control does.
- **Motion.** As for the drawer, from its own edge: it slides in over `--duration` and out over `--duration-fast`, with `--ease-out`, while the overlay fades. Reduced motion shows and hides it at once.
- **Forced colors.** As for the dialog: the shadow drops and the edge draws in the system colour.

## Account panel

Layer: Core.

- **Anatomy.** An account trigger and the small panel it opens, which is not a menu. The trigger is a [quiet action](#quiet-action) as wide as its row: `--row` tall, with `0 --space-3` padding and `--radius-inline` corners, so its text starts where the navigation rows' text starts, holding a 24px round initials avatar and, `--space-2` after it, the person's name in `--text-sm` `--color-text`, which ends in an ellipsis. The initials are 11px, semibold, and `--color-text`, on an 8% mix of that colour with a 1px border at 16%, so the avatar still shows on the trigger's tint. Trim their text box to the capitals, so they sit in the middle of the avatar. The trigger sits at the foot of the sidebar, and in the navigation drawer's footer at tablet width. The panel is the [overflow menu](#overflow-menu)'s floating layer: `--color-surface-floating`, a 1px `--color-floating-edge` border, `--radius-panel`, `--shadow-floating`, and `--space-1` padding. It is as wide as the trigger's row, up to the viewport less `--space-8`. It opens `--space-1` above a trigger in a footer, aligned to the trigger's start edge, and below a trigger with no room above. Top to bottom: the name in `--text-sm` semibold `--color-text` with the email below it in `--text-xs` `--color-muted`, both with `--space-2` `--space-3` padding; a Theme row, with "Theme" in `--text-sm` `--color-muted` and, `--space-4` after it, an icon-only [segmented control](#segmented-control) at `sm`: System (a monitor), Light (a sun), and Dark (a moon); a separator (`role="separator"`, the overflow menu's 1px `--color-floating-edge` line); and Sign out, a row button with a 16px log-out icon `--space-2` before its label, in `--color-text`. When space is tight, let the email wrap and put the choices below the Theme label. In a single row, the Theme control and Sign out are `--control-sm` tall, the application control height, which `tokens.css` raises to `--control-touch` (44px) at tablet width. Sign out has `0 --space-3` padding and corners concentric with the panel, `calc(var(--radius-panel) - var(--space-1))`.
- **States.** The trigger takes the quiet action's hover, press, and focus-visible states; while the panel is open it keeps the 6% hover tint, below the press, and `aria-expanded="true"`. The panel is closed or open. Sign out fills `--color-floating-hover` under a hovering pointer, and its focus ring is inset, as a menu item's is. The theme options take the segmented control's own states.
- **Do.** Use it for who is signed in and the few account choices an application keeps beside its navigation: the theme and Sign out. Label each theme option with its name as well as its icon.
- **Don't.** A menu role or arrow-key focus in the panel, or settings, profile forms, or more than a few rows in it: those get a settings page. Filters and detail go in a slideout.
- **Keyboard and screen reader.** A disclosure: the trigger is a `<button>` with `aria-expanded` and `aria-controls` naming the panel, and no `aria-haspopup`. Its name is the visible name after hidden text that says what it opens, such as "Account: Sam Lee"; the avatar is `aria-hidden`. The panel follows the trigger in the DOM and is a `role="group"` named "Account", so Tab moves from the trigger through the theme options and Sign out, and Shift+Tab moves back. Each theme option has its name as `aria-label` and as a `title` tooltip, and its pressed state in `aria-pressed`. The trigger takes focus when it opens the panel, as Safari does not focus a button on click, so Escape reaches the panel before a drawer around it. Escape closes the panel and returns focus to the trigger; focus moving out of it, or a press outside it, closes it too. Sign out closes the panel before it signs out. Inside a modal [drawer](#drawer) the panel adds no focus trap of its own: the drawer's trap holds, Escape closes the panel first, calling `preventDefault()` on the keydown so the drawer stays open, and the next Escape closes the drawer.
- **Motion.** None: the panel opens and closes at once, as the overflow menu does.
- **Forced colors.** The trigger's and the panel's transparent borders draw as system edges, and the separator takes `CanvasText`. Sign out, under a pointer or with keyboard focus, opts out of adjustment and takes `Highlight` with `HighlightText`, as a menu item does. The segmented control keeps its own rule.
- **Touch.** At tablet width (`max-width: 800px`) the trigger grows to `--control-touch`, as navigation rows do; the Theme row and Sign out grow with `--control-sm`.

## Description list

Layer: Core.

- **Anatomy.** A `<dl>` of term and value pairs, each pair in a `<div>`. The fact that decides may lead it (`.description-lead`): one short phrase in `--text-xl` semibold, the record's state after it, at the end of the line in a container of 30rem or less, and at most one line of `--text-sm` `--color-muted` text below. The state is a [badge](#badge) only for an exception, and plain `--color-muted` text otherwise. The list is a two-column grid at every width: the term column is as wide as its longest term, up to 12rem or 40% of the list, whichever is less, and the value column takes the rest. Terms and values wrap anywhere (`overflow-wrap: anywhere`), so an unbroken one stays in its column. The grid has an `--space-4` column gap and an `--space-2` row gap. In a container of 30rem or less, such as a phone or a side panel, a 1px `--color-border-subtle` line sits between pairs, with `--space-2` above and below each. A term is `--text-sm` `--color-muted`; a value is `--text-md` `--color-text`, in tabular numbers, and may hold a link, a [badge](#badge), or a quiet copy action. Both align to the first line's baseline. A value that is not set reads "None" in `--color-muted`.
- **States.** None: the list is static text. A link or an action inside a value keeps its own states.
- **Do.** Use a description list for the details of one record, such as a product's location, supplier, and pack size. Lead with the one fact that decides what the reader does, such as "148 pcs in stock". Order the terms the way the reader checks them, most used first.
- **Don't.** A description list to compare several records, which is a table. A box or a fill on each pair. A pair that says the leading fact again. Leave a pair out only when it never applies to the record; when it applies and is empty, write "None".
- **Keyboard and screen reader.** Native `<dl>`, `<dt>`, and `<dd>`, so a screen reader reads each term with its value. A copy action is named for its value, such as "Copy location".
- **Motion.** None: the list is static.
- **Forced colors.** Terms and values take the system text colour. The lines between pairs are borders, so they stay.

## Table

Layer: Core.

- **Anatomy.** A native `<table>` in a container that scrolls sideways when it must. Cells have 6px (`0.375rem`) of padding above and below and `--space-2` at the sides, rows are at least `--row` tall, and the container reaches `--space-2` past the content on both sides, so the text sits on the [text edge](DESIGN.md#shared-edges) and a row's fill has room. Column names are `--text-xs`, medium weight, and `--color-muted`, on one line. The first column names the row: medium weight, `--color-text`. Its other values are regular `--color-text` in `--text-sm`, and a second line under a value is `--text-xs` `--color-muted`. Numbers end-align under an end-aligned name, in tabular numbers. A 1px `--color-border-subtle` line as wide as the text sits under the column names and between rows, and none under the last row. A row's actions, even a single one, sit behind one [overflow menu](#overflow-menu) in the last column. That column is named Actions, its name ends on the other edge, and it is no wider than the name, with the trigger centred under it. The trigger's three dots are stacked, so they don't read as text cut short. A row with no actions has no trigger, and a table where no row has any has no Actions column. The link that names the row has no underline, because the whole row is its target. A link in another cell, which leads somewhere else, keeps the text colour, with a `--color-border` underline that turns to the text colour on hover, so a column of links does not outweigh the row's name.
- **States.** A row's fill has the row corner, `--radius-inline`. Hover: `--color-row-hover` across a row that opens something. The link in its name stretches over the row, so the whole row is one target, and any other link or control in the row sits above it. A row that opens nothing has no hover fill. Selected (`aria-selected="true"`), or open beside the table (`aria-current="true"`): the [list selection](#navigation-list) recipe. The lines above and below a hovered or selected row are hidden, and so is the one under the column names when it is the first row. The sorted column: its name in `--color-text`, with an arrow for the direction and `aria-sort`; the other sortable names show their mark only on hover and to the keyboard, and always on touch.
- **Do.** Use a table to compare records by the same fields, such as monitors by state and owner. Put what names the record in the first column. Use a basic table for a few facts to read, such as prices or limits. Use a data table for records people open, sort, filter, or act on, and for any list that can grow. Say which slot each column fills in a narrow container, and write its phrases.
- **Don't.** A table for the details of one record, which is a description list. An action as a button of its own in a row. Two lists on one page that both load as the reader scrolls. A border around the table, lines between its columns, or striped rows. A column of labels, a label above its value, or a second grid inside a narrow row.
- **Narrow.** In a container of 36rem or less each row reads as words, in the [slots of a record](DESIGN.md#records-in-a-narrow-space). A column names its slot (`data-row-slot`), and may have a phrase (`.row-phrase`) that the narrow row shows instead of its value (`.row-value`). Rows have `--space-3` above and below. A column with no slot comes after the phrases as its name right beside its value, `--space-1` apart: the name in `--text-sm` `--color-muted`, the value in `--text-md` `--color-text`. Such pairs share a line while they fit, `--space-4` apart, and numbers align at the start. An empty value leaves the view. The column names, the empty cells, and every value that a phrase replaces or the row leaves out stay in the accessibility tree, and the parts keep explicit table roles, because a changed `display` can drop them. Tab goes through a row in the order of its columns at every width: its name, the links and fields in it, then its menu. The rows, their lines, and their fill keep the same edges. A wide table with more columns than fit scrolls sideways in its container.
- **Kinds.** A basic table shows every row and scrolls with the page. It has no sorting, pages, or row actions. A data table is the main thing on a page of its own, and has what the rest of this section describes. Its rows follow [Minimal by default](DESIGN.md#minimal-by-default) and keep out the [recurring clutter](DESIGN.md#avoid-recurring-clutter): what doesn't help find or act on a row goes in the row's detail. A few records on a page with another job are a list, with a link to that page.
- **Long.** On an application screen a data table scrolls its rows in place under its column names, except where its rows stack or too little of the window is left, as [layout](DESIGN.md#layout-and-spacing) says. When a panel opens or closes beside it, the open row stays in view.
- **Groups.** A heading above the rows that share a value: its name in `--text-sm`, medium weight, on a `--color-surface-muted` band as wide as a row's fill, with the same corners. The band is the edge under the column names, so they draw no line above it. Group only by what helps a reader find a row, such as the day it changed, and don't repeat it in a column: under "Yesterday" a row gives the time. It stays under the column names until the next group's heading takes its place. A sort orders the rows inside each group. When rows arrive in parts, group by what they are ordered by, so a new part only adds rows below. Groups don't collapse. A filter shortens the list.
- **More rows.** Send a long list to the page in parts. In one ordered by time, such as an activity log, the next part loads as the reader comes near the end. A **Load more** button under the rows does the same, for a keyboard or a screen reader, beside the count: "50 of 90". After an error the rows stay, and the button becomes **Try again**. Use pages for records people look up in a set order, such as customers, with the range shown and the total: "26 to 50 of 112". Whatever sends the parts also searches, filters, and sorts, because the page knows only some of the rows. A list that stays under a few hundred rows can arrive at once.
- **Keyboard and screen reader.** Column names are `<th scope="col">` and the row's name is `<th scope="row">`. A sortable name is a button in its header cell. The row's link is its one Tab stop for opening it. A group's heading is a `<th scope="rowgroup">` in its own row, at the top of the group's `<tbody>`. New rows are announced by the count, and leave focus and the scroll place where they are.
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`.
- **Forced colors.** The fills drop. The lines are borders or take `CanvasText`, so they stay.

## Stat card

Layer: Core.

A headline count, on its own or over time. [`dashboard.html`](visualizations/dashboard.html) uses two with sparklines above a chart, and [Dashboards and trends](visualizations.md#dashboards-and-trends) gives the data rules.

- **Anatomy.** A small panel, as in [Cards](DESIGN.md#surfaces): `--color-surface-raised` fill, `--shadow-surface`, a transparent 1px border, `--radius-panel`, and `--space-4` padding, `--space-3` at 800px and below. It holds, top to bottom: a label in `--text-sm` `--color-muted`; the value in `--text-2xl` medium weight `--color-text`, tabular numbers, with an optional unit in `--text-sm` `--color-muted`; an optional context line, with an optional change chip before the period it compares; and an optional [sparkline](#sparkline), with an optional readout. Stat cards sit in a grid (`.stat-cards`) with `repeat(auto-fit, minmax(12rem, 1fr))` and an `--space-4` gap, outside any other card.
- **States.** Rest. A stat card that opens the records behind its number is a link: hover fills `--color-row-hover`, and focus-visible shows the focus ring.
- **Do.** Use stat cards for a few headline counts at the top of an overview, such as items in stock and items below their reorder point, each with a context line that says what the number means. Link a card to the list of records it counts, so the whole card is the target. When cards in a row show a change or a sparkline, give them all the same period, and name that period once above them.
- **Don't.** A trend that needs axes or a full tooltip: that is a trend chart in a card of its own. Many numbers to compare: a table reads better than a wall of cards. A stat card inside another card. Don't colour the value to show good or bad: a badge or the context line says it in words. Don't show a change or a sparkline without the period it compares, and don't compare a period that is not complete. Don't put a second line of detail in the card, or a focusable control for the readout: the card can be a link or a button itself.
- **Change.** A chip (`.stat-change`) under the value: a small triangle, up or down, then the percentage change from the prior period in medium weight, such as "▲ 17%", in a `--radius-pill` pill, as a [badge](#badge) is. From 10% up it is a whole number, and below that it has up to one decimal, such as "8.6%". When the prior value is zero there is no percentage, so the chip gives the plain difference, such as "▲ 21". A change under a tenth of a percent is "<0.1%". A figure that is itself a percentage moves in points, such as "▲ 20 pts", because a percentage of a percentage reads as the difference. Its colour says whether the change is good, not which way it went: `--color-success` on `--color-success-surface` for better, `--color-error` on `--color-error-surface` for worse, and `--color-text` on an 8% tint of itself when it is neither. A lower error rate is better, and more jobs received is neither. Colour is not the only cue: a screen reader hears "up" or "down", and "better" or "worse", and the metric's description says which way is better.
- **Context line.** One short line (`.stat-context`) in `--text-sm` `--color-muted`, such as "8 below reorder point", or a [badge](#badge). After a chip it names the period compared, such as "vs prior 7d", and the two fit on one line in a card 170px wide, its width when a page puts two cards side by side on a phone. No change has no chip and says "Same as prior 7d". When a day in the period is missing, the line gives the coverage instead, such as "3 of 7d recorded". When only the prior period is incomplete, it says "No full prior 7d". Longer detail belongs in the panel or table that the card opens. At 800px and below the chip's padding and the gap after it are `--space-1`.
- **Readout.** With a mouse or a pen over the sparkline, or a finger pressed or dragged along it, the card marks the nearest day on the [sparkline](#sparkline), and a small label (`.stat-readout`) by it shows its value in medium weight, then its date in `--color-muted`, such as "403 Mar 6". It has the look of a chart's tooltip, `--color-surface-floating` with a 1px `--color-floating-edge` border and `--shadow-floating`, in `--text-sm` and `--radius-mark`. On a line, the readout sits on the side away from the marked dot, above a low point and below a high one. A missing day reads "No data Mar 6". The readout never passes the sides of the sparkline and takes no pointer events. Escape or leaving hides it. After a touch it stays until a press elsewhere, and a finger still scrolls the page up and down (`touch-action: pan-y`).
- **Shared day.** Sparklines in one group of stat cards with the same days read together: Mar 6 on one card shows Mar 6 on all of them.
- **Zero and no data.** A measured zero is the value "0", with its sparkline on the baseline. With nothing recorded, the value is the words "No data" and there is no sparkline.
- **Keyboard and screen reader.** The label comes before the value in the DOM, so it is read first. A card without a link is a `<div>` holding a `<dl>` with one `<dt>` and its `<dd>`s. A linked card is one `<a>` whose name reads the label, the value, and the context line, such as "Below reorder point, 8 items". The sparkline and its readout are `aria-hidden`, and the readout is for a pointer only. The page must have a chart or a table with the same values, which the keyboard and a screen reader can reach.
- **Motion.** A linked card's fill changes over `--duration-fast` with `--ease-out`. The readout follows the pointer at once.
- **Forced colors.** The fill and shadow drop, and the transparent border draws as the system edge, so each card keeps its outline. The readout's transparent border does the same.

### Count cards

- **Anatomy.** A compact stat card for the few lists that the reader moves between, such as Today, Scheduled, and All. `.count-card`, from `tasks.css`, holds an optional 16px icon in `--color-muted`, a label (`.count-label`, `--text-sm` `--color-muted`), and the count (`.count-value`, `--text-xl` semibold) on one line, at least `--control-touch` tall. `.count-cards` is a grid with an `--space-3` gap and 8rem columns, so two fit side by side on a phone, where the full stat card takes the whole width. A count card is a link to its list, or a `<button>` when it filters the list on the same page.
- **Selected.** The open list's card takes the `--color-nav-current` fill and `--color-nav-current-text`: `aria-current="page"` on a link, `aria-pressed="true"` on a button. In forced colors it takes a 2px `Highlight` border.
- **Do.** Show a count only when it helps the reader choose where to go, and let every count card open or filter its list.
- **Don't.** A count card for a number that needs a unit or a context line. Use the full stat card.
- **Keyboard and screen reader.** The name reads the label, then the count, such as "Today, 3".

## Sparkline

Layer: Core.

The drawing alone. [Stat card](#stat-card) uses it, and owns the label, the context line, the pointer, and the readout with a day's value and date.

- **Anatomy.** A line with a fill, or bars, for one value a day (`.stat-trend` in `.stat-plot`): 2.5rem tall, the width of its card, with no axis. A line is 2px in `--color-series-1`, with a fill under it in the same colour, 24% at the top and fading to nothing. Its scale starts at zero, or a little below its lowest value, because it shows a shape and has no axis. A count can take bars from zero with round tops in place of the line. The SVG stretches (`preserveAspectRatio="none"`) and its strokes do not (`vector-effect: non-scaling-stroke`).
- **States.** Rest, or with one day marked when its card asks for it.
- **Do.** Use a sparkline in a stat card, to show the shape of the count over its period.
- **Don't.** Join the line across a gap, or draw a missing day as zero. Don't give it a label, a caption, a readout, or pointer handling: those belong to the card.
- **Marked day.** On a line, an 8px dot (`.stat-dot`) with a 2px ring in the surface colour. On bars, the day's bar keeps its colour and the others fade to 40%. A missing day has no dot.
- **Gaps.** The line and its fill break at a missing day, and a bar is left out. A recorded day between two missing ones is a 5px dot (`.lone`), so it does not vanish.
- **Zero.** A measured zero is a line, or a stub of a bar, on the baseline.
- **Keyboard and screen reader.** None: it is `aria-hidden` and takes no focus. The page's chart or table carries the same values.
- **Motion.** None: it is a still drawing, and the mark moves at once.
- **Forced colors.** The line takes `CanvasText`, and the fill is hidden. The marked dot is `CanvasText` with a `Canvas` ring. The marked bar is `CanvasText` and the others are `GrayText`.

## List row

Layer: Core.

- **Anatomy.** One item in a `<ul class="rows">` that is read by scanning, such as a todo or a work item: one line, at least `--row` tall, with `--space-1` `--space-2` padding, `--radius-inline` corners, `--text-sm`, and the parts `--space-3` apart. In order: an optional mark or 16px line icon in `--color-muted`, the text, then the metadata. The text (`.row-text`) takes the rest of the line in `--color-text` and ends in an ellipsis; a `.wrap` text, for a sentence such as a guidance record, shows two lines before it ends. The metadata (`.row-meta`) is `--text-xs` `--color-muted` with tabular numbers, such as a date or a state ("PR #318"). An open todo leads with its mark (`.row-check`): an empty 16px box with a 1.5px `--color-border` edge and `--radius-mark` corners. An entity row is for a short list of things with a page of their own, such as a client's apps: a 36px `.row-tile` with the kind's 16px icon on `--color-surface-muted`, the name in medium weight over a `.row-note` in `--color-muted` (both in `.row-main`), then a status badge and a 16px chevron, with `--space-2` above and below. The name and the note each end after two lines. The tile and the text stay together (`.row-lead`), and so do the badge and the chevron (`.row-end`), which go to the next line where large text leaves no room. A row that opens something makes its text a link; the link stretches over the whole row, so the row is one target. A row may end with one quiet action or button, such as Undo, which sits above the stretched link. A "Show resolved" link (`.row-more`) after the list, not a switch in a toolbar, shows the closed items: `--text-sm`, `--space-1` below the list, and inset `--space-2` to line up with the rows' text; the link is `--control-sm` tall, so it grows to `--control-touch` at tablet width.
- **States.** Rest; hover, which fills the row `--color-row-hover`; focus-visible on its link, which the row draws as the focus ring, inset; and selected, the row whose thread or file is open (`aria-current="true"`), with the `--color-nav-current` fill, kept under hover, as the [message row](#message-row) has. Inside your own message, whose fill is close to it, `--shadow-nav-current` lifts it. Its metadata turns `--color-text`, because `--color-muted` is too faint on that fill inside your own message in dark mode.
- **Do.** Use list rows where the reader scans many items for one to open, such as todos and work items, and keep the conversation in the item's thread.
- **Don't.** A message row, an avatar, or a second line of detail in a list that is for scanning, other than an entity row's; or more than one control in a row. A selected row with an accent bar.
- **Keyboard and screen reader.** The `<ul>` is named for what it lists, such as "Todos". Each row's link is one Tab stop and reads as the row's text; a link's name holds the whole text, though the row shows it cut short. The mark is `aria-hidden`, because the list's name says what the rows are. A control in the row follows the link in Tab order and names its item, such as "Undo the merge".
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`.
- **Forced colors.** The fills drop. The selected row takes a 2px `Highlight` border on its leading edge, and its leading padding gives up 2px for it, as the message row does. The mark's edge draws in `CanvasText`.
- **Touch.** At tablet width (`max-width: 800px`) each row is at least `--control-touch` tall.

## Entity badge

Layer: Core.

- **Anatomy.** One record that the interface refers to in passing, whatever the product keeps: a shipment, an order, an app, a client, a person, or a person's agent. An inline rounded rectangle with `--radius-mark` corners, a `--color-surface-muted` fill, and a transparent 1px border. It holds the icon of its kind in `--color-muted` and its name in medium weight and `--color-text`. It takes the size of the text around it: the icon is `1em`, the gap `0.25em`, and the sides `0.375em`, with `0.0625rem` above and below a line height of 1.25, so it is 20px tall in `--text-sm`, always one line, and its name shares that text's baseline. On a selected row it takes the `--color-surface-raised` fill, as the Agent badge in a [message row](#message-row) does.
- **Kinds.** A product names its own kinds of record, once, and shows each the same way everywhere. A kind is one icon, a singular label such as "shipment", and which parts of a record are its name, its page, and its details. The name is what the reader looks for, and the icon tells the kinds apart.

  | Kind | Icon | Name | Page | Details |
  | --- | --- | --- | --- | --- |
  | A record, such as a shipment, an order, or a client | Its [entity icon](DESIGN.md#minimal-by-default) | Its own name or number | Its page, when the reader may open it | None, or one short fact, such as "Due Tuesday" |
  | Person | A person | Their full name | None, or their page | None, or their role |
  | A person's agent | A robot | "Agent" | None | The agent's own name, then whom it acts for: "Claude Code", "On behalf of Sam Lee" |

- **A record that is gone or withheld.** The kind's icon and words in place of the name, such as "Deleted order" or "An order you can't open", with no page and no details. Never show a name that the reader may not see.
- **Forms.** Plain: a `<span>`, when the whole name shows and there is nothing more to say. A record with a page of its own is a link to that page, and its name keeps a faint underline, in `--color-border`, as a second link in a [table](#table) row does. Without a page, a badge with details, or with a name that is cut short, is a `<button>` that opens them. So a press has one result: a link opens the page, and a button opens the details. In a row that is one link, every badge is plain, also when its name is cut short, and the page that the row opens shows the rest.
- **Details.** A floating layer (`--color-surface-floating`, a 1px `--color-floating-edge` border, `--radius-panel`, and `--shadow-floating`) with `--space-2` `--space-3` padding, at most 18rem wide, `--space-1` under the badge and aligned to its start, or above it when there is no room below. It follows the badge when the page scrolls, and it is drawn in the top layer, so a table or a panel that scrolls never cuts it. The first line is the full name in medium weight, and the details follow in `--color-muted`, all in `--text-sm`. It holds text only: an action or a link goes on the thing's page. It opens after the pointer rests on the badge for 300ms, at once on keyboard focus, and on a press or a tap. On a link that has details or a name that is cut short, it opens on hover and on keyboard focus alone, and the page has everything in it. It stays while the pointer is on the badge or on the layer. It closes 200ms after the pointer leaves both, when focus leaves, on Escape, on a press outside, and when the badge scrolls out of view. One that a press opened stays when the pointer leaves.
- **Long names.** A badge never wraps. One that does not fit the rest of its line moves to the next one. Only a name wider than its container is cut, and it ends in an ellipsis. A grid or flex parent, such as a dialog's text, must be allowed to be narrower than the name (`minmax(0, 1fr)` or `min-width: 0`), or the badge widens it. A table column makes room for the whole name before it cuts one, so give the column that holds badges no fixed width. Where a table [stacks its rows](#table), a badge that does not fit beside its column's name goes under it. A name that fits is never cut: where the browser rounds widths, leave the name a spare pixel. Measure a name again when its container changes size, so a badge is a button only while its name is cut.
- **States.** Rest. A link or a button also has hover, which mixes `--color-text` 8% into the fill and turns a link's underline to the text colour, and focus-visible, the focus ring. A button whose details are open keeps the hover fill.
- **Do.** Name who or what did something, or what a line is about: "Added by", the badge, then the time, on one line and with no comma after the badge. It may repeat on every row, as an author column does, because it is a value and not a status. In a table, use it in a column that mixes kinds, such as people and agents.
- **Don't.** A badge where plain text already says what the thing is: a page's title, a breadcrumb, a column that holds one kind, a form's values, or running prose about the thing. A list of things to open, which are entity rows, an `@name` in a message, which is a mention, or a status, which is a badge. A record known by a short label and a long text, such as question Q01, where the label alone is the link. Two badges for one doer, such as an agent's and its person's. Details that the reader needs in order to act: those stay in view.
- **Keyboard and screen reader.** The icon is `aria-hidden`. Where neither the name nor the words around the badge say its kind, visually hidden text after the name does, as in "Order tracking (app)". Keep that text inside the badge: where a cut name ends, it can be past the edge of the page. Details follow the name as visually hidden text inside the badge, plain ones too, so a screen reader hears "Agent (Claude Code, on behalf of Sam Lee)" without opening anything. It also hears the whole of a name that is cut short. A plain badge takes no Tab stop, and a link or a button takes one. A button has `aria-expanded`, Enter and Space open and close its details, and focus stays on the badge. Escape closes the details before the dialog or panel that holds them.
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`. The details open and close at once.
- **Forced colors.** The fill drops and the transparent border draws as the system edge, so the badge reads as an outlined name. The icon takes the name's colour.
- **Touch.** At tablet width (`max-width: 800px`) a link or a button takes taps `--space-1` past its top and bottom edges, 28px in all. A margin keeps that room clear, so the tap areas of two lines never overlap. It does not grow to `--control-touch`, because it sits inside a sentence, as a text link does.

## Navigation list

Layer: Core. The mono font on rail rows is identity.

- **Anatomy.** A `<nav>` with a name, holding links in rows: at least `--row` tall (`--control-touch` at tablet width), `0 --space-3` padding, `--radius-inline` corners (`calc(var(--radius-panel) - var(--space-1))`, inside a floating menu such as the project menu, so they are concentric with it), `--text-sm`, and `--color-muted`. A row may hold a leading 16px icon and a trailing count: a plain number at the row's end, `--text-xs`, `--color-muted`, with tabular numbers and no pill. It ends where the row's padding starts, so the counts in a list line up. On the current page it takes the row's text colour. Give a row a count only when the number tells the reader to act. A text-only row centres its label on the cap height: where `text-box` is supported, it is a block with `align-content: center`, `--space-2` block padding, and `text-box: trim-both cap alphabetic`, and the location pip centres itself. The padding keeps a wrapped label's first and last lines clear of the fill's edges and the focus ring. Rows with an icon or a count, and browsers without `text-box`, centre the line box, which leaves a label without descenders about 1px above centre. Rows sit 2px apart.
- **Groups.** Name groups by purpose, with 2 to 8 rows each. A group's label reads as a heading, not as a faint link: `--color-text`, semibold, at the rows' size (`--text-sm`; where a page grows its rows' type at tablet width, the label grows with them), while the rows stay `--color-muted`. Its text starts where the row text starts (`0 --space-3` padding). Where the rows lead with icons, as in the [app sidebar](#app-sidebar), the icons already set the rows apart, so the label is quiet instead: `--text-xs`, medium weight, and `--color-muted`, starting at the icons' leading edge. It sits `--space-1` above its first row, and each group after the first starts `--space-6` below the one before. The label has no divider, no hover or pointer style, and no collapse: every group stays open. Markup: a visible label that is not a heading, `<span id>`, names a `<div role="group" aria-labelledby>`, which holds it and wraps the group's native list (`<ul>`, one `<li>` for each link). A heading inside a `<nav>` ahead of the page's `<h1>` would put the navigation's labels first in the heading outline.
- **Child rows.** In a list whose rows lead with icons, a page may show its own pages under it, one level deep, in a list nested in its item. A child has no icon. Its label starts where its parent's label starts, its count ends where every count ends, and a 1px `--color-border-subtle` line down the parent's icon column marks the level. Its fill starts `--space-2` before its label. The children are always open. The current page is marked on the row it belongs to, never on the parent as well.
- **States.** Hover: `--color-row-hover` fill and `--color-text`. Current page (`aria-current="page"`): `--color-nav-current` fill, `--color-nav-current-text`, and medium weight, with no shadow, which would make it look taller than the row hovered beside it; hover keeps that fill. `--color-nav-current` is an accent tint: `--color-accent` at 14% over `--color-surface-raised` in light, and `--color-accent` at 20% over transparent in dark. `--color-nav-current-text` is the first of `--color-accent`, `--color-text`, black, and white that reaches 4.5:1 over the tinted fill, both on the page and on a surface (composite a translucent fill over each first). Selected tabs and selected rows (`aria-selected="true"`) use the same fill and rule. Current location in the page (`aria-current="location"`): `--color-text` in medium weight, with a 3×14 `--color-accent` pip at the leading edge, inset 4px, and no fill, in strips and contents lists. In a [section rail](#section-rail) the current section takes the current-page look instead and keeps `aria-current="location"`. A link carries one marker, and page outranks location; the [`aria-current` rules](DESIGN.md#navigation) say which applies, and the [tracking rule](DESIGN.md#navigation) says which section is current. Focus-visible: the focus ring, inset because the rail, the drawer, and a contents list beside a column scroll.
- **Do.** Label a page link with the destination page's title, and an in-page link with its destination section's heading.
- **Don't.** Actions such as Delete or Sign out in a navigation list. Every row is a link to a place; an action is a button.
- **Beside a column.** A contents list ("On this page") that sits beside the reading column stays in view while the column scrolls. It takes `position: sticky`, a `top` equal to the page's one [scroll offset](DESIGN.md#navigation) (the `html { scroll-padding-top }` length: any sticky bar plus `--space-4`, or `--space-4` alone), and `align-self: start` in its grid or flex row, so the row does not stretch it to the column's height. Its `max-height` is the window height (`100dvh`, as the rail uses) less its `top` and `--space-4`, and it is a column flex layout: its heading stays put, and its list scrolls on its own (`overflow-y: auto`, `overscroll-behavior: contain`) when it does not fit. It keeps the current row in view as the [section rail](#section-rail) does: when the location changes, it scrolls only its own list, never the page, to centre the current row if it is out of view. It leaves the list alone while the pointer is over it or focus is inside it, and centres the current row again when they leave. Its rows, pip, and states do not change. When the frame is too narrow for the page rail, the reading column, and the contents list side by side, the list leaves its column: a container query on the docs frame, not a viewport breakpoint, moves it to a closed disclosure right before `main`. It is not sticky there, so the page keeps its one scroll offset. Its summary is the no-JavaScript summary below, and with JavaScript it reads "On this page: <current section>". Its rows, pip, and states do not change. `guide.html` moves it below a 66rem frame: two `--sidebar-width` columns, two `--space-8` gaps, and a reading column of about 34rem. At `max-width: 800px`, where the layout becomes one column, the phone trigger takes its place, as the next part says.
- **Phone triggers.** One labelled trigger opens a navigation drawer: a secondary button at least `--control-touch` tall, with `--space-2` block padding so a label that wraps grows it, and a three-line menu glyph (14×10, 1.5px lines) `--space-3` before the label. The label names the list and its current row, such as "Components: By purpose" for a [section rail](#section-rail) or "On this page: Install" for a docs page's contents, and follows the current section as the page scrolls. The trigger sits at the start, below the site header, and its drawer opens from the left. It shows the page's contents and does not act, so it takes the field corner (`--radius-field`), at rest and pressed. With JavaScript a page has one trigger: no icon-only Find or Menu button beside it. A page with both a page rail and a contents list keeps that one trigger, labelled for the rail and its current page, such as "Documentation: Write a guide". Its drawer holds the two lists as two named navigations: "On this page" first, with its pip, then a `--color-border-subtle` rule and the page rail, with its fill. While Find has a query, the contents list hides. The drawer opens with the current section in view. Without JavaScript the trigger is not there, and each list is its own closed disclosure in place: the page rail first, then the contents list. Without JavaScript the list opens in place, so the trigger is a `<details>` summary with the secondary button classes and a chevron after the label. It takes the same field corner. Only the chevron is local.
- **Horizontal strip.** A row of 6 links or fewer; beyond that, use a drawer. It uses these rows and states unchanged: the current page takes the current-page fill, and a location keeps its pip. It scrolls sideways with 2px padding, and a clipped edge fades over 24px, as [tabs](#tabs) do. An edge with 12px or less hidden does not fade. A focused row scrolls into view clear of the fades (`scroll-padding-inline: 24px`), and the strip shows no scrollbar (`scrollbar-width: none`), because the fade shows the overflow. Becoming current changes no row's width: each link carries its label in `data-label`, and a hidden copy of it at the current row's medium weight (`::after`, with empty alternative text and `margin-top: -1lh`, so it shares the label's line) sets the row's width. A strip in a drawer, where labels wrap, drops the copy, and so does a browser without the `lh` unit.
- **Keyboard and screen reader.** Plain links in Tab order. A screen reader names each group by its label and counts its list's items; heading navigation skips the label, because it is not a heading.
- **Motion.** Fill and colour change over `--duration-fast` with `--ease-out`. A contents list beside a column scrolls its list at once, as the rail does.
- **Forced colors.** Fills and shadows drop. The current page (`aria-current="page"`), and a rail's current section, take a 2px `Highlight` border on the leading edge, and their leading padding gives up 2px for it, so the row keeps its width. The location pip keeps its shape with `forced-color-adjust: none` and a `Highlight` fill, so page and location still differ.
- **List selection.** A selected row in a list or table (`aria-selected="true"`) takes the current-page recipe: `--color-nav-current` fill, medium weight, and its primary text in `--color-nav-current-text`, with no accent bar. A [list row](#list-row) whose content is open (`aria-current="true"`) keeps its text in `--color-text` instead, because it can sit on a message's fill. Hover keeps that fill. Rows keep their own radius. Dividers between rows are straight 1px `--color-border-subtle` lines inset by the row's inline padding, drawn on the row, not as a shadow, and hidden next to a filled (hovered or selected) row. Forced colors: the fill and shadow drop, and the selected row takes a 2px `Highlight` border on its leading edge, as the current page does.

## Section rail

Layer: Core.

- **Anatomy.** A named `<aside>`, so the find field and the footer sit in a landmark, with `position: sticky; top: 0`, `height: 100dvh`, and a column flex layout with `--space-3` gaps. An optional [find field](#find-field) sits at the top. Below it, a named `<nav>` holds grouped [navigation list](#navigation-list) rows and scrolls on its own (`overflow-y: auto`, `overscroll-behavior: contain`). An optional footer for rail settings, such as the single-key shortcut switch, sits last, above a `--color-border-subtle` rule. The element that draws a divider never scrolls. The rail's rows follow the page order.
- **States.** Rows take the navigation list states. The current section keeps `aria-current="location"` but takes the current-page look: `--color-nav-current` fill and `--color-nav-current-text` in medium weight, with no pip. When the location changes, the rail scrolls its own list, never the page, to centre the current row if it is out of view. It leaves the list alone while the pointer is over the rail or focus is inside it.
- **Do.** Use a rail for the sections of a long page, or for a site's pages. A site's pages may take a navigation strip of 6 links or fewer instead.
- **Don't.** A rail beside a strip or a contents list that holds the same links. Each level has one list.
- **Levels.** A rail holds one level. When it holds the site's pages, the current page's sections go in a [contents list beside the column](#navigation-list), never in a group of the rail.
- **Name.** A rail that holds a site's pages is named for them, such as "Documentation". A one-page site's rail holds its sections and is named "On this page". On a site whose pages sit in a strip, a page's section rail is named after the page, such as "Components".
- **Tablet and phone.** At `max-width: 800px`, with JavaScript, the rail moves into a [drawer](#drawer) titled with the rail's name, which holds the rail's groups, and the find field, pinned at the top, when the rail has one. The labelled [phone trigger](#navigation-list) below the [site header](#site-header), before the breadcrumb, opens it from the left. Its label is "<rail name>: <current row>": the current section of a section rail, such as "Components: By purpose", or the current page of a rail of pages, such as "Documentation: Write a guide". When the rail holds sections, the header keeps the site's pages and the appearance control, so the drawer does not repeat them. A rail of pages with a contents list shares its drawer with the list, as [Phone triggers](#navigation-list) says. When the rail has Find, `/` opens the drawer with the field focused. A page with no rail shows no trigger. Without JavaScript nothing moves: the trigger stays hidden, and the rail stays in place above `main` with every row shown and the find field hidden. A rail of pages with a contents list is a closed disclosure instead, as [Phone triggers](#navigation-list) says.
- **Keyboard and screen reader.** The trigger has `aria-haspopup="dialog"`, and its visible label is its name. Location changes are not announced; the trigger's label changes without an announcement. The current section follows the [location tracking rule](DESIGN.md#navigation).
- **Motion.** The rail scrolls its list at once. Rows change as in the navigation list.
- **Forced colors.** The current section's fill and shadow drop, and it takes a 2px `Highlight` border on its leading edge, as the current page does.

## Find field

Layer: Core.

- **Anatomy.** An `<input type="search">` in the [field](#text-input-and-textarea) recipe, with a leading 16px search icon in `--color-muted` (32px start padding) and a trailing [keyboard key](#keyboard-key) hint showing `/` (36px end padding). A visually hidden `role="status"` element, named in the field's `aria-describedby`, holds the match count.
- **States.** Rest, focus-visible (field focus), and a query. The key hint hides while the field has focus or a value, when shortcuts are off, and under `(hover: none)`. With no matches, the list shows "No component matches <q>…</q>." in `--text-sm` `--color-muted`, and a text-button Clear.
- **Do.** Use it at the top of a long navigation list, such as a section rail, to filter its rows by name or purpose.
- **Don't.** A find field used as a site-wide search. It matches only the rows of the list it filters.
- **Matching.** It filters the list only, never the page, so deep links and the page order stay stable. Every word of the query must appear in a row's terms: its name, group, purpose, and aliases, held in `data-terms`. Rows that do not match hide, and so do groups with no visible rows. The count is announced after a 500ms pause ("3 matches", "No matches"). A page whose Find also filters its own content, such as a token table, decides which rows stay and announces its own count and noun ("3 tokens", "No tokens").
- **Keyboard and screen reader.** `/` focuses the field and selects its text, under the [single-key shortcut](DESIGN.md#navigation) rules; the field carries `aria-keyshortcuts="/"` while shortcuts are on. Escape clears a value; the next Escape leaves the field, or closes the drawer. Enter goes to the first match and focuses the destination. ArrowDown moves focus to the first match.
- **Motion.** None: rows hide and show at once as the query changes.
- **Forced colors.** As for the search field. The key hint's edge is `CanvasText`.
- **No JavaScript.** The field is `hidden` until the script runs.

## App search

Layer: Core.

- **Anatomy.** One search for every kind of record in an application. It has a trigger on every page and one dialog.
- **Trigger.** On a wide screen, a button that looks like a [search field](#text-input-and-textarea), above the page's content: a 16px magnifier, what it finds, such as "Search projects and people", and a [keyboard key](#keyboard-key) hint, "Ctrl K", or "⌘K" on a Mac. It is at most 24rem wide. At tablet width (`max-width: 800px`) the [app bar](#app-bar)'s one action, a magnifier, takes its place.
- **Dialog.** A [dialog](#dialog) titled "Search", with its top edge 12% of the window's height from the top, so the field stays still while the results change. Its header also holds the field, an `<input type="search">` with a leading magnifier, and a status line in `--text-sm` `--color-muted`. The body holds one list of results and scrolls under them, in a short window too, so the field stays in view. At `max-width: 640px` the dialog sits at the top edge at full width, with its lower corners rounded, and not at the bottom as other dialogs do, so the on-screen keyboard leaves the field and the first results in view.
- **Results.** Each kind has a heading, such as "Projects", in `--text-xs` medium weight and `--color-muted`, above its results. A result is an entity [list row](#list-row) without a status or a chevron: the kind's [icon](DESIGN.md#minimal-by-default), the name, and one detail that tells it from others with a similar name. It is a link to the thing's page. Results come from memory or from an API. While an answer loads, the last results stay in view but do not open. An answer that arrives late, for words no longer in the field, is dropped.
- **States.** The trigger has rest and focus-visible, the focus ring. A result has the list row's hover and focus-visible. The status line says which state the search is in:

  | State | Status line | List |
  | --- | --- | --- |
  | Nothing typed | Empty | None |
  | Loading | "Searching…" | The last results, which do not open |
  | Found | The number: "4 results" | The results |
  | Nothing found | "No results for" and the words | None |
  | Failed | What happened, and a text-button Retry | None |

- **Do.** Use one search for the whole app when it holds more than one kind of record, and search all of them at once. Name in the field what it finds, such as "Search projects, people, and files".
- **Don't.** Actions or commands among the results: they stay on the page of the thing they change. A search for each kind, or a switch in the dialog to pick one. An app search in place of a list's own filter field, or on a single-page catalogue or a small site, where a find field is enough.
- **Keyboard and screen reader.** Ctrl K or ⌘K opens the dialog from any page, also while focus is in a field, but not over another open dialog. While the search is open the keys do nothing, and the browser does not get them. The triggers are buttons named for the search, with `aria-haspopup="dialog"` and `aria-keyshortcuts="Control+K Meta+K"`, and the key hint is `aria-hidden`. Focus starts in the field. ArrowDown and ArrowUp move focus from the field through the results of every kind and back, and stop at each end. Enter in the field opens the first result, and Enter on a result opens that one. While the results load, neither does anything. Keys that an input method uses to compose text are left to it. Escape closes the dialog at once, with words in the field too, and focus returns to where it was before the search opened. After a result opens, focus goes to the new page. Each list is named by its kind, and each link is described by its detail. The status line is `role="status"`, and a failure is `role="alert"`.
- **Motion.** None: as for the dialog. Results change at once.
- **Forced colors.** As for the dialog and the list row. The trigger keeps its edge.

## Breadcrumbs

Layer: Core.

- **Anatomy.** `<nav aria-label="Breadcrumb">` holding an `<ol>` in `--text-sm`, right above the page's h1. Separators are `--color-muted` chevrons, a 6px box (`0.375rem`) with 1.5px top and right borders turned 45°, so they hold no text to read. The labels centre on the cap height like navigation rows, and the chevrons centre on the row. Ancestors are `--color-muted` links with no underline, at least `--control-sm` tall (`--control-touch` at tablet width), with `--radius-inline` corners. The current page is plain text with `aria-current="page"`, in `--color-text` and medium weight. On folio sites the trail is mono (identity).
- **States.** Hover: `--color-text` and an underline. Focus-visible: the focus ring.
- **Do.** Put the trail above the page's h1 on every page below the site's home page, and keep the project switcher in the header.
- **Don't.** A trail in the site header in place of the project switcher: the header changes from page to page, and the path reads as the page title.
- **Placement.** A page-level trail sits on its text, not on its links' boxes: it moves up by half the room the box adds around the line, `calc((1lh - var(--control-sm)) / 2)` (`--control-touch` at tablet width), and takes the same room back below, so the h1 does not move.
- **Phone.** At `max-width: 640px` a trail of two crumbs shows in full. A trail of three or more shows only the parent, as a back link: the parent's name after a chevron that points back, drawn the same way, inside the link.
- **Keyboard and screen reader.** Ancestors are links in Tab order. The current page is text, so it takes no Tab stop.
- **Motion.** None: hover changes the colour and underline at once.
- **Forced colors.** No change: links and text take the system colours.

## Pager

Layer: Core.

- **Anatomy.** `<nav aria-label="…">` at the end of `main`, with two equal columns and a `--space-4` gap, below a `--color-border-subtle` rule with `--space-6` padding. Each link is a block row with `--space-3` `--space-4` padding, `--radius-field` corners, and a transparent 1px border: a `--text-xs` `--color-muted` direction with an arrow ("Previous", "Next"), then a medium `--color-text` title. Links take `rel="prev"` and `rel="next"`. Next sits in the end column, end-aligned, even when it is alone.
- **States.** Hover: `--color-row-hover` fill. Focus-visible: the focus ring. There is no current state.
- **Do.** Use a pager for pages a reader goes through in order, such as a guide's chapters or the skills in one group.
- **Don't.** A pager on pages with no reading order, or one per section on a page with a section rail.
- **Phone.** No change: the two columns stay, so Previous and Next share one row, and a long title wraps inside its column, breaking inside a word when it must.
- **Keyboard and screen reader.** The direction and the title are both inside the link, so it reads as one name, such as "Next Application example".
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`.
- **Forced colors.** Each link's transparent border draws in the system link colour, so both links read as boxes, and the hover fill drops.

## Tabs

Layer: Core.

- **Anatomy.** A `role="tablist"` with no rule below it and a 12px gap below it. In a side panel the list sits in a bar with 4px (`--space-1`) block padding and a line below it. With the list's own padding, the tabs sit 8px from the line, and the panel's content starts 8px (`--space-2`) under it. It scrolls sideways when needed, and a 24px mask fades each clipped edge. Scrolling clips on every side, so the list has 4px (`--space-1`) padding all round: it keeps the selected tab's fill off the frame edge. The padding sits outside the content, as a `calc(-1 * var(--space-1))` inline margin, so the first tab's fill starts on the [text edge](DESIGN.md#shared-edges). Each tab is a borderless button with the [button](#button)'s box: at least `--control-md` tall with 10px inline padding, no block padding, and line height 1, so its label sits centred; `--radius-inline` corners, medium weight, and `--color-muted`. A list on an app screen is `data-size="sm"`, with tabs at least `--control-sm` tall with `--space-2` padding and `--text-sm` labels. At tablet width tabs of every size are at least `--control-touch` tall. The selected tab's fill is a `::before` layer behind the label, inset 0, with the tab's corners; the list sets `isolation: isolate`, so the layer stays inside it.
- **States.** Hover fills `--color-row-hover` and turns the text `--color-text`. The selected tab takes the [navigation row](#navigation-list)'s current-page recipe: the `--color-nav-current` fill, the same size as the hover fill, with no shadow and no underline. Its text is `--color-nav-current-text`: the first of `--color-accent`, `--color-text`, black, and white that reaches 4.5:1 over the tinted fill, both on the page and on a surface (composite a translucent fill over each first). Focus-visible is the focus ring, inset because the list scrolls.
- **Do.** Use tabs for panels about one object, such as a monitor's Overview and History, when the URL does not change.
- **Don't.** Links with `role="tab"`, or one set that mixes pages and panels. Pages take a navigation strip.
- **Motion.** Hover fades over `--duration-fast` with `--ease-out`. When the reader changes the tab, the fill glides from the old tab to the new one as the [segmented control](#segmented-control)'s thumb does: start the new fill's left and right edges where the old fill was, then animate each edge home with the `glide-left` and `glide-right` keyframes and CSS `ease`, the leading edge over 260ms and the trailing edge over 300ms. Labels cross-fade their colour over 260ms. An interrupted glide starts from the fill's current position. There is no glide on first render or under reduced motion, where the fill moves at once.
- **Keyboard and screen reader.** Roving `tabindex`: arrow keys move between tabs, Home and End go to the ends, and focus selects the tab. Each tab has `aria-controls` and `aria-selected`; each panel has `role="tabpanel"`. Without JavaScript, show every panel under its own heading. Apply the tab roles and hide the headings and unselected panels only when the script enhances the markup.
- **Forced colors.** The fill layer is removed (`content: none`), so the selected tab takes a 2px `Highlight` border, and its inline padding shrinks by 2px to keep its size.

## Skip link

Layer: Core.

- **Anatomy.** The first focusable element on the page, linking to `main` (`id="main"`) and named "Skip to content". It sits above the page until it takes focus, then shows at the top left as a floating layer: `--color-surface-floating`, a 1px `--color-floating-edge` border, `--radius-field`, `--shadow-floating`, `--space-2` `--space-3` padding, and the focus ring. It takes the field corner, not the panel corner of other floating layers, because it is a one-line control that is not an action.
- **States.** Hidden above the page at rest, and shown at the top left while it has focus.
- **Do.** A "Skip to content" link on every page with a header or rail before `main`; the first Tab shows it.
- **Don't.** Hiding it with `display: none`, which also takes it out of the Tab order.
- **Second link.** When a [section rail](#section-rail) comes before `main` and holds more than about 20 rows, a second link, "Skip to contents", follows the first and moves focus to the rail's list. It is hidden at tablet width, where the rail sits in the drawer.
- **Keyboard and screen reader.** Activating a skip link moves focus to its target, which takes `tabindex="-1"` at that moment.
- **Motion.** None: it appears at once when it takes focus.
- **Forced colors.** The shadow drops, and the transparent border draws in the system link colour.

## Keyboard key

Layer: Core.

- **Anatomy.** A `<kbd>`: `--font-mono` `--text-xs` medium in `--color-muted`, on a `--color-surface` fill with a 1px `--color-border` edge and `--radius-mark` corners, 20px tall, at least 20px wide, with 5px inline padding and no shadow.
- **States.** None: a key is static text.
- **Do.** A key or shortcut in running text or shortcut docs, one key per `<kbd>`.
- **Don't.** A key style for code or button names. Code takes `<code>`; a button's name is plain text.
- **Keyboard and screen reader.** A `<kbd>` reads as its text. The [find field](#find-field)'s hint is `aria-hidden`, because the field carries `aria-keyshortcuts`.
- **Motion.** None: a key is static.
- **Forced colors.** The edge is `CanvasText`.

## App sidebar

Layer: Core.

- **Anatomy.** An application's pages on a wide screen, at the leading edge and the window's full height, `--sidebar-width` wide or up to 256px. It sits on a fill one step from the page's and has no divider. In order: an identity row with the collapse button when the sidebar folds, the app's name in semibold, and at most two icon-only [quiet actions](#quiet-action), such as notifications; a [navigation list](#navigation-list) that takes the room left and scrolls on its own; and an [account trigger](#account-panel) above a 1px `--color-border-subtle` rule. Each top-level row leads with a 16px outline icon in the row's own colour, `--space-3` before its name. The collapse button, the icons, and the 24px avatar share one centre line, and the app's name, the page names, and the reader's own name start on another ([shared edges](DESIGN.md#shared-edges)). The identity row's middle is level with the page's first row. The sidebar recedes: only the current page has a fill, and only what waits for the reader has a count.
- **Collapse.** When every row has an icon, a button named "Collapse sidebar" folds the sidebar to a 56px rail, and the page takes the room. The rail keeps the button, the actions, the rows' icons, the current page's fill, and the avatar. The button and the rows' icons keep their distance from the window's edge, and the button stays under the pointer, so a second click undoes the first. The other actions stack under the button, in boxes as tall and as far apart as the rows, and the first row starts `--space-6` below them, as a new group does. A row's name shows in a tooltip beside it, on hover and on focus. Group labels leave a gap. A find field goes, because it has no room. The browser remembers the choice. A sidebar with a row that has no icon does not fold, and that includes one with [child rows](#navigation-list).
- **States.** Open or folded. Rows take the [navigation list](#navigation-list) states, and the buttons take the quiet action's.
- **Do.** List every page a reader goes to often, each with an icon and a noun of one or two words, and put the page where they start new work first.
- **Don't.** Records in the sidebar, such as clients, projects, or conversations. They grow without end and push the pages down, so give them a page with a table and link to it. A chat app's channels are its places, so they may stay.
- **Tablet and phone.** At `max-width: 800px` the sidebar moves into a [drawer](#drawer) under the [app bar](#app-bar), always with its names, and has no collapse button there.
- **Keyboard and screen reader.** The rows are a `<nav>` named "Main". The collapse button comes first and keeps focus when it is used, and its name says what it does next: "Collapse sidebar" or "Expand sidebar". A folded row keeps its label in the link, visually hidden, so its name and the group's name are the same as before.
- **Motion.** The width changes over 200ms, and at once under reduced motion.
- **Forced colors.** The fills drop, and the current page takes the navigation list's 2px `Highlight` edge, in the rail too.

## App bar

Layer: Core.

- **Anatomy.** An application screen's one top line at tablet width (`max-width: 800px`), in place of the sidebar, which moves into a [drawer](#drawer): at least 48px tall (`3rem`), with `0.125rem` `--space-2` padding, a 1px `--color-border-subtle` rule below it, and its parts `--space-1` apart. In order: Menu, the current view's name as the screen's heading, and an optional action such as [Search](#app-search). The bar text may instead be the app's identity, as text that is not a heading, when each page renders its own `<h1>` below the bar; it takes the same type. The heading takes the room left, in `--text-md` semibold, and ends in an ellipsis. Menu and the action are icon-only [quiet actions](#quiet-action), `--control-touch` square, in `--color-muted`, each with a 16px SVG icon. Their focus ring is inset, because the action nearly fills the bar's height. Menu opens the navigation drawer from the leading edge; the drawer's backdrop dims the page. The bar shows at `@media (width <= 800px)`, and wider screens hide it at `@media (width > 800px)` and show the sidebar: complementary range queries, so no fractional width, as a zoomed page can have, falls between them.
- **States.** None: the bar is static. Its quiet actions take their own states, and Menu shows whether the drawer is open through `aria-expanded`.
- **Do.** Name the heading for the view on screen, such as "Needs you" or a channel's name, so the bar says where the reader is, and keep one action at the end at most.
- **Don't.** Lists that scroll sideways in place of the drawer, a second row of tabs in the bar, or more than one action after the heading. A docs page uses the navigation list's labelled phone trigger, not this bar; only a component library's own documentation may use the bar, to demonstrate the application frame.
- **Keyboard and screen reader.** Menu is a `<button>` named "Menu", with `aria-expanded`, and with `aria-controls` naming the drawer only while the drawer is rendered: a closed drawer that leaves the DOM would leave it naming nothing. The drawer follows the [drawer](#drawer)'s focus rules, and closing it returns focus to Menu. The heading is the screen's `<h1>`; identity text in its place is not a heading, and the page's own `<h1>` follows the bar. The action has an `aria-label`, such as "Search". The bar takes no landmark of its own.
- **Motion.** None: the bar is static; the drawer slides as its section says.
- **Forced colors.** The rule draws in the system colour, and the quiet actions' transparent borders draw as system edges.

## Message row

Layer: Core.

- **Anatomy.** One message in a list (`<ol>`) of messages that several people or agents share, as a flat row with no bubble or card. One person's conversation with an assistant takes the [assistant conversation](#assistant-conversation) layout instead. A grid of a 32px avatar column (`2rem`) and the body, with a `--space-3` gap, `0.375rem` `--space-2` padding, and `--radius-inline` corners. The avatar is 32px square with `--radius-inline` corners, a `--color-surface-muted` fill, and the author's initials in `--font-mono` `--text-xs` semibold `--color-muted`; it is `aria-hidden`, because the name follows it. The header line holds the author in semibold (an agent's name in `--font-mono` `--text-sm`), the Agent mark on an agent's message, an optional status, then the time in a `<time>` element, `--text-xs` `--color-muted`. The Agent mark is a neutral [badge](#badge) that reads "Agent"; the person's own messages carry no mark, so the mark sets agents apart where people and agents both post. Where every author but the reader is an agent, as on a board the reader shares only with agents, the mark is left out: the mono name already sets them apart. It goes in the header line of a group's first message; continuation rows carry no header, so the group's one mark covers them. On the selected row it takes the `--color-surface-raised` fill, because in light the selected tint nearly matches the neutral badge's. The status slot holds one status at most, in one of two tones:
  - **Blocked on you:** a `--text-xs` semibold tag in `--color-text`, led by a 6px `--color-warning` dot `--space-1` before it, the tone of the thread's Blocked badge, on a question that stops the work until the reader answers. A question that does not block carries no tag: the list it sits in, such as Needs you, or the thread's Needs you badge, already says it waits. The status colour goes on the dot, not the words, as for every status outside a badge.
  - **Resolution:** a `--text-xs` note in `--color-muted`, on the post that resolves a thread: "Resolved the thread", led by a 14px check icon in `--color-success` 4px (`--space-1`) before it, or "Dropped the thread", with no icon. The row's author is who resolved it. A resolution posted from a button has no body. Where a resolved thread shows only its root, as in a list of resolved threads, the root's note names the resolver instead: "Resolved by desktop-claude" or "Dropped by desktop-claude", because the root's author is who started the thread. The [body](#message-body) follows, at most `--measure` wide, with `--space-2` between its blocks. A new group starts `--space-2` below the row before it. The row holds a [hover toolbar](#hover-toolbar) at its top right.
- **States.** Rest; hover, which tints the row `--color-row-hover` at 55% over transparent and shows its [hover toolbar](#hover-toolbar); focus within, which shows the toolbar as hover does; at tablet width, only keyboard focus within, which shows the toolbar below the body; and selected, the message whose thread is open (`aria-current="true"`), with the `--color-nav-current` fill, kept under hover.
- **Do.** Put the author and the time on every message that starts a group, mark the first message of each agent's group with the Agent badge where people and agents both post, and show the Blocked on you tag only while the question still blocks the work.
- **Don't.** A bubble, a card, or a per-message row of buttons; or a status badge on a message. The row stays flat, its actions live in the hover toolbar, and the thread's state badge lives in the thread panel's header.
- **Keyboard and screen reader.** The list is named for its channel or thread. A long name or URL in a row breaks anywhere (`overflow-wrap: anywhere` on the author and the body), so the page never scrolls sideways. Each row reads as its author, the Agent mark, the status, the time, and the body, in that order. The check icon is `aria-hidden`; the note's words carry it. The row itself takes no Tab stop: its links and its toolbar do.
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`.
- **Forced colors.** The fills drop. The selected row takes a 2px `Highlight` border on its leading edge, as list selection does, and its leading padding gives up 2px for it. The Agent badge draws as an outlined label, as every badge does, and the tag and note take the text colour. The tag's dot opts out of adjustment and draws in `CanvasText`, and the note's check icon takes `CanvasText` too; their words carry them.

## Message group

Layer: Core.

- **Anatomy.** A run of [message rows](#message-row). Consecutive messages by one author within about 5 minutes form a group: the first row shows the avatar, the author, the Agent mark for an agent where the [message row](#message-row) calls for one, and the time, and each later row is a continuation row with no avatar, name, or mark and `0.125rem` top padding; the first row's mark covers the group. A different author, a longer gap, a day divider, or a message with a status starts a new group: a status sits in the header line, which a continuation row lacks, and a resolution names who resolved the thread. A continuation row shows its time in the avatar column while it is hovered or has focus within: `--text-xs`, `--color-muted`, tabular numbers, end-aligned. That time is `aria-hidden`; a visually hidden "author, time" before the body gives a screen reader both on every row. A day divider is a list item between groups: a `--text-xs` medium `--color-muted` label, such as "Today", between two 1px `--color-border-subtle` rules, with `--space-3` above it and `--space-1` below.
- **States.** None: a group lays out message rows, which keep their own states.
- **Do.** Group by author and time only, and start a new group after a day divider or at a message with a status, even for the same author.
- **Don't.** A group that spans two authors, or a continuation row that hides its time from a screen reader.
- **Keyboard and screen reader.** Each continuation row reads as "author, time", then its body, from its visually hidden text. A day divider reads as a list item with its label.
- **Motion.** None: the gutter time appears at once with the row's toolbar.
- **Forced colors.** No change: the rules and the text take the system colours.

## Assistant conversation

Layer: Core.

- **Anatomy.** The turns of a conversation between one person and an assistant, in an `<ol class="turns">`, `--space-5` apart. Each turn (`<li class="turn">`) holds the parts of a [message row](#message-row): the avatar, the header line (`.msg-head`) with the author and the time, and the [message body](#message-body).
  - **A reply**, from the assistant or anyone else, runs flat: the 32px avatar column, a `--space-3` gap, then the header line and the body, with no fill. The author line follows the message row's rules, the Agent mark included. An assistant with a product name keeps that name in `--font-ui`; only a handle, such as desktop-claude, is mono.
  - **The reader's own turn** (`.turn.own`) has no avatar and sits at the end, with at least 15% of the width free at its start. Its time sits above a bubble: the body on a `--color-surface-muted` fill, with a transparent 1px border, `--radius-panel` corners, and `--space-2` `--space-3` padding. The bubble is as wide as its text, up to `--measure`. Its author, "You", is in the markup as every author is, and the CSS shows it only to a screen reader, because the place and the bubble already say it.
  - **Actions** (`.turn-actions`), optional: a row under the body for what the reader can do with that turn, such as Copy. It holds icon-only [quiet actions](#quiet-action), `--control-sm` square, `--space-1` apart, `--space-1` below the body, with the first icon in line with a reply's text, and the row's end at the end of the reader's own bubble. The row always takes its place, so nothing moves when it shows. Between turns it reaches `--space-4` into the gap.
- **When to use it.** Use this layout when one person asks and an assistant answers, a colleague who joins now and then included. Use [message rows](#message-row) for a channel or a thread that several people or agents share: there, no author is the main one, and a list of flat rows is quicker to scan.
- **States.** A turn is static text, with no fill under a pointer. Its actions show on hover over the turn and on focus in the row. Where the main pointer cannot hover, as on a phone, they always show. The links, [link cards](#link-card), and disclosures inside a turn keep their own states. After Copy, its icon is a check for 1.5 seconds.
- **Do.** Put the name and the time on every reply, and "You" as the author of each of the reader's own turns, so a screen reader hears who speaks.
- **Don't.** A bubble around a reply, the accent as the bubble's fill, or a bubble in a thread between several people. Actions on a turn that is still being written.
- **Keyboard and screen reader.** The list is named for the conversation, such as "Conversation with Assistant". Each turn reads as its author, its time, then its body, in that order, the reader's own turns included. The avatar is `aria-hidden`. A turn takes no Tab stop; its links and its actions do. Each action is a button of its own, named for what it does, such as "Copy message", and the host announces the result, such as "Copied.", in a polite live region. The list is not a live region, because a reply that arrives word by word would be read again and again; the host says "Assistant replied" once in a polite live region when the reply is complete.
- **Motion.** A turn appears at once. Its actions fade in over `--duration-fast`.
- **Forced colors.** The bubble's fill drops, its transparent border draws as the system edge, and "You" shows before the time.

## Message body

Layer: Core.

- **Anatomy.** The text of a [message row](#message-row) or a [turn](#assistant-conversation), at most `--measure` wide, rendered from the Markdown its author wrote. The host stores the exact text and renders it with no raw HTML and no images, and drops `javascript:` and `data:` links. Blocks sit `--space-2` apart, and `--space-1` apart inside a list item or a quote. It draws:
  - **Paragraphs** in the row's text type, with **strong** text semibold.
  - **Headings** at body size, `--text-md` semibold, so a `#` never reads as a page title.
  - **Lists**, bulleted (discs, then circles in a nested list) and numbered (decimal), with `1.25rem` start padding and `0.125rem` between items. A **task list** item puts its checkbox, the item's first child or its first paragraph's, in the marker's place: a 14px box drawn as the [checkbox](#checkbox-and-radio) is, a 1px `--color-border` edge and `--radius-mark` corners, filled `--color-accent` with a check when checked. It is disabled but drawn at full strength, because it is a mark the reader reads, not a control.
  - **Links** in `--color-link`, underlined wherever they sit.
  - **Inline code** in `--font-mono` `--text-code` `--color-code-text`, on a `--color-code` fill with `0.0625rem` `0.25rem` padding and `--radius-mark` corners.
  - **Code blocks** on the same fill, with `--space-2` `--space-3` padding, a transparent 1px border, `--radius-panel` corners, as the tool-call disclosure's detail box has, and `--leading-tight`. Long lines wrap rather than scroll.
  - **Quotes** with `--space-3` start padding and a 2px `--color-border` rule at the start, in `--color-muted`.
  - **Tables** in `--text-sm`, with `--space-1` `--space-2` cell padding and 1px `--color-border-subtle` cell edges; header cells are semibold. Cells wrap first. The host wraps each table in a `<div class="table-scroll">`, which scrolls a table still wider than the body inside itself, so the page never scrolls sideways.
  - **Rules** as one 1px `--color-border-subtle` line.
- **States.** None: the body is static text. Its links take the link's own states.
- **Do.** Render what the author wrote, with its marks gone and the text unchanged, and keep the stored text byte for byte.
- **Don't.** Raw HTML, images, or a page-size heading in a message; or a code block that scrolls the page sideways.
- **Keyboard and screen reader.** The body keeps Markdown's semantics: real lists, headings, `<code>`, `<blockquote>`, and tables with `<th>` header cells. A heading's level comes from the Markdown, so a host may lower every level by the page's own depth. Links are Tab stops. A table's wrapper is a named region (`role="region"`, an `aria-label` such as "Table" or the table's caption, and `tabindex="0"`), so a keyboard can scroll a wide table. A task list's checkboxes are disabled, so they take no Tab stop; each takes its item's text as its name (`aria-label`), so it reads as that item, checked or not checked. A code block needs no Tab stop, because it never scrolls.
- **Motion.** None: the body is static.
- **Forced colors.** The code fills drop: inline code keeps its mono type, and a code block's transparent border draws as the system edge. Links, rules, and cell edges take the system colours. A task box's edge is `CanvasText`; a checked box opts out of adjustment and fills `Highlight` with a `HighlightText` check.

## Answer actions

Layer: Core.

- **Anatomy.** The answers under a question in a list of questions that wait for the reader, such as Needs you: a row (`.answers`) of two secondary `sm` [buttons](#button), Yes and No, `--space-2` apart, then a Reply link to the question's thread, in `--text-sm`, `--space-1` further on. The row sits in the question's [message body](#message-body), `--space-2` below its text. Yes and No post that word as the reader's reply; Reply opens the thread for anything longer. Below the questions, the ones the reader has answered fold into one disclosure (`<details class="answered">`), closed by default, whose summary is a [tool-call disclosure](#tool-call-disclosure)'s summary line, such as "You answered 2 · waiting for the agents", `--space-2` below the list. Open, it shows the reader's answers as message rows, each with its channel and "waiting for the agent".
- **States.** Open; sending, while the post is written: the tapped button is busy and the other one disabled, so a second tap sends nothing; and offline: both buttons disabled, with Reply still there, because reading a thread needs no connection. The answered summary takes the tool-call disclosure's hover and focus-visible states, and at tablet width it is at least `--control-touch` tall, a touch target like the buttons above it.
- **Do.** Offer Yes and No only on a question that a yes or a no answers, and keep Reply on every question.
- **Don't.** A primary button among the answers, a third quick answer, or answers on a message that asks nothing. Answers in the hover toolbar, which never shows on touch.
- **Keyboard and screen reader.** Yes and No are buttons whose names say what they answer when the list holds more than one question, such as `aria-label="Yes: add the sandbox exception"`; Reply is a link with the same kind of name. Once an answer posts, the question leaves the list and the reader's answer appears in the answered disclosure; focus moves to the next question's Yes, or to the summary after the last, and a polite live region says "Answered". A refused post keeps the question, returns focus to the tapped button, and says why in an [alert](#alert).
- **Motion.** None: the answers are static, and the disclosure opens at once.
- **Forced colors.** As for the button and the tool-call disclosure: the buttons keep their system edges, and the summary's hover fill drops.

## Hover toolbar

Layer: Core.

- **Anatomy.** A floating strip at the top right of a [message row](#message-row), `-0.875rem` from the row's top and `--space-2` from its end, so it overlaps the row above. It is a floating layer: `--color-surface-floating`, a 1px `--color-floating-edge` border, and `--shadow-floating`, with `--radius-control`, because it is one control high and the panel corner would make it a pill, and `calc(var(--space-1) - 1px)` padding, so its buttons sit 4px inside its outer edge, and a 2px gap between them. It holds icon-only [quiet actions](#quiet-action), 24px square (`1.5rem`), in `--color-muted`, with `calc(var(--radius-control) - var(--space-1))` corners, concentric with the strip: Reply in thread, Copy link, and an [overflow menu](#overflow-menu) trigger, More, for the rest. Each holds an SVG icon.
- **States.** Hidden at rest; shown while its row is hovered or has focus within. At tablet width only keyboard focus within the row (`:focus-visible`) shows it. A tap never shows it, and a touch screen wider than that never does. Its buttons take the quiet action's hover, press, and focus-visible states, with the ring inset because the strip is tight.
- **Do.** Keep two or three frequent actions in the strip, Reply in thread first, and put the rest behind More.
- **Don't.** A strip as the only way to reach an action. A tap never shows the strip, so a tap on the message opens its thread, and the thread header's More holds the same actions.
- **Keyboard and screen reader.** `role="toolbar"` named "Message actions", with one Tab stop: Left and Right Arrow move between its buttons and Home and End go to the ends (a roving `tabindex`), and Tab leaves it. Focus on any button shows the strip. Each button has an `aria-label`, such as "Reply in thread". More follows the overflow menu pattern.
- **Motion.** None: the strip appears at once, so it is ready under the pointer.
- **Forced colors.** The shadow drops and the transparent border draws as the system edge, so the strip keeps its outline.
- **Touch.** At tablet width (`max-width: 800px`) the hidden strip stays in the Tab order and lets taps through to the message. Keyboard focus in the row places it in the flow, `--space-2` below the body and aligned with it, so it covers no text. Its buttons are `--control-touch` square, and they wrap when large text leaves too little room.

## Thread panel

Layer: Core.

- **Anatomy.** A side pane beside the message list, with a 1px `--color-border-subtle` edge at its start. The [side panel](#side-panel) shares its edge, handle, header, and scrolling body. A header at least 44px tall (`--control-touch`), with a `--color-border-subtle` rule below it, holds the title ("Thread") in semibold, the channel in `--text-sm` `--color-muted`, cut short with an ellipsis when the pane is narrow, the thread's state badge, a secondary `sm` [button](#button), Resolve, while the thread is open, and an [overflow menu](#overflow-menu) trigger, More, at the end, `--space-2` apart. The state badge marks the exceptions; an open thread that waits for no one has none:

  | Thread | Badge |
  | --- | --- |
  | Open, with a question that waits for the reader | Info: "Needs you" |
  | Blocked: an agent's question stops the work until the reader answers | Warning: "Blocked" |
  | Resolved as done | Success: "Done" |
  | Resolved as dropped | Neutral: "Dropped" |

  Blocked is the stronger form of Needs you, so a thread shows one of the two, never both. A blocking question's message carries the Blocked on you tag, whose dot takes the Blocked badge's warning tone; a question that does not block carries no tag. A resolved thread has no Resolve button. Its last reply is the resolving post, a [message row](#message-row) whose author is who resolved it and whose status says how, and its composer's hint says that a reply reopens it. The body scrolls: the root message with its facts and actions, a reply-count rule (a `--text-xs` `--color-muted` label such as "3 replies", then a `--color-border-subtle` rule to the end), and the replies as [message rows](#message-row). A [composer](#composer) sits at the bottom. The pane's start edge is a resize handle: a 6px hit area (`0.375rem`) centred on the edge, with `cursor: col-resize`. The pane is 26rem wide by default, and from 20rem to 40rem as the reader resizes it, and never so wide that the channel beside it drops below 16rem; the separator reports that limit as its maximum.
- **States.** Open or closed. The thread's own state (open, needs you, blocked, done, or dropped) is content, shown by the badge, not an interactive state. Resolve takes the button's own states while the post is written. The resize handle takes an `--color-accent` tint at 40% while hovered, and the tint with an inset focus ring at focus-visible.
- **Do.** Open a thread beside its channel, so the reader keeps the channel in view, and mark its root message as selected in the list. Keep Resolve beside the state it changes, in the header.
- **Don't.** A thread in a dialog, or a second pane beside the first. One thread is open at a time. A Reopen button: a reply reopens a resolved thread.
- **Keyboard and screen reader.** The pane is a complementary landmark (`<aside>`) named by its title. The handle is a focusable separator (`role="separator"`, `aria-orientation="vertical"`, `tabindex="0"`) named "Resize thread panel", with `aria-controls` naming the pane and `aria-valuenow`, `aria-valuemin`, and `aria-valuemax` in rem. Left Arrow widens the pane by 1rem and Right Arrow narrows it; a drag sets the width directly. Opening a thread moves focus to the pane's heading, and closing it returns focus to the action that opened it. Resolve removes itself, so once the thread is resolved focus moves to the pane's heading, and a polite live region says "Thread resolved". A refused resolve keeps the thread's state, returns focus to Resolve, and says why in an [alert](#alert) at the top of the body.
- **Motion.** None: the pane opens at once, and a resize follows the pointer or the arrow keys at once.
- **Forced colors.** The pane's edge and the header rule draw in the system colour. The handle's tint drops, so its focus ring shows the focus. The state badge draws as an outlined label; its words carry the state.
- **Tablet and phone.** At `max-width: 800px` the pane takes the full width below the message list, with its edge on top, and the handle is hidden. The header wraps into two rows with `--space-1` between them and `--space-2` above and below: the title takes the first row whole, so the channel name keeps its room, and the state badge, Resolve, and More take the second, the badge at the start and the actions at the end. The padding keeps each 44px control's focus ring clear of the header's rule.

## Side panel

Layer: Core.

- **Anatomy.** A pane beside the page that shows one file or record while the page stays in use; a [slideout](#slideout) blocks the page at every width. It shares the [thread panel](#thread-panel)'s recipe: the 1px `--color-border-subtle` start edge, the resize handle (`.pane-resize`), a header (`.pane-head`), and a body that scrolls (`.pane-body`). The header holds, in order, the title and one line of detail (`.pane-title`: a heading in `--text-md` semibold, then a `<p>` in `--text-sm` `--color-muted`) and the actions (`.pane-actions`): up to two secondary `sm` [buttons](#button), such as Download, then Close, an icon-only [quiet action](#quiet-action) `--control-sm` square, `--space-2` apart. A long name wraps. The actions sit beside the title, or together under it when it would be narrower than 12rem. The body has `--space-4` padding. The panel's fill is `--color-bg`, the page's own.
- **Docked.** The page and the panel are the two children of a `.side-panel-frame`. The panel is a column at the frame's end, as tall as the window. In a document, the window scrolls the page and the panel stays in view. In an application, the frame has `data-scroll="panes"`, and the page scrolls beside the panel instead ([Layout and spacing](DESIGN.md#layout-and-spacing)). The panel is 34rem wide by default, and from 22rem to 60rem as the reader resizes it, and never so wide that the page drops below 24rem. The host sets the width as `--pane-width` on the frame or the panel. The page takes the width the panel leaves. On close the host removes the panel, or sets `hidden` on it, and the page has the full width again with nothing to reset.
- **Modal.** Where the frame is narrower than 46rem, which is the narrowest page and panel together, and always at tablet width (`max-width: 800px`), the panel is a modal dialog that covers the page, with no edge and no handle. The host makes that choice in script, because a dialog also needs its role and its focus trap: it renders the same header and body in a `<dialog>` opened with `showModal()`, or in its library's dialog, with `aria-modal="true"`. That attribute alone gives the panel its modal form, so its look follows its role. The page behind does not scroll, as behind a [drawer](#drawer): the CSS locks the root while a native `<dialog>` is open. A library's dialog must bring its own lock: the page does not scroll by wheel, touch, or key from anywhere in the panel, keeps its place, and scrolls again on close. A resize that crosses the limit moves an open panel to the other form, with its content and its focus.
- **States.** Closed or open, docked or modal. The handle shows a grip at rest, 4px by 2rem in `--color-muted`, centred on the edge, and takes the thread panel's states: an `--color-accent` tint at 40% on hover, and the tint with an inset focus ring at focus-visible.
- **Do.** Open one file or record at a time from its link card or list row, and mark that card or row as current. A second one replaces the panel's content.
- **Don't.** A thread, filters, or settings in the side panel, or a side panel beside an open thread panel. A thread has its own panel, and filters and settings go in a slideout.
- **Keyboard and screen reader.** Docked, the panel is a complementary landmark (`<aside>`) named by its title; modal, it is a dialog with the same name. Opening it, or replacing its content, moves focus to the title (`tabindex="-1"`). Escape closes it from anywhere inside it, unless an open menu inside takes the key first; Escape in the page beside it does nothing to it. Close and Escape return focus to the card or row that opened the content, scrolled into view if a resize moved it out, or, if that opener is gone, to the page's heading. Close has an `aria-label`, such as "Close preview". The handle follows the thread panel's: a focusable `role="separator"` named for the panel, with `aria-orientation="vertical"`, `aria-controls`, and its value and limits in rem; Left Arrow widens the panel by 1rem and Right Arrow narrows it, and a drag sets the width directly. A click or a tap on it without a drag steps to the next wider of 22rem, 34rem, and the widest that fits, and from the widest back to 22rem, so a resize never needs a drag. A press that moves the pointer more than 3px is a drag, and the click that ends it does nothing. A body with nothing focusable in it takes `tabindex="0"`, `role="region"`, and the title as its name, so the arrow keys scroll it.
- **Motion.** None: it opens and closes at once, and a resize follows the pointer or the arrow keys at once.
- **Forced colors.** The start edge, the header rule, and the grip draw in the system colour. The handle's tint drops, so its focus ring shows the focus.
- **Touch.** At tablet width the header's actions and Close are `--control-touch` tall.

## Composer

Layer: Core.

- **Anatomy.** A box that holds one auto-growing `<textarea>` and an inline send button, with a one-line hint below it. The box is a field: `--color-field-bg`, a 1px `--color-field-edge` border, `--radius-panel`, and `--shadow-field`, with 5px (`0.3125rem`) padding inside its 1px border, 6px from its outer edge, and `--space-3` at the start. The textarea has no edge, fill, or ring of its own: `field-sizing: content`, at least `--control-sm` tall and at most 10rem before it scrolls, with no resize handle, in `--text-md` with line height 1.45. The send button is an icon-only primary [button](#button) at `sm`: a 28px circle with an arrow pointing up, which sits in the middle of the avatar. The 6px around it keeps the circle clear of the box's corner; a circle is not a nested rectangle, so the concentric rule does not apply. It stays at the bottom of the box as the text grows. The hint is `--text-xs` `--color-muted`, `--space-1` below the box, and says where the message goes, such as "Saved to the board". An error, in the [field wrapper](#field-wrapper)'s error type, sits between the box and the hint. The field is a `<textarea>`, or a formatting field: a plain-text Markdown editor the host supplies, such as CodeMirror 6, which keeps the stored text exactly as typed and draws it with live styling. The formatting field mounts in a `.md-field` element in the textarea's place, at the textarea's size and type: at least `--control-sm` tall, at most 10rem before it scrolls, and `--text-md` `--font-ui` with line height 1.45. Its DOM is the editor's own, `.md-field > .cm-editor > .cm-scroller > .cm-content > .cm-line`, one `.cm-line` per line of text. The host turns on line wrapping (`EditorView.lineWrapping`) and leaves out the drawn selection and cursor (`drawSelection`), so the browser draws its own. It loads the Markdown language as `markdown({ addKeymap: false, pasteURLAsLink: false })`: the Markdown keymap would take Enter to continue a list, so Enter would never send, and a pasted URL would rewrite the selection into a link, even while the field is read-only. Its highlighter maps the Markdown parser's tags to the token classes with `HighlightStyle.define` and `class`: the marks (`processingInstruction`: asterisks, underscores, backticks, list bullets, heading and quote marks, and a link's brackets) to `.mk`, `strong` to `.md-strong`, `emphasis` to `.md-em`, `monospace` to `.md-code`, and `link` and `url` to `.md-link`. A line decoration adds `.md-fence` to each line of a fenced code block. Bold text is semibold, emphasis italic, code `--font-mono` at `--text-code`, and a link `--color-link`. A mark stays in the text, `--color-muted`, upright, and regular, even inside the run it opens. A fence's lines form one well: `--color-code` with `--space-1` inline padding, inside the editor's scroller, which would clip anything outside it, and square, because each line is its own box. The placeholder (`.cm-placeholder`) is `--color-muted`. A formatting composer adds a format row `--space-1` under the box: icon-only [quiet actions](#quiet-action), `--control-sm` square and 2px apart, in `--color-muted` with 16px SVG icons, for Bold, Italic, Code, Code block, List, and Link, then a `--text-xs` "Markdown" hint at its end. The row shows only while the composer is active, which means focus anywhere in the composer or text in the field; the host sets `.is-active` on `.composer` then, so an idle composer stays one line. On a phone an Aa toggle, a quiet action showing "Aa" in `--text-sm` semibold, sits between the field and the send button while the composer is active, and the row shows only while the toggle is open. The toggle is always in the markup; the CSS shows it only at tablet width and below.
- **States.** Rest (empty or typing), focus (the [field focus](#rules-for-every-control) on the box: `--color-accent` edge and `--shadow-field-focus`, no ring), busy (sending: the send button takes the button's busy state, and the textarea is `readonly`, keeping its text and focus without dimming, until the server accepts it, so nothing typed meanwhile is lost when the field clears), replying (an assistant writes its reply: the message already shows as a turn and the field is empty, Send becomes Stop, a filled square in the same circle, and the reader can type the next message, which waits), invalid (refused: `--color-error` edge, `--shadow-field-focus-invalid` while focused, the reason as inline error text, and nothing saved), and disabled (offline: the box takes the disabled field look, the send button its own, and the hint says why). The send button keeps the primary button's own look. The formatting field reads the editor's own markers: focus is `.cm-focused` on `.cm-editor`; busy is the editor's read-only state, which keeps the text and focus, with the format buttons disabled; invalid is `aria-invalid="true"` on `.cm-content`; and disabled is the editor's non-editable state, `contenteditable="false"` on `.cm-content`, which dims the text to 0.58 as the disabled textarea does. The open Aa toggle keeps a 12% `currentColor` tint and `--color-text`.
- **Do.** Name the field for where the message goes, such as "Reply to desktop-claude", and say in the hint what happens after sending.
- **Don't.** A Send label beside the field, a second field for a title, or formatting buttons on an idle composer. Without a toolbar row, an idle composer is one field and one icon.
- **Keyboard and screen reader.** The textarea has a visible or visually hidden `<label>`, and `aria-describedby` names the hint. Enter sends, and Shift+Enter starts a new line. Enter while an input method is composing text belongs to the input method, so it does not send. Text that is empty or only spaces does not send. Once the server accepts a message, the field clears and keeps focus. The send button has `aria-label="Send"`; while it is busy, a second Enter or click does nothing. While an assistant replies, the same button has `aria-label="Stop"`, so focus stays on it as it changes. Enter in the field does nothing then. Enter or Space on Stop itself stops the reply, and the button is busy from then until the reply has stopped. A stopped message goes back into the field, before anything typed since, and focus moves to the field. A refused message keeps the text in the field, sets `aria-invalid="true"`, and names the error with `aria-errormessage`. Offline, the textarea and the button are `disabled`, and the hint gives the reason. The formatting field's `.cm-content` has `role="textbox"` and `aria-multiline="true"` from the editor. A `<label for>` cannot name it, so the host sets `aria-label`, or `aria-labelledby` naming a visible label, and `aria-describedby` for the hint through the editor's content attributes, as it sets `aria-invalid` and `aria-errormessage` on a refused message. The editor turns spellcheck, autocorrect, and autocapitalize off; a message field turns them back on (`spellcheck="true"`, `autocorrect="on"`, `autocapitalize="sentences"`). Enter, Shift+Enter, input-method composition, and blank text behave as in the textarea, and Tab leaves the field, because the host binds no Tab key. Enter does not continue a list; Shift+Enter starts the next line, and the writer types the bullet. The format row is a `role="group"` named "Formatting", and each button is in Tab order with an `aria-label` naming its format. A button wraps the field's selection in its marks, or puts empty marks at the cursor, and leaves focus and the selection in the field: a pointer press does not take focus (the host cancels its `mousedown`), and a keyboard press moves focus back to the field. Ctrl+B and Ctrl+I (Cmd on macOS) apply bold and italic, and the Bold and Italic buttons give those keys in `aria-keyshortcuts`. Every formatting command, from a button or a key, does nothing while the editor is read-only (`view.state.readOnly`), because a change made while sending is lost when the field clears. A dropped file does nothing: the host's own `drop` handler (`EditorView.domEventHandlers` at a higher precedence than the editor's) cancels a drop that carries files, because CodeMirror reads a dropped file later and inserts it even after the field has turned read-only. A drop of text stays with the editor. The composer stays active while focus moves inside it: on `focusout` the host checks `relatedTarget`, so moving from the field to a format button keeps the row. The Aa toggle has `aria-label="Formatting"`, with "Aa" hidden from screen readers, `aria-expanded`, and `aria-controls` naming the row; the host closes it when the composer goes idle. Offline, the editor is not editable, and the format buttons and the toggle are `disabled`.
- **Motion.** None: as for the input, the focus and invalid edges change at once, and the format row shows and hides at once.
- **Forced colors.** As for the search field: the box's edge draws as the system field edge, and a focused composer draws a `Highlight` outline 1px inside its edge, because the inset line drops. The invalid edge relies on its error text. The open Aa toggle loses its tint, so it draws a `Highlight` border. A fence loses its well, and its backtick marks carry it.
- **Touch.** At tablet width (`max-width: 800px`) the textarea is at least `--control-touch` tall and the send button is a 32px circle centred in a `--control-touch` tap area, so it sits level with a line of text. The formatting field is at least `--control-touch` tall too. Formatting waits for the Aa toggle: the toggle and each format button are `--control-touch` squares, the row wraps when the composer is narrower than its six buttons, and the "Markdown" hint hides.

### Toolbar row

- **Anatomy.** A composer whose actions sit in a row inside the box, under the text, for a message that can carry files or records. The row (`.composer-bar`) is the last child of the box. It holds the attach actions at the start, in a `role="group"` named "Attach", and Send at the end, `--space-1` apart. An attach action is a ghost `sm` [button](#button) with a 16px icon and a label, such as "Files", or, where the icon alone is clear, an icon-only [quiet action](#quiet-action), `--control-sm` square. The field takes the full width above the row, with `--space-1` between them, and grows to 10rem as before. The text keeps the one-line composer's `--space-3` start, and the row keeps its 6px from the box's outer edge. The hint and the error text stay below the box. A formatting composer's Aa toggle sits in the row, before Send.
- **When to use it.** Use the row when the composer has an action besides Send. With Send alone, use the one-line composer.
- **States.** The box takes the composer's own states. While a message is sending, Send is busy, the field is `readonly`, and the attach actions are `disabled`, so no file joins a message that has left. When the message or a file is refused, the box takes the `--color-error` edge, the error text names what to change, and every action stays enabled. Offline, the field and every action are `disabled`, and the hint says why.
- **Do.** Name each attach action for what it adds, such as "Files" or "Folder", and say in the hint what happens to what the reader attaches.
- **Don't.** More than three attach actions, a second filled button beside Send, or a row that holds only Send.
- **Keyboard and screen reader.** Tab goes from the field to the attach actions in order, then to Send. The group is not a toolbar, so each action is its own Tab stop. An icon-only action needs an `aria-label`. After a file picker closes, focus returns to the action that opened it. A refused file is named in the error text, which `aria-errormessage` points to, with `aria-invalid="true"` on the field.
- **Motion.** None: the row is always there.
- **Forced colors.** As for the composer. Each action's transparent border draws as the system edge.
- **Touch.** At tablet width (`max-width: 800px`) each action is `--control-touch` tall. At 320px the attach actions wrap among themselves, and Send stays at the end of the last line.

## Tool-call disclosure

Layer: Core.

- **Anatomy.** A `<details>`, collapsed by default, inside a message body. The `<summary>` is one quiet line: a chevron drawn with two 1.5px borders of a 5px box, turned −45° (pointing to the end) and 45° (pointing down) when open, then the summary text in `--text-sm` `--color-muted`, with its key part in `--color-text` medium weight, such as "Handoff note · **PR #31 open**". The summary has `0.125rem` `--space-1` padding, `--radius-inline` corners, and a `--space-1` negative start margin, so its text lines up with the body. The detail box sits `--space-1` below it: `--color-surface` fill, a transparent 1px border, `--radius-panel`, `--space-2` `--space-3` padding, and `--text-sm`.
- **States.** Collapsed by default, and open. The summary takes hover (a `--color-row-hover` fill and `--color-text`) and focus-visible (the focus ring).
- **Do.** Collapse tool output, handoff notes, and logs to one line that says the result, so the conversation reads first.
- **Don't.** A disclosure around the message's own answer or question. The reader must see that without opening anything.
- **Keyboard and screen reader.** A native `<details>`: the summary is a Tab stop, and Enter or Space opens and closes it, announced as expanded or collapsed.
- **Motion.** The chevron turns over `--duration-fast` with `--ease-out`; the box opens at once.
- **Forced colors.** The summary's hover fill drops, and the detail box's transparent border draws as the system edge.

## Link card

Layer: Core.

- **Anatomy.** One file or record in a [message body](#message-body), as a single link (`<a class="link-card">`) drawn as a [panel](#surface-and-card): `--color-surface-raised`, a transparent 1px border, `--radius-panel`, `--shadow-surface`, and `--space-3` padding, at most 26rem wide. It holds three parts and no wrapper: a 16px line icon for its kind in `--color-muted`, centred on the title's first line; then, `--space-3` after it, the title (`.link-card-title`) in medium weight with one line of detail (`.link-card-detail`) under it in `--text-xs` `--color-muted`, such as "Markdown, 4 KB". A long name wraps, anywhere if it must, and so does the detail; neither is cut short. Several files in one message are [list rows](#list-row) instead, each led by the same icon, with the size at the end; a long set shows its first few, then a row that shows the rest in place.
- **States.** Rest; hover, a `--color-row-hover` fill; focus-visible, the focus ring; and current, the card whose content is open in the [side panel](#side-panel) (`aria-current="true"`), with the `--color-nav-current` fill, kept under hover, and its detail in `--color-text`, because `--color-muted` is too faint on that fill inside your own message in dark mode.
- **Do.** Use the file's or the record's own name as the title, and point the link at its own page, so opening it in a new tab works.
- **Don't.** A button, a menu, or a second link in the card, or a card for a link that a sentence can hold. A thumbnail or a lift on hover.
- **Keyboard and screen reader.** One link and one Tab stop, named by its title and detail; the icon is `aria-hidden`. A plain click or Enter may open the side panel instead of the page; a modified click still opens the page in a new tab. The current card is announced as current.
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`.
- **Forced colors.** The fills and the shadow drop, and the transparent border draws as the system edge. The current card takes a 3px `Highlight` border on its leading edge, and its leading padding gives up 2px for it.

## Mention

Layer: Core.

- **Anatomy.** An inline `@name` in running text: a `<span>` with `0 0.1875rem` padding, `--radius-mark` corners, the `--color-nav-current` fill, `--color-nav-current-text`, and medium weight.
- **States.** None: a mention is static text. It is not a link, because it names a profile and delivers nothing.
- **Do.** Write the name as the profile shows it, such as "@desktop-claude", with the `@` in the text.
- **Don't.** A mention that looks different for the reader, or one styled as a link.
- **Keyboard and screen reader.** Plain text that reads as "@desktop-claude"; it takes no Tab stop.
- **Motion.** None: a mention is static.
- **Forced colors.** The fill drops, so the mention reads as plain text; the `@` carries it.

## Task row

Layer: Core.

- **Anatomy.** One task in a `<ul class="task-rows">` that the reader completes and edits in place. The row (`.task-row`) holds two targets side by side, neither over the other: a `<label class="task-check">` around a native checkbox, which completes the task, and a `<button class="task-open">`, which opens it for editing and takes the rest of the row. The checkbox draws as a 22px round mark with a 1.5px `--color-border` edge, so completing a task does not look like picking an option. The button holds the title (`.task-title`, `--text-md`), which wraps, and one muted line (`.task-due`, `--text-xs`, tabular numbers) with the exact day and time, such as "Tomorrow, 9:00 AM". The line sits at the end of the row, and under the title where the list is 30rem wide or less. An overdue line starts with "Overdue" and an `--color-error` icon, in `--color-text`. A row may end with one [overflow menu](#overflow-menu). A note (`.task-note`, `--text-sm`) sits under the row, outside the button, when the task could not be saved: an `--color-error` icon, what happened, and Retry. `tasks.css` draws all of it, and a page loads that file to use it.
- **States.** Rest; hover, which fills the button `--color-row-hover`; checked, with an `--color-accent` mark, an `--color-accent-text` tick, and a muted title struck through; and focus-visible, on the mark or inset on the button. The look of a checked row follows the native checkbox alone.
- **Do.** Use it for a list where the reader ticks things off, such as chores or a shopping list. Save as soon as the box is ticked, and hold the row where it is, ticked, for 1.5 seconds before it leaves, so a slip shows. Unticking it in that time restores it. Each further tick starts the 1.5 seconds again, and the held rows leave together, so no row moves under the next tap. Keep finished tasks one step away, behind a control such as "Show completed".
- **Don't.** A tap on the title that completes the task, or a swipe as the only way to complete or edit one. A task row for a list that only opens items, which is a list row.
- **Saving.** Show the change at once and save behind it. Send the whole task each time, so a later save covers an earlier one that failed. When a save fails, the task stays, with its note and Retry. A task that could not be completed goes back to unticked, in its place.
- **Keyboard and screen reader.** The checkbox and the button are two Tab stops, in that order, then the menu. The checkbox is named for the task, such as "Call the plumber". The button's name adds the verb: visually hidden "Edit" before the title and the due line. When a row leaves with focus in it, focus moves to the next row's checkbox, then the row before it, then the button that shows completed or archived tasks, or the entry field after the last Unarchive; otherwise focus stays where it is. A failed save is announced in a `role="status"` that is already on the page.
- **Motion.** The fill changes over `--duration-fast` with `--ease-out`. The row leaves at once after the hold. The hold is time to notice, not an animation, so reduced motion keeps it.
- **Forced colors.** The checked mark fills `Highlight` with a `HighlightText` tick. The icons take `CanvasText`, and the struck title keeps its line.
- **Touch.** At tablet width (`max-width: 800px`) both targets are at least `--control-touch`, and the mark stays 22px inside its own.

### Row actions

A task row can also take swipes and a context menu. A row opts in with a second class, `<li class="task-row task-swipe">`; a row without it is unchanged. Every action a gesture runs is also in the row's visible More button, so nobody needs the gesture.

- **Anatomy.** The row ends with its [overflow menu](#overflow-menu), then two parts that show only while the row is moved: `<span class="task-swipe-hint" aria-hidden="true">`, a tick with "Complete" or "Reopen", and `<button class="task-archive">`. The row moves 6rem to uncover Archive. Both parts fill `--color-surface-muted` with `--color-text`, take the button corner (`--radius-control`), and sit `--space-1` from the row. Complete fills the space the swipe uncovers, and each label is centred in its part, by its capitals. The moved row clips to the same corner. The menu holds Edit, Complete or Reopen, a separator, and Archive.
- **Swipe right.** Completes the task, or reopens a completed one, when the finger lifts past 35% of the row's width, at most 120px. From there the hint fills `--color-accent`, so letting go holds no surprise. It runs the checkbox's own path: the save, the hold, Retry, and Undo.
- **Swipe left.** Uncovers Archive, and never runs it however far the finger goes. Archive takes its own tap. One row is uncovered at a time. A tap on that row, a press elsewhere, another swipe, or Escape covers it, and none of them edits or completes the task.
- **Context menu.** Right-click opens the row's own menu at the pointer. The context menu key, Shift+F10, and a press of 500ms open it at its More button. Selected text keeps the browser's menu. Closing it returns focus to what opened it.
- **Archive.** It takes a task out of the way, done or not, and deletes nothing. The row leaves at once, the [undo bar](#undo-bar) offers the way back, and Undo returns the task as it was, so a completed one comes back completed. Archived tasks stay behind a control such as "Show archived", with Unarchive. It has no danger colour and asks no question.
- **Don't.** A permanent delete on a swipe. An action that only a gesture reaches. A swipe that a mouse drag starts.
- **Other rows.** A row in a table or a list of records can opt in to the two swipes, not the context menu, where its cells stack, as on a phone. Each action it swipes to is also in the row's visible More menu, or in a list a visible button on the row. A swipe left uncovers one or two of the row's actions as buttons, each taking 6rem of the row's travel with the `--space-1` gap before it included, and as tall as the row, with the button corner (`--radius-control`), with the danger button's colours for a delete. A delete may be there when its own tap opens a question first. A swipe right runs one action that only opens something or can be undone, named on the hint. Nothing swipes where the table has columns, because it scrolls sideways there.
- **Script.** The page's script moves the row: it sets `data-swipe` (`complete` or `archive`), `data-armed`, `.is-swiping` under the finger, and `--task-swipe-x`. The catalogue's live task list has all of it. These parts are easy to miss:
  - Take touch alone, and ignore a start within 24px of the window's edges, which belong to the phone's back swipe, or on the note, More, or Archive.
  - Pick the direction after 10px. A drag up or down is the browser's scroll (`touch-action: pan-y pinch-zoom`). `pointercancel` or a second finger puts the row back. That finger can land on another row or outside the list, so listen on the document, and stop the press timer too. When a row leaves the page during a gesture, end the gesture.
  - Drop the one click that follows a swipe or a long press, or it completes the task again or opens the sheet.
  - Cancel `touchmove` from the first sideways move, in a listener that is not passive. Chrome otherwise takes a quick swipe for a fling and drops the next tap, such as one on Undo.
  - Android sends `contextmenu` for a long press, and iOS does not. Use a timer and the event, and open the menu once.
  - Move no row while a finger, an uncovered Archive, or an open menu is on the list.
- **Motion.** The row follows the finger, and settles over `--duration-fast` with `--ease-out`. Under reduced motion it settles at once.
- **Forced colors.** The hint past its threshold fills `Highlight` with `HighlightText`, and both parts draw their transparent border as a system edge.

## Task entry

Layer: Core.

- **Anatomy.** A `<form class="task-entry">` that adds one task after another. Its first line (`.task-entry-row`) holds a [text input](#text-input-and-textarea) and an Add button. [Due presets](#due-presets) may follow it. The input's label may be visually hidden, because Add beside it says what the field does; a placeholder then shows an example and never replaces the name.
- **States.** None: the field and Add keep the states of their own components. The field is never made read-only or taken off the page while a task saves.
- **Do.** Clear the field and add the row as soon as the reader sends it, and keep the cursor in the field, so the on-screen keyboard stays up for the next one. Enter and Add do the same thing. Put the new row where it moves nothing the reader is looking at.
- **Don't.** Text from a failed save put back over something newer. The failed task stays in the list with its note and Retry.
- **Draft.** Keep unsent text, with its due time, as the reader types, for as long as the tab is open, and put it back after a reload or a visit to another page. Wrap storage in `try`/`catch`. Sending clears it. Saved text never replaces text that is already in the field.
- **Keyboard and screen reader.** Enter adds, except while an input method is composing (`isComposing`, or `keyCode` 229 in Safari), when it only accepts the composition. Set `enterkeyhint="enter"`: "done" tells a phone that it may close the keyboard. Cancel the `mousedown` default on Add and the presets while the field has focus, so a tap does not take it, and focus the field again in the same handler. An empty field adds nothing and keeps the cursor. Each addition is announced, such as "Added Call the plumber", in a `role="status"` that is already on the page.
- **Motion.** None: the field clears and the row appears at once.
- **Forced colors.** The field and the button keep their own rules.

## Due presets

Layer: Core.

- **Anatomy.** A `role="group"` (`.due-presets`), named such as "Due", of `<button aria-pressed>`s in a grid with an `--space-2` gap, as many across as fit at 8.5rem, so two on a phone. Each holds a label in `--text-sm` medium and, under it, the exact day and time it sets in a `<time datetime>`, `--text-xs` `--color-muted`: "Tomorrow" over "Sat, Dec 26, 9:00 AM". `--radius-field` corners, `--color-surface-raised` fill, and a 1px `--color-border-subtle` edge. "No date" comes first and has no time. A date and time field may follow for any other moment; it shows the same value as the presets.
- **Tokens.** Pressed: `--color-nav-current` fill and a transparent edge, with the label and the tick in `--color-nav-current-text` and the time in `--color-text`.
- **States.** Rest, hover (`--color-border` edge), pressed (the accent fill, with a tick), and focus-visible. One preset is pressed at a time, and none when the field holds another moment. Pressing the pressed one again changes nothing.
- **Do.** Offer two or three moments that the reader picks often, and show the exact time of each before it is chosen. Save the moment that was shown. "No date" is the reset: it is always there, and it is pressed again after each task is added.
- **Don't.** A relative word alone, such as "Later", or a preset whose time has passed, which is left out. A second press as a hidden way to clear the choice.
- **Keyboard and screen reader.** Each preset is its own Tab stop; Space and Enter press it. Its name is the label and the time together. Work the moments out when the presets appear, in the reader's own time zone, and again when the page comes back into view, but not while one is chosen.
- **Motion.** The fill and edge change over `--duration-fast` with `--ease-out`.
- **Forced colors.** The pressed preset fills `Highlight` with `HighlightText`, its tick and time included.
- **Touch.** Each preset is at least `--control-touch` tall at every width.

## Undo bar

Layer: Core.

- **Anatomy.** A short sentence and one Undo button in a floating layer (`.undo-bar`): `--color-surface-floating`, a 1px `--color-floating-edge` border, `--radius-panel`, and `--shadow-floating`, up to 26rem wide. It follows the list in the page and sticks `--space-4` above the bottom edge of the window, or above the phone's safe area, so no open task moves when it appears.
- **States.** Shown or hidden. Undo keeps the states of its [button](#button).
- **Do.** Use it after an action that is already saved and can be taken back, such as completing or archiving a task. Name what happened: "Completed Call the plumber", or "Completed 3 tasks" when several left together, and Undo restores them all. Keep it for 10 seconds after the last one, and stop the clock while a pointer or focus is in it or the page is out of view. Give the page a `scroll-padding-bottom` of the bar's own height and offset while it shows, and scroll the row just ticked clear of it, so it never hides that row or a focused one.
- **Don't.** The bar as the only way back: a completed task can also be unticked in the completed list. A question or an error in it, or two bars at once.
- **Clock.** Only a pointer that can hover stops it (`(hover: hover)`), because a touch screen keeps `:hover` on the last element tapped.
- **Keyboard and screen reader.** The bar takes no focus when it appears. It comes right after the list, so Tab reaches it from the last row. A separate visually hidden `role="status"` that is already on the page announces the sentence and that Undo follows the list; the button stays out of it. After Undo, focus moves to the first restored task's checkbox.
- **Motion.** None: it appears and goes at once.
- **Forced colors.** The shadow drops, and the transparent border draws as the system edge.
- **Touch.** Undo grows with its button at tablet width.

## Code block

Layer: Core.

- **Anatomy.** A frame that holds an optional header and the source panel.
  - **Frame.** `--color-surface-raised`, a 1px `--color-border-subtle` border, `--radius-panel`, and `--shadow-surface`. Its padding is `0 var(--space-1) var(--space-1)` under a header, and `var(--space-1)` on every side without one.
  - **Header.** At least 40px and `--text-xs`, on the frame with no fill and no rule below. It holds the title in semibold, the language in muted text, and, at the end, Wrap lines then Copy, 4px (`--space-1`) apart.
  - **Source panel.** The `<pre>`: `--color-code`, a transparent 1px border, and `calc(var(--radius-panel) - var(--space-1))` corners, so its curve is concentric with the frame's. It has `--space-4` padding, scrolls in both directions, is at most 32rem tall, and sets `--font-mono` at `--text-code` with a line height of 1.65. Line numbers are muted and right-aligned. Syntax uses the `--color-syntax-*` tokens.
  - **Compact.** The panel and the Copy button share one row, with no header, and a `--space-1` column gap. The panel fills the row's height, so it sits `--space-1` from the frame and from Copy on every side, and centres its line. Copy centres on the row.
- **Wrap lines.** Every block with a header, and every live example's source, has a Wrap lines toggle before Copy: an icon-only [quiet action](#quiet-action) (`#i-wrap`), 32×32 (`--control-md`) and 44×44 at tablet width, named "Wrap lines", with `aria-pressed` for its state; the name and title never change. It is off by default, so lines keep their shape and the panel scrolls sideways. On, the block takes `data-wrap`: each line's text breaks inside the panel (`white-space: pre-wrap`, `overflow-wrap: anywhere`, so long words and URLs break too), the line number stays on the first visual line, and Copy still copies the original lines. While on it takes `--color-code-text` and the quiet action's 6% open-menu tint; in forced colors a `Highlight` border and icon mark it, at rest and on hover. A compact block holds one line and has no toggle. The state is per block and is not saved.
- **Phone text.** Set `text-size-adjust: 100%` (and `-webkit-text-size-adjust`) on the block, and align each line's items to the baseline, so iOS Safari does not enlarge one line.
- **Copy.** Copies the code text only: no line numbers or prompts, and one line per row joined with newlines. A [quiet action](#quiet-action) at least 32×32 (`--control-md`), and 44×44 at tablet width, with an accessible name. It is `--color-muted` at rest (7.09:1 on the frame in light, 6.63:1 in dark), and `--color-code-text` on hover and while the tick shows, which the script marks with `data-copied`. Announce the result in a polite live region; in the compact variant the success message is visually hidden.
- **Copy feedback.** This applies to every copy action: the code block's Copy, a token's Copy, and Copy link. On success, the icon turns into a plain tick (`#i-tick`) for 1.5s and then turns back. A second click within the 1.5s restarts the wait. The visible label, such as Copy, and the accessible name do not change, and no "Copied" text appears. The polite live region announces "Copied." or the failure. On failure, the icon does not change and the failure shows as before: a token's Copy shows "Copy failed" in place of its icon. Under reduced motion nothing changes, because the swap has no animation.
- **States.** Rest, Wrap lines on, and focus-visible on Copy, on Wrap lines, and on the `<pre>` when it scrolls. Copy takes the quiet action states, shows the tick after a copy, and announces "Copied." or a failure.
- **Do.** Use a code block for source with no live result. When the reader should see the result too, use the variant with a live example.
- **Don't.** The same language label on every block of a page. Put useful setup context above the block instead.
- **Keyboard and screen reader.** The `<pre>` is focusable when it scrolls. With a header, Tab order is Wrap lines, then Copy, then the `<pre>`; a compact block puts the `<pre>` before Copy. The focus rings on Wrap lines, Copy, and the `<pre>` are inset, because the block clips its content. The `<pre>` ring follows the panel's corners.
- **Motion.** None: the block is static, and Copy changes as a quiet action does.
- **Forced colors.** The shadow drops, and the frame's border and the panel's transparent border draw as system edges. Syntax colours take the system text colour, so code reads as plain text.

### With a live example

- **Anatomy.** One frame: a `<figure>` with a 1px `--color-border-subtle` edge, `--radius-panel`, no shadow, and its content clipped to the corners. The stage comes first and holds the live preview, centred, at least 8rem tall, with `--space-8` padding. The code block follows directly below the stage, after one `--color-border-subtle` hairline. There is no header row and no language label. An optional caption follows the frame, as a [figure](#figure) caption does.
- **Tokens.** Frame edge `--color-border-subtle` and corners `--radius-panel`. Stage `--color-bg`. Hairline `--color-border-subtle`.
- **Stage.** The stage sits on the page background, not in a well or a panel. This is a named exception to the container [depth](DESIGN.md#depth) tier: a preview shows each component on the surface it sits on in a page; see [decisions](decisions.md).
- **Source.** Inside the frame the code block has no radius, border, padding, or shadow of its own, and it spans the frame's full width, not `--measure`. It takes `--color-code`, and its panel is flush with no corners, so the source fills the frame below the hairline.
- **Copy.** Icon-only and named "Copy code", in the source's top right corner, after Wrap lines. It comes before the `<pre>` in DOM order, so the reader reaches it before the code.
- **States.** The frame has no states. Components on the stage show their own states.
- **Keyboard and screen reader.** Tab order is the stage's controls, then Wrap lines, then Copy, then the `<pre>`. Name the `<pre>` for its role, for example "Example source", when it scrolls. Focus rings on Wrap lines, Copy, and the `<pre>` are inset, because the frame clips its content.
- **Motion.** None of its own.
- **Responsive.** The frame takes its container's width. The stage stays above the source at every width. On phones the stage padding is `--space-6` by `--space-4`. Wide content scrolls inside the stage or the `<pre>`, never the page.
- **Forced colors.** The frame edge and the hairline draw in the system colour.

## Command plate

Layer: Identity.

- **Anatomy.** The normal [code block](#code-block) for a shell command, with the same frame, source well (`--color-code`), text, syntax, header, Copy action, compact layout, and focus ring in light and dark. Each line starts with a `$ ` prompt in `--color-accent`, drawn with `content: "$ " / ""` and `user-select: none`, so copied and spoken text omit it. `--color-command-bg` and `--color-command-border` remain compatibility aliases for `--color-code` and `--color-border-subtle`; the component uses the normal code block tokens.
- **States.** As for the code block.
- **Do.** Use it for a shell command the reader runs, one command per line.
- **Don't.** A `$` typed into the command. CSS draws the prompt; a typed one is copied with the command.
- **Keyboard and screen reader.** As for the code block.
- **Motion.** None: as for the code block.
- **Forced colors.** As for the code block; the prompt takes the system text colour.
- **Contrast.** Text at least 4.5:1 and the prompt at least 3:1 on `--color-code`, and the header text and Copy at least 4.5:1 on the normal raised frame, for each project hue.

## Terminal capture

Layer: Identity.

- **Anatomy.** A panel whose header holds mono tabs (one for each capture) and a Full size [quiet action](#quiet-action) at the end. The screen is the neutral `--color-terminal` plate, and a mono status-line caption sits below it on `--color-terminal-caption` with `--color-terminal-caption-text`. Full size opens the capture in a [viewer](#viewer).
- **States.** Tabs take the tab states in the capture's palette, and Full size takes the quiet action states.
- **Do.** Use it to show what a command prints, one tab per capture, with the path and branch in the status line.
- **Don't.** A capture for a screenshot of a graphical app. Use a figure.
- **Keyboard and screen reader.** Tabs follow the tabs spec. Full size opens the selected capture in a [viewer](#viewer) named after it, and focus returns to the button when the viewer closes. Without JavaScript the button is hidden. Focus rings are inset, because the panel clips its content. Without JavaScript, every capture is listed under its own heading.
- **Header.** The whole panel, header included, is the `--color-terminal` plate in both page appearances, with a 1px `--color-terminal-border` edge. It scopes its own palette so the tabs read on it: current fill `--color-project-dark` at 20% over transparent, hover `--color-terminal-text` at 4%, selected text, accent, and focus `--color-project-dark`, text `--color-terminal-text`, muted text `--color-terminal-caption-text`, and dividers `--color-terminal-border`. The tab list keeps its 4px block padding, and the Full size control stays centred on the tab row.
- **ANSI output.** Coloured output reads `--color-terminal-ansi-1` to `-15` as text. Black (`--color-terminal-ansi-0`) is a background only, and a blue background reads `--color-terminal-ansi-4-bg`, which is darker than blue text so `--color-terminal-text` reads on it. Dim text reads `--color-terminal-ansi-8`. A site can still set its own palette over these.
- **Contrast.** ANSI colours 1 to 15 reach 4.5:1 on `--color-terminal`, and `--color-terminal-text` reaches 4.5:1 on `--color-terminal-ansi-4-bg`.
- **Motion.** Tabs glide as in the tabs spec; the panel has no motion of its own.
- **Forced colors.** The plate and the caption drop to the system background and text, the edge draws in the system colour, and the tabs follow the tabs rule.

## Site header

Layer: Identity.

- **Anatomy.** A static header at least 64px tall on `--color-bg` with a solid 1px `--color-text` rule below it. At the start is the project switcher: a `<details>` whose summary, a [quiet action](#quiet-action), shows the mono, semibold project name after a `~/` mark in `--color-accent` (drawn by CSS, so it is not read), then a chevron. It keeps the quiet-action tint, but it opens a menu and does not act, so it takes the field corner (`--radius-field`), as a select does. Its menu is a floating layer, with the [select](#select) picker's fill, edge and shadow, listing the shared project registry in the order it defines, as navigation rows with concentric corners (`calc(var(--radius-panel) - var(--space-1))`), with the current project marked `aria-current="page"`. At the end are the site links and the appearance picker: an icon-only segmented control at `lg`. The site links are a [navigation strip](#navigation-list) of rows `--control-md` tall (32px), and `--control-touch` at tablet width. A link to a page inside the site takes `aria-current="page"` on that page, with the current-page recipe.
- **Position.** Every family site, this design system's site included, starts its header with the project switcher. It is the same on every page: never a breadcrumb or a page title, which go above the page's h1 as [breadcrumbs](#breadcrumbs), and the first breadcrumb is the way back to the site's home page. The links sit at the same x on every page, and the current link is as wide as it is on other pages (see the [horizontal strip](#navigation-list)). A header that puts its links right after the switcher, as this design system's site does, is a grid at `min-width: 801px` (`auto minmax(0, 1fr) auto`), so where the links start never depends on the page.
- **States.** The project menu is closed or open; while open, its summary keeps the quiet action's hover tint. Site links take the navigation row states.
- **Do.** Keep the same header and site links, six at most and in one order, on every page of a personal product site.
- **Don't.** The site header on an application screen. An application keeps its own navigation.
- **Phone.** At `max-width: 800px` the header is static, with `--space-2` above, below, and between its rows. The first row holds the switcher at the start and the picker at the end. Where both do not fit, as at 320px, the picker wraps to its own row at the start; the project name never truncates. With three or more links, the links take the next row, as a strip that scrolls with its fades. Where the strip clips a link, at least 16px of that link stays in view under the fade: on the narrowest phones (a strip 340px wide or less, by container query) the strip's rows take 6px (`0.375rem`) side padding. One or two links stay on the first row, beside the picker; at `max-width: 640px` they become plain text links after the switcher, 12px (`--space-3`) apart, and the current link takes `--color-accent` text in medium weight, with no fill. A documentation page hides them at that width, because its [footer](#page-type-and-helpers) carries them. A page with a [section rail](#section-rail) puts the rail's labelled trigger `--space-2` below the header.
- **Keyboard and screen reader.** The summary is named "Project: <name>". Escape closes the menu and returns focus to the summary; moving focus to an element outside it, or a press outside it, closes it. A press on a link inside keeps it open, though Safari does not focus the link.
- **Motion.** The chevron turns 180° while the menu is open, over `--duration-fast` with `--ease-out`. The menu itself opens at once.
- **Forced colors.** The rule below the header takes the system text colour, and the menu and the site links follow the navigation list rules. A current text link on a phone takes an underline instead of the system border.

## Page type and helpers

Layer: Identity.

- **Anatomy.** Type and layout helpers for identity pages: headings, steps, definitions, facts, a command list, and the footer, each below.
- **Headings.** Every page title and section heading uses `--font-ui`, semibold, with no decorative mark before it. On an application page about one thing, its [entity icon](DESIGN.md#work-screens) comes first. Documentation, CLI tool, article, and product page titles use `--text-3xl`; application titles use `--text-2xl` or smaller. On documentation, CLI tool, article, and product pages, a page-level section heading (h2) uses `--text-xl` (a product page may set it larger, up to `--text-3xl`) and has a `--color-border-subtle` rule above the section. Application and inline-visualization section headings use `--text-xl` or smaller, with no rule. A product page or tool home may use a `--text-display` title (`--text-display-sm` on phones).
- **Steps.** An ordered list in which each step hangs from a mono number in `--color-accent` on a ruled leading column, with an h3 title per step.
- **Definitions.** A definition list of terms and short meanings: medium-weight terms and muted meanings in two columns, one column on phones. Flags such as `--all` do not break.
- **Facts.** A mono definition list of short labels and values, such as a repository path. Values wrap anywhere.
- **Command list.** A table of commands (mono) and descriptions (muted), with a Copy [quiet action](#quiet-action) for each row. On phones each row becomes a two-column grid.
- **Footer.** Mono, with an attribution link at the start and project links at the end.
- **States.** None: the helpers are static type. The command list's Copy takes the quiet action states.
- **Do.** Use steps for a sequence the reader follows in order, definitions for terms with short meanings, and facts for short labels and values.
- **Don't.** Mono, or a mark such as `##`, on a heading.
- **Keyboard and screen reader.** Headings keep their outline levels. Steps are an ordered list; definitions and facts are definition lists.
- **Motion.** None: the helpers are static.
- **Forced colors.** No change: text, rules, and marks take the system colours.
