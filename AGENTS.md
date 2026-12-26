# design-system

`CLAUDE.md` imports this file. Edit this one.

## Check

`pnpm verify` is the gate CI runs. The Playwright tests tagged `@webkit` need WebKit's system libraries; on a host without them (`browserType.launch: Host system is missing dependencies`), run `npx playwright test -c tests/catalogue --project chromium` locally and let CI run WebKit.

## A component is four files that agree

The tests fail when any of these drift:

- `language/components.md`: one `## Title` section with `Layer: Core.` (or `Identity.`) and every part as a `- **Part.**` bullet: Anatomy, States, Do, Don't, Keyboard and screen reader, Motion, Forced colors. Do and Don't follow States. A part that does not apply says `None:` and the reason. Add the component to the Groups table.
- `language/components.html`, the static catalogue the tests open from disk: a `<section class="component" id="<slug of the title>">` in the same order and layer, whose `guidance` list repeats the Do and Don't lines (code spans as `<code>`, `'` as `’`, quotes curly, no links), plus its rail link and By purpose entry. A section whose States line names hover, press, selected, focus, disabled, busy, or invalid lists those in `data-states` and in the Control states table.
- `language/conversation.css`, `language/feedback.css`, or `language/tasks.css`, when the component ships as package CSS. The catalogue links all three, so they are the one source; its specimens use the catalogue's `.btn`, and `tests/catalogue/package-styles.spec.ts` renders the shipped parts with ui-sdk markup (`data-slot="button"`) and nothing else. `tests/catalogue/tasks.spec.ts` renders the `tasks.css` parts on a bare page. `scrollbar.css`, which the catalogue also links, is a treatment, not a component, so it has no section or count; `tests/catalogue/scrollbar.spec.ts` checks it.
- The component count in `tests/component-parts.test.mjs` and `tests/site.test.mjs`, and any new corner in the `DESIGN.md` shape table and `shapeRoles` in `tests/catalogue/catalogue.spec.ts`.

## Release

The squash commit's Conventional Commit type decides whether a merge publishes: `feat`, `fix`, and `docs` do. `scripts/analyze-commits.mjs` caps every release at a 1.0.x patch.

## Merging

Once this rule is on `origin/main`, an agent doing work that `filipgutica` authorized may squash-merge the PR it opened for that work into `main` without asking. The exact head it merges must pass every merge gate in the maintainer's global guidance: required checks, verified behavior, and the review its risk needs, with every blocker, should and recheck closed.
