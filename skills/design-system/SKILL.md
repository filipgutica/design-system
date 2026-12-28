---
name: design-system
description: Filip's design language and tokens. Use for visual design work, such as a page, mockup, prototype, artifact, explainer, dashboard, chart, or component styling, and for reviewing how a design looks.
---

# Design system

The design language lives in this plugin's `language/` folder, at
`../../language/` from this skill's base directory. Resolve that path, then
read `../../language/DESIGN.md` first and follow it. It sets precedence, picks
the format, and names the other files in that folder to read, such as
`components.md`, `components.html`, `decisions.md`, `visualizations.md`, and
`tokens.css`.

In an app with a component library, use the library's component for every control
that has one, such as its select. The native recipes in `components.md` are for
pages without a library.
