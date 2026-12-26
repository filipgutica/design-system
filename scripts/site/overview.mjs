// Overview: what the design system is, and the install path for each stack. The version and the
// exports table come from the build (the release tag and package.json), not from page text.
import { esc, stackedTablesCss } from './shell.mjs'

// Shell commands and source use the same code block, in the catalogue's markup.
const command = ({ id, label, line }) => `<div class="code command compact"><pre tabindex="0" role="region" aria-label="${esc(label)}"><code id="${id}"><span class="line"><span>${esc(line)}</span></span></code></pre><button class="quiet-action copy" type="button" data-copy="${id}" aria-label="Copy ${esc(label.toLowerCase())}"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg></button></div>`
const commands = ({ id, head, label, lines }) => `<div class="code command"><div class="code-head"><b>${esc(head)}</b><div class="code-actions"><button class="quiet-action wrap-toggle" type="button" data-wrap-toggle aria-pressed="false" aria-label="Wrap lines" title="Wrap lines"><svg class="icon" aria-hidden="true"><use href="#i-wrap"/></svg></button><button class="quiet-action copy" type="button" data-copy="${id}"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Copy</button></div></div><pre tabindex="0" role="region" aria-label="${esc(label)}"><code id="${id}">${lines.map((line) => `<span class="line"><span>${esc(line)}</span></span>`).join('')}</code></pre></div>`
const source = ({ id, file, text }) => `<div class="code"><div class="code-head"><b>${esc(file)}</b><div class="code-actions"><button class="quiet-action wrap-toggle" type="button" data-wrap-toggle aria-pressed="false" aria-label="Wrap lines" title="Wrap lines"><svg class="icon" aria-hidden="true"><use href="#i-wrap"/></svg></button><button class="quiet-action copy" type="button" data-copy="${id}"><svg class="icon" aria-hidden="true"><use href="#i-copy"/></svg>Copy</button></div></div><pre tabindex="0" role="region" aria-label="${esc(file)}"><code id="${id}">${text.trim().split('\n').map((line) => `<span class="line"><span>${esc(line)}</span></span>`).join('')}</code></pre></div>`

/** What each export is for, keyed by its exports path. A new export without an entry fails the build. */
export const EXPORT_USES = {
  '.': 'Typed token data: <code>tokens</code> and <code>cssVar()</code>',
  './tokens.css': 'Every token, light and dark, with the base element styles',
  './ui-sdk.css': 'Experimental. The component specs drawn on ui-sdk’s headless components, to load after <code>tokens.css</code>',
  './themes/*.css': 'A theme’s identity inputs, to load after <code>tokens.css</code>; the Themes page lists them',
  './themes/*.tokens.json': 'Each theme’s source as a W3C Design Tokens file, for design-token tools',
  './tokens.json': 'Every value per theme and mode, for tools and generators',
  './theme-inputs.json': 'The tokens a theme may set, by kind, so a component library can test that its themes set no core token',
  './open-vsx': 'Experimental. <code>parseVsCodeTheme()</code> and <code>createOpenVsxThemeService()</code>: JSONC theme files and verified Open VSX imports, with includes resolved for the mapper',
  './theme-mapper': 'Experimental. <code>mapVsCodeTheme()</code> and <code>themeVariables()</code>: a VS Code colour theme as theme inputs, for a theme picker; <code>checkTheme()</code>: the contrast checks every shipped theme passes',
  './theme-builder': '<code>themeCss()</code>: a theme file (W3C Design Tokens) as the CSS to load after <code>tokens.css</code>, the same CSS the shipped themes come from; <code>parseTheme()</code> lists a file’s problems',
  './fonts.css': 'Inter and JetBrains Mono, self-hosted',
  './fonts/*': 'The font files',
  './language/*': 'The spec, decisions, catalogue, and templates, and four stylesheets to load after <code>tokens.css</code>: <code>language/feedback.css</code>, the badge and the alert, <code>language/conversation.css</code>, the conversation components, <code>language/tasks.css</code>, the task components, and <code>language/scrollbar.css</code>, an opt-in slim scrollbar',
  './package.json': 'Package metadata',
}

const PATHS = [
  { id: 'html', name: 'Plain HTML', who: 'A static page, a prototype, or an explainer', pkg: '@filipgutica/design-system', start: '<code>tokens.css</code>' },
  { id: 'react', name: 'React', who: 'A React app', pkg: '@filipgutica/react-ui', start: 'Its components and two stylesheets' },
  { id: 'agents', name: 'Agents', who: 'Claude or Codex doing UI work for you', pkg: 'design-system plugin', start: 'The <code>design-system</code> skill' },
]

export const overviewPage = ({ pkg, version }) => {
  const unknown = Object.keys(pkg.exports).filter((path) => !(path in EXPORT_USES))
  if (unknown.length) throw new Error(`Overview: say what ${unknown.join(', ')} is for in EXPORT_USES`)
  const exportRows = Object.keys(pkg.exports).map((path) => `<tr><th scope="row"><code>${esc(path === '.' ? pkg.name : `${pkg.name}${path.slice(1)}`)}</code></th><td data-label="For"><div>${EXPORT_USES[path]}</div></td></tr>`).join('\n        ')

  const main = `  <section class="intro" aria-labelledby="title">
    <div class="title-row"><h1 id="title">Design system</h1><span class="badge">${esc(version)}</span></div>
    <p>Tokens, component specs, and a component catalogue for Filip’s products, written in plain CSS and HTML. Any framework can use them.</p>
  </section>

  <section class="doc-section" id="choose" aria-labelledby="choose-title">
    <h2 id="choose-title">Choose your path</h2>
    <table class="paths stack" aria-labelledby="choose-title">
      <thead><tr><th scope="col">You are building</th><th scope="col">Install</th><th scope="col">Start with</th></tr></thead>
      <tbody>
        ${PATHS.map((p) => `<tr><th scope="row"><a href="#${p.id}">${p.name}</a><span class="who">${p.who}</span></th><td data-label="Install"><div><code>${p.pkg}</code></div></td><td data-label="Start with"><div>${p.start}</div></td></tr>`).join('\n        ')}
      </tbody>
    </table>
  </section>

  <section class="doc-section" id="html" aria-labelledby="html-title">
    <h2 id="html-title">Plain HTML</h2>
    <p>Install the package, then import the fonts and tokens before your own styles.</p>
    ${command({ id: 'cmd-html', label: 'Install command for plain HTML', line: `pnpm add ${pkg.name}` })}
    ${source({ id: 'src-html', file: 'app.css', text: `
@import "${pkg.name}/fonts.css";
@import "${pkg.name}/tokens.css";

.panel { background: var(--color-surface-raised); border-radius: var(--radius-panel); }` })}
    <p>Without a bundler, link <code>fonts/fonts.css</code> and <code>language/tokens.css</code> from the package folder. Pages follow the reader’s system theme; set <code>data-theme="light"</code> or <code>"dark"</code> on <code>&lt;html&gt;</code> to choose one, or on any element below it, or a <code>.dark</code> class, to theme that part of the page.</p>
    <p>Copy component markup and styles from <a href="components.html">Components</a>.</p>
  </section>

  <section class="doc-section" id="react" aria-labelledby="react-title">
    <h2 id="react-title">React</h2>
    <p><a href="https://filipgutica.github.io/react-ui/"><code>@filipgutica/react-ui</code></a> is the React 19 component library built on this design system. Its docs show each component live, with its props and code to copy.</p>
    ${command({ id: 'cmd-react', label: 'Install command for React', line: 'pnpm add @filipgutica/react-ui' })}
    ${source({ id: 'src-react', file: 'main.tsx', text: `
import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import { Button } from '@filipgutica/react-ui'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'

const App = () => {
  const [count, setCount] = useState(0)
  return (
    <Button onClick={() => setCount(count + 1)}>
      Pressed {count} times
    </Button>
  )
}

createRoot(document.getElementById('root')!).render(<App />)` })}
    <p>If your app already imports <code>${esc(pkg.name)}/tokens.css</code>, keep it and leave out the library’s <code>tokens.css</code>, which would reset your theme.</p>
    <p>For Inter and JetBrains Mono, or another theme, also install <code>${esc(pkg.name)}</code> and import its <code>fonts.css</code>, or a theme from <a href="themes.html">Themes</a> after <code>tokens.css</code>.</p>
    <h3 id="react-tokens">Tokens only</h3>
    <p>To build your own components instead, install the tokens and fonts alone, and copy each component’s markup and roles from <a href="components.html">Components</a>.</p>
    ${command({ id: 'cmd-react-tokens', label: 'Install command for React tokens', line: `pnpm add ${pkg.name}` })}
    ${source({ id: 'src-react-tokens', file: 'panel.tsx', text: `
import '${pkg.name}/tokens.css'
import '${pkg.name}/fonts.css'
import { cssVar } from '${pkg.name}'

export const Panel = ({ children }: { children: React.ReactNode }) => (
  <section style={{
    background: cssVar('color-surface-raised'),
    padding: cssVar('space-4'),
  }}>
    {children}
  </section>
)` })}
    <p><code>cssVar()</code> only accepts names that exist, so a name from before the 2.0.0 token rename, such as <code>text</code>, fails the type check.</p>
  </section>

  <section class="doc-section" id="agents" aria-labelledby="agents-title">
    <h2 id="agents-title">Agents</h2>
    <p>The design system’s repository is a Claude and Codex plugin. Its <code>design-system</code> skill tells the agent to read <code>DESIGN.md</code> and the files it names, from the plugin’s own <code>language/</code> folder, so the files update with the plugin.</p>
    ${commands({ id: 'cmd-agents-claude', head: 'Claude', label: 'Claude install commands', lines: [
      'claude plugin marketplace add filipgutica/design-system',
      'claude plugin install design-system@design-system',
    ] })}
    ${commands({ id: 'cmd-agents-codex', head: 'Codex', label: 'Codex install commands', lines: [
      'codex plugin marketplace add filipgutica/design-system',
      'codex plugin add design-system@design-system',
    ] })}
    <p>This site also publishes the files for agents to read:</p>
    <dl class="defs">
      <dt><a href="DESIGN.md"><code>DESIGN.md</code></a></dt><dd>Selection rules and acceptance checks. Agents read it first.</dd>
      <dt><a href="components.md"><code>components.md</code></a></dt><dd>One spec per component: anatomy, states, Do and Don’t, keyboard, motion, and forced colors.</dd>
      <dt><a href="components.html"><code>components.html</code></a></dt><dd>Markup and styles to copy, in every state.</dd>
      <dt><a href="llms.txt"><code>llms.txt</code></a> and <a href="index.json"><code>index.json</code></a></dt><dd>A generated index of every component: its layer, purpose, Do and Don’t lines, and spec.</dd>
    </dl>
  </section>

  <section class="doc-section" id="package" aria-labelledby="package-title">
    <h2 id="package-title">What the package ships</h2>
    <p>Every path <code>${esc(pkg.name)}</code> ${esc(version)} exports.</p>
    <table class="paths exports stack" aria-labelledby="package-title">
      <thead><tr><th scope="col">Import</th><th scope="col">What it is for</th></tr></thead>
      <tbody>
        ${exportRows}
      </tbody>
    </table>
    <p class="note"><code>tokens.css</code> also sets base element styles today. A planned release moves them to an opt-in <code>base.css</code>.</p>
  </section>`

  const rail = {
    label: 'Overview',
    noun: 'a section',
    groups: [
      { id: 'start', label: 'Start', links: [{ href: '#choose', text: 'Choose your path', terms: 'install setup start' }] },
      { id: 'install', label: 'Install', links: PATHS.map((p) => ({ href: `#${p.id}`, text: p.name, terms: `${p.pkg} ${p.who} install setup` })) },
      { id: 'reference', label: 'Reference', links: [{ href: '#package', text: 'What the package ships', terms: 'exports files tokens.json fonts css' }] },
    ],
  }

  return { title: 'Design system', rail, main, css: OVERVIEW_CSS }
}

const OVERVIEW_CSS = `
  .title-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-3); }
  .doc-section { display: grid; gap: var(--space-4); padding-top: var(--space-6); border-top: 1px solid var(--color-border-subtle); }
  .doc-section > h2 { font: var(--weight-semibold) var(--text-xl) / var(--leading-tight) var(--font-ui); }
  .doc-section > h3 { margin-top: var(--space-2); font-size: var(--text-lg); }
  .doc-section > p { max-width: var(--measure); font-size: var(--text-reading); line-height: var(--leading); }
  .paths { width: 100%; border-collapse: collapse; font-size: var(--text-md); }
  .paths th, .paths td { padding: var(--space-3); border-bottom: 1px solid var(--color-border-subtle); text-align: left; vertical-align: top; }
  .paths :is(th, td):first-child { padding-inline-start: 0; }
  .paths thead th { color: var(--color-muted); font-size: var(--text-xs); font-weight: var(--weight-medium); }
  .paths tbody th { font-weight: var(--weight-medium); }
  .paths .who { display: block; color: var(--color-muted); font-size: var(--text-sm); font-weight: var(--weight-regular); }
  .paths code { font-size: var(--text-code); }
  .exports tbody th { font-weight: var(--weight-regular); }
  .defs { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: var(--space-2) var(--space-6); margin: 0; }
  .defs dd { margin: 0; }
  @media (max-width: 640px) {
    .paths code { overflow-wrap: anywhere; }
    .defs { grid-template-columns: minmax(0, 1fr); gap: 0; }
    .defs dd { margin-bottom: var(--space-3); }
  }
${stackedTablesCss('640px')}`
