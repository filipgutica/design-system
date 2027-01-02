import { expect, test, type Page } from '@playwright/test'

// An app loads only the package's stylesheets, not the catalogue's inline rules: the layer order, then tokens.css,
// ui-sdk.css, feedback.css, and conversation.css, as devchat does. The alert's icon and the resolution note's check
// must still draw as 16px and 14px line icons, and take the system text colour in forced colors.
const root = new URL('../../', import.meta.url)
const origin = 'http://design-system.test/'
const page = `<!doctype html><html lang="en"><head>
  <style>@layer ui-sdk, base, components;</style>
  <link rel="stylesheet" href="language/tokens.css">
  <link rel="stylesheet" href="language/ui-sdk.css">
  <link rel="stylesheet" href="language/feedback.css">
  <link rel="stylesheet" href="language/conversation.css">
  </head><body>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true">
    <symbol id="i-alert" viewBox="0 0 16 16"><path d="M8 2.5 14 13H2z"/><path d="M8 6.5v3M8 11.2v.1"/></symbol>
    <symbol id="i-check" viewBox="0 0 16 16"><circle cx="8" cy="8" r="5.5"/><path d="M5.8 8.2l1.5 1.5 2.9-3"/></symbol>
  </svg>
  <div class="alert warning" role="status"><svg class="icon" aria-hidden="true"><use href="#i-alert"/></svg><p>Not resolved: the board refused the change.</p></div>
  <ol class="stream"><li class="msg"><span class="avatar" aria-hidden="true">F</span><div><div class="msg-head"><span class="author">Filip</span><span class="tag resolved"><svg class="icon" aria-hidden="true"><use href="#i-check"/></svg>Resolved the thread</span><time>Today 10:02</time></div></div></li></ol>
  </body></html>`

const open = async (target: Page) => {
  await target.route(`${origin}**`, (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (path === 'page.html') return route.fulfill({ contentType: 'text/html', body: page })
    return route.fulfill({ path: new URL(path, root).pathname })
  })
  await target.goto(`${origin}page.html`)
}

test('an alert’s title and text both take the text colour', async ({ page: target }) => {
  await open(target)
  const colors = await target.evaluate(() => {
    document.querySelector('.alert > p')!.outerHTML = '<div><p class="alert-title">Waiting for 2 stands</p><p>Ship what is ready now.</p><ul><li>120 bags</li><li>150 flyers</li></ul></div>'
    return [document.body, ...document.querySelectorAll('.alert :is(p, li)')].map((node) => getComputedStyle(node).color)
  })
  expect(new Set(colors).size).toBe(1)
  expect(colors).toHaveLength(5)
  await expect(target.locator('.alert-title')).toHaveCSS('font-weight', '600')
})

const icons = (target: Page) => target.evaluate(() => Object.fromEntries(
  [['alert', '.alert .icon'], ['check', '.tag.resolved .icon']].map(([name, selector]) => {
    const icon = document.querySelector(selector)!
    const style = getComputedStyle(icon)
    const { width, height } = icon.getBoundingClientRect()
    return [name, { width, height, stroke: style.stroke, fill: style.fill, strokeWidth: style.strokeWidth, color: style.color }]
  }),
))

test('with only the package stylesheets, the alert icon and the resolution check draw as line icons', async ({ page: target }) => {
  await open(target)
  const { alert, check } = await icons(target)
  expect(alert).toMatchObject({ width: 16, height: 16, fill: 'none', strokeWidth: '1.5px' })
  expect(check).toMatchObject({ width: 14, height: 14, fill: 'none', strokeWidth: '1.5px' })
  // The stroke is the icon's own colour, the tone.
  expect(alert.stroke).toBe(alert.color)
  expect(check.stroke).toBe(check.color)
})

test('with only the package stylesheets, both icons take the system text colour in forced colors', async ({ browser }) => {
  const context = await browser.newContext({ forcedColors: 'active' })
  const target = await context.newPage()
  await open(target)
  const { alert, check } = await icons(target)
  const text = await target.evaluate(() => getComputedStyle(document.querySelector('.author')!).color)
  expect(alert.color).toBe(text)
  expect(check.color).toBe(text)
  expect(check.stroke).toBe(text)
  await context.close()
})

// The quieter conversation's parts, drawn from the package stylesheets alone, with ui-sdk's button markup
// (data-slot="button"), as devchat renders them: the message body's Markdown, the answer actions, a list row, and the app bar.
const quieter = `<!doctype html><html lang="en"><head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>@layer ui-sdk, base, components; @layer base { ol, ul { list-style: none; } }</style>
  <link rel="stylesheet" href="language/tokens.css">
  <link rel="stylesheet" href="language/ui-sdk.css">
  <link rel="stylesheet" href="language/feedback.css">
  <link rel="stylesheet" href="language/conversation.css">
  </head><body>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-menu" viewBox="0 0 16 16"><path d="M2.5 4h11M2.5 8h11M2.5 12h11"/></symbol></svg>
  <div class="appbar"><button class="quiet-action" type="button" aria-label="Menu" aria-expanded="false"><svg aria-hidden="true"><use href="#i-menu"/></svg></button><h1>A channel name long enough to end in an ellipsis on a phone screen</h1></div>
  <div class="appbar"><button class="quiet-action" type="button" aria-label="Menu, identity bar" aria-expanded="false"><svg aria-hidden="true"><use href="#i-menu"/></svg></button><span class="appbar-title">An app identity long enough to end in an ellipsis on a phone screen</span></div>
  <ol class="stream"><li class="msg"><span class="avatar" aria-hidden="true">DC</span><div><div class="msg-head"><span class="author agent">desktop-claude</span><span class="tag">Blocked on you</span><time>Today 18:42</time></div>
    <div class="msg-body"><h1>Heading</h1><p>Run <code>devchat setup</code>.</p><ul><li><a href="#x">a link in a list</a></li><li><input type="checkbox" disabled aria-label="a task"> a task</li><li><input type="checkbox" checked disabled aria-label="a done task"> a done task</li></ul><ol><li>first</li></ol><ul><li><p><input type="checkbox" checked disabled aria-label="a loose task"> a loose task</p></li></ul><pre><code>${'x'.repeat(400)}</code></pre>
    <div class="table-scroll" role="region" tabindex="0" aria-label="Wide table"><table><tr>${'<th>Column</th>'.repeat(32)}</tr><tr>${'<td><code>abcdef</code></td>'.repeat(32)}</tr></table></div>
    <div class="answers"><button data-slot="button" data-variant="secondary" data-size="sm" type="button">Yes</button><button data-slot="button" data-variant="secondary" data-size="sm" type="button">No</button><a class="reply" href="#x">Reply</a></div></div></div></li></ol>
  <details class="answered"><summary>You answered 2</summary></details>
  <ul class="rows" aria-label="Work items"><li><span class="row-check" aria-hidden="true"></span><a class="row-text" href="#x">${'A long work item title '.repeat(20)}</a><span class="row-meta">PR #318</span></li></ul><p class="row-more"><a href="#x">Show 5 resolved</a></p>
  <ul class="rows" id="entities" aria-label="Apps"><li><span class="row-lead"><span class="row-tile"><svg aria-hidden="true"><use href="#i-menu"/></svg></span><span class="row-main"><a class="row-text wrap" href="#x">${'A long app name '.repeat(20)}</a><span class="row-note">${'What is next '.repeat(20)}</span></span></span><span class="row-end"><span class="badge">In development</span><svg aria-hidden="true"><use href="#i-menu"/></svg></span></li></ul>
  </body></html>`

const openQuieter = async (target: Page) => {
  await target.route(`${origin}**`, (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (path === 'quieter.html') return route.fulfill({ contentType: 'text/html', body: quieter })
    return route.fulfill({ path: new URL(path, root).pathname })
  })
  await target.goto(`${origin}quieter.html`)
}

test('with only the package stylesheets, the message body, answers, answered summary, and list row draw as specified', async ({ page: target }) => {
  await target.setViewportSize({ width: 1280, height: 900 })
  await openQuieter(target)
  const got = await target.evaluate(() => {
    const css = (selector: string, pseudo?: string) => getComputedStyle(document.querySelector(selector)!, pseudo)
    const box = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
    const [yes, no] = [...document.querySelectorAll('.answers > [data-slot="button"]')].map((button) => button.getBoundingClientRect())
    const row = box('.rows > li')
    const link = document.querySelector('a.row-text')!
    const cover = getComputedStyle(link, '::after')
    return {
      heading: css('.msg-body h1').fontSize, body: css('.msg-body p').fontSize,
      codeFill: css('.msg-body p code').backgroundColor,
      listLink: css('.msg-body li a').textDecorationLine,
      taskMarker: css('.msg-body li:has(> input)').listStyleType,
      // Each task box's offset from the top of its item: the check inside a checked box must not move it.
      boxOffsets: [...document.querySelectorAll('.msg-body li > input[type="checkbox"]')].map((box) => box.getBoundingClientRect().top - box.parentElement!.getBoundingClientRect().top),
      looseTask: { marker: css('.msg-body li:has(> p > input)').listStyleType, box: css('.msg-body li > p > input').appearance },
      ordered: css('.msg-body ol').listStyleType, bullets: css('.msg-body ul').listStyleType,
      preWraps: css('.msg-body pre').whiteSpace, preFits: document.querySelector('.msg-body pre')!.scrollWidth <= document.querySelector('.msg-body pre')!.clientWidth,
      answersGap: no.left - yes.right, buttonHeight: yes.height,
      chevron: css('.answered > summary', '::before').content,
      rowHeight: row.height, rowText: { ellipsis: css('.row-text').textOverflow, clipped: link.scrollWidth > link.clientWidth },
      cover: { position: cover.position, width: parseFloat(cover.width), rowWidth: row.width },
      check: { width: box('.row-check').width, height: box('.row-check').height },
      appbar: css('.appbar').display,
    }
  })
  expect(got.heading).toBe(got.body)
  expect(got.codeFill).not.toBe('rgba(0, 0, 0, 0)')
  expect(got.listLink).toBe('underline')
  expect(got.taskMarker).toBe('none')
  expect(got.boxOffsets).toHaveLength(2)
  expect(got.boxOffsets[1]).toBeCloseTo(got.boxOffsets[0], 0)
  // A loose list puts the box in a paragraph; a host's base reset leaves the Markdown lists' markers alone.
  expect(got.looseTask).toEqual({ marker: 'none', box: 'none' })
  expect([got.ordered, got.bullets]).toEqual(['decimal', 'disc'])
  expect(got).toMatchObject({ preWraps: 'pre-wrap', preFits: true, answersGap: 8, buttonHeight: 28, chevron: '""' })
  expect(got.rowHeight).toBe(36)
  expect(got.rowText).toEqual({ ellipsis: 'ellipsis', clipped: true })
  // The row's link stretches over the whole row, so the row is one target.
  expect(got.cover.position).toBe('absolute')
  expect(got.cover.width).toBeCloseTo(got.cover.rowWidth, 0)
  expect(got.check).toEqual({ width: 16, height: 16 })
  // Above tablet width the sidebar shows, so the app bar hides.
  expect(got.appbar).toBe('none')
})

test('with only the package stylesheets, the app bar shows at tablet width with 44px quiet actions, and a list row grows to 44px', async ({ page: target }) => {
  await target.setViewportSize({ width: 390, height: 844 })
  await openQuieter(target)
  const got = await target.evaluate(() => {
    const bar = document.querySelector('.appbar')!
    const menu = document.querySelector('.appbar > .quiet-action')!
    const icon = menu.querySelector('svg')!.getBoundingClientRect()
    const title = document.querySelector('.appbar > h1')!
    return {
      display: getComputedStyle(bar).display,
      menu: { width: menu.getBoundingClientRect().width, height: menu.getBoundingClientRect().height, fill: getComputedStyle(menu).backgroundColor },
      icon: { width: icon.width, height: icon.height },
      title: { ellipsis: getComputedStyle(title).textOverflow, clipped: title.scrollWidth > title.clientWidth },
      // Identity text in place of the heading takes the heading's type and ellipsis.
      identity: (({ fontSize, fontWeight, textOverflow }, el) => ({ textOverflow, clipped: el.scrollWidth > el.clientWidth, same: fontSize === getComputedStyle(title).fontSize && fontWeight === getComputedStyle(title).fontWeight }))(getComputedStyle(document.querySelector('.appbar > .appbar-title')!), document.querySelector('.appbar > .appbar-title')!),
      overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      row: document.querySelector('.rows > li')!.getBoundingClientRect().height,
      tableScrolls: document.querySelector('.table-scroll')!.scrollWidth > document.querySelector('.table-scroll')!.clientWidth,
      more: document.querySelector('.row-more > a')!.getBoundingClientRect().height,
    }
  })
  expect(got).toEqual({
    display: 'flex',
    menu: { width: 44, height: 44, fill: 'rgba(0, 0, 0, 0)' },
    icon: { width: 16, height: 16 },
    title: { ellipsis: 'ellipsis', clipped: true },
    identity: { textOverflow: 'ellipsis', clipped: true, same: true },
    overflow: false,
    tableScrolls: true,
    row: 44,
    more: 44,
  })
})

test('with only the package stylesheets, an app bar action takes the text colour on hover', async ({ page: target }) => {
  await target.setViewportSize({ width: 390, height: 844 })
  await openQuieter(target)
  const menu = target.locator('.appbar > .quiet-action').first()
  const muted = await menu.evaluate((el) => getComputedStyle(el).color)
  await menu.hover()
  // The colour eases over --duration-fast; read it where the transition ends.
  await menu.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)))
  const [hovered, text] = await menu.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(document.querySelector('.author')!).color])
  expect(hovered).not.toBe(muted)
  expect(hovered).toBe(text)
})

// The formatting composer, from the package stylesheets alone, around the DOM CodeMirror 6 renders. CodeMirror's base
// theme is copied from @codemirror/view 6.44.2 (src/theme.ts) and loads after conversation.css, as CodeMirror injects it
// at runtime, scoped to its generated classes (here .ͼ1, and .ͼ2 for the light theme), so each override must win on
// specificity, not order.
const codeMirrorBase = `
  .ͼ1 { position: relative !important; box-sizing: border-box; display: flex !important; flex-direction: column; }
  .ͼ1.cm-focused { outline: 1px dotted #212121; }
  .ͼ1 .cm-scroller { display: flex !important; align-items: flex-start !important; font-family: monospace; line-height: 1.4; height: 100%; overflow-x: auto; position: relative; z-index: 0; overflow-anchor: none; }
  .ͼ1 .cm-content { margin: 0; flex-grow: 2; flex-shrink: 0; display: block; white-space: pre; word-wrap: normal; box-sizing: border-box; min-height: 100%; padding: 4px 0; outline: none; }
  .ͼ1 .cm-lineWrapping { white-space: break-spaces; word-break: break-word; overflow-wrap: anywhere; flex-shrink: 1; }
  .ͼ2 .cm-content { caret-color: black; }
  .ͼ1 .cm-line { display: block; padding: 0 2px 0 6px; }
  .ͼ1 .cm-placeholder { color: #888; display: inline-block; vertical-align: top; user-select: none; }`
const field = (id: string, lines: string, { focused = false, attrs = '' } = {}) =>
  `<div class="md-field"><div class="cm-editor ͼ1 ͼ2${focused ? ' cm-focused' : ''}"><div class="cm-scroller"><div class="cm-content cm-lineWrapping" role="textbox" aria-multiline="true" contenteditable="true" aria-label="Reply" aria-describedby="${id}-hint"${attrs}>${lines}</div></div></div></div>`
const composer = (id: string, lines: string, { active = false, focused = false, open = false, attrs = '' } = {}) =>
  `<div class="composer${active ? ' is-active' : ''}" id="${id}"><div class="composer-box">${field(id, lines, { focused, attrs })}<button class="quiet-action format-toggle" type="button" aria-label="Formatting" aria-expanded="${open}" aria-controls="${id}-format"><span aria-hidden="true">Aa</span></button><button data-slot="button" data-size="sm" data-icon-only type="button" aria-label="Send"><svg aria-hidden="true"><use href="#i-bold"/></svg></button></div>`
  + `<div class="format-row" id="${id}-format" role="group" aria-label="Formatting">${['Bold', 'Italic', 'Code', 'Code block', 'List', 'Link'].map((name) => `<button class="quiet-action" type="button" aria-label="${name}"><svg aria-hidden="true"><use href="#i-bold"/></svg></button>`).join('')}<span class="format-hint">Markdown</span></div>`
  + `<p class="composer-hint" id="${id}-hint">Saved to the board.</p></div>`
const draft = '<div class="cm-line">Add it, but <span class="md-strong mk">**</span><span class="md-strong">merge</span><span class="md-strong mk">**</span> it, like <span class="mk">`</span><span class="md-code">devchat doctor</span><span class="mk">`</span> and <span class="md-link">the notes</span></div>'
  + '<div class="cm-line md-fence"><span class="mk">```</span>json</div><div class="cm-line md-fence"><span class="md-code">"excludedCommands": []</span></div><div class="cm-line md-fence"><span class="mk">```</span></div>'
const formatting = `<!doctype html><html lang="en"><head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>@layer ui-sdk, base, components;</style>
  <link rel="stylesheet" href="language/tokens.css">
  <link rel="stylesheet" href="language/ui-sdk.css">
  <link rel="stylesheet" href="language/conversation.css">
  <style>${codeMirrorBase}</style>
  </head><body>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-bold" viewBox="0 0 16 16"><path d="M4.5 2.5h4a2.75 2.75 0 0 1 0 5.5h-4z"/></symbol></svg>
  ${composer('idle', '<div class="cm-line"><span class="cm-placeholder" aria-hidden="true">Reply</span><br></div>')}
  ${composer('active', draft, { active: true, focused: true })}
  ${composer('open', '<div class="cm-line">Scroll for now.</div>', { active: true, open: true })}
  ${composer('invalid', '<div class="cm-line">Push the fix</div>', { active: true, focused: true, attrs: ' aria-invalid="true"' })}
  ${composer('long', '<div class="cm-line">A line of a long message</div>'.repeat(20), { active: true })}
  ${composer('offline', '<div class="cm-line"><br></div>').replace('contenteditable="true"', 'contenteditable="false"')}
  </body></html>`

const openFormatting = async (target: Page) => {
  await target.route(`${origin}**`, (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (path === 'formatting.html') return route.fulfill({ contentType: 'text/html', body: formatting })
    return route.fulfill({ path: new URL(path, root).pathname })
  })
  await target.goto(`${origin}formatting.html`)
}

const formattingState = (target: Page) => target.evaluate(() => {
  const css = (selector: string) => getComputedStyle(document.querySelector(selector)!)
  const size = (selector: string) => {
    const { width, height } = document.querySelector(selector)!.getBoundingClientRect()
    return { width, height }
  }
  const tokens = document.documentElement
  const resolve = (value: string) => {
    const probe = tokens.appendChild(document.createElement('i'))
    probe.style.color = value
    const color = getComputedStyle(probe).color
    probe.remove()
    return color
  }
  const scroller = document.querySelector('#long .cm-scroller')!
  return {
    muted: resolve('var(--color-muted)'),
    accent: resolve('var(--color-accent)'),
    error: resolve('var(--color-error)'),
    well: resolve('var(--color-code)'),
    idleField: size('#idle .md-field'),
    outline: css('#active .cm-editor').outlineStyle,
    font: { family: css('#active .cm-scroller').fontFamily, lineHeight: css('#active .cm-scroller').lineHeight, size: css('#active .cm-scroller').fontSize },
    linePadding: css('#active .cm-line').padding,
    contentPadding: css('#active .cm-content').paddingTop,
    placeholder: css('#idle .cm-placeholder').color,
    edges: { active: css('#active .composer-box').borderTopColor, invalid: css('#invalid .composer-box').borderTopColor, offline: css('#offline .composer-box').backgroundColor },
    offlineOpacity: css('#offline .cm-content').opacity,
    mark: { color: css('#active .mk.md-strong').color, weight: css('#active .mk.md-strong').fontWeight },
    strong: css('#active span.md-strong:not(.mk)').fontWeight,
    code: css('#active .md-code').fontFamily,
    fence: { background: css('#active .md-fence').backgroundColor, radius: css('#active .md-fence').borderTopLeftRadius },
    long: { height: size('#long .cm-editor').height, scrolls: scroller.scrollHeight > scroller.clientHeight },
    rows: Object.fromEntries(['idle', 'active', 'open'].map((id) => [id, css(`#${id} .format-row`).display])),
    toggles: Object.fromEntries(['idle', 'active', 'open'].map((id) => [id, css(`#${id} .format-toggle`).display])),
    button: size('#active .format-row > .quiet-action'),
    icon: size('#active .format-row > .quiet-action > svg'),
    hint: css('#active .format-hint').display,
    overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth,
  }
})

test('with only the package stylesheets and CodeMirror’s base theme loaded after them, the formatting composer draws as specified', async ({ page: target }) => {
  await target.setViewportSize({ width: 1280, height: 900 })
  await openFormatting(target)
  const got = await formattingState(target)
  expect(got.idleField.height).toBe(28)
  expect(got.outline).toBe('none')
  expect(got.font.family).toMatch(/^Inter/)
  expect(got.font.size).toBe('14px')
  expect(parseFloat(got.font.lineHeight)).toBeCloseTo(20.3, 1)
  expect(got.linePadding).toBe('0px')
  expect(parseFloat(got.contentPadding)).toBeCloseTo((28 - 20.3) / 2, 1)
  expect(got.placeholder).toBe(got.muted)
  expect(got.edges.active).toBe(got.accent)
  expect(got.edges.invalid).toBe(got.error)
  expect(got.edges.offline).not.toBe('rgba(0, 0, 0, 0)')
  expect(got.offlineOpacity).toBe('0.58')
  expect(got.mark).toEqual({ color: got.muted, weight: '400' })
  expect(got.strong).toBe('600')
  expect(got.code).toMatch(/^"JetBrains Mono"/)
  expect(got.fence).toEqual({ background: got.well, radius: '0px' })
  expect(got.long.height).toBe(160)
  expect(got.long.scrolls).toBe(true)
  expect(got.rows).toEqual({ idle: 'none', active: 'flex', open: 'flex' })
  expect(got.toggles).toEqual({ idle: 'none', active: 'none', open: 'none' })
  expect(got.button).toEqual({ width: 28, height: 28 })
  expect(got.icon).toEqual({ width: 16, height: 16 })
  expect(got.hint).not.toBe('none')
})

test('with only the package stylesheets, a phone shows the formatting row only after Aa, at touch size', async ({ page: target }) => {
  await target.setViewportSize({ width: 390, height: 844 })
  await openFormatting(target)
  const got = await formattingState(target)
  expect(got.idleField.height).toBe(44)
  // A flex item's inline-flex computes to flex.
  expect(got.toggles).toEqual({ idle: 'none', active: 'flex', open: 'flex' })
  expect(got.rows).toEqual({ idle: 'none', active: 'none', open: 'flex' })
  expect(await target.evaluate(() => {
    const { width, height } = document.querySelector('#open .format-row > .quiet-action')!.getBoundingClientRect()
    const toggle = document.querySelector('#open .format-toggle')!.getBoundingClientRect()
    return { button: { width, height }, toggle: { width: toggle.width, height: toggle.height } }
  })).toEqual({ button: { width: 44, height: 44 }, toggle: { width: 44, height: 44 } })
  expect(await target.evaluate(() => getComputedStyle(document.querySelector('#open .format-hint')!).display)).toBe('none')
  expect(got.overflow).toBe(false)
})

test('with only the package stylesheets, the open format row wraps inside a 260px phone composer', async ({ page: target }) => {
  await target.setViewportSize({ width: 320, height: 844 })
  await openFormatting(target)
  await target.addStyleTag({ content: 'body { padding: 0 30px; }' })
  const got = await target.evaluate(() => {
    const composer = document.querySelector('#open')!.getBoundingClientRect()
    const buttons = [...document.querySelectorAll('#open .format-row > .quiet-action')].map((button) => button.getBoundingClientRect())
    return {
      composer: composer.width,
      inside: buttons.every((button) => button.left >= composer.left - 0.5 && button.right <= composer.right + 0.5),
      sizes: [...new Set(buttons.map((button) => `${button.width}x${button.height}`))],
    }
  })
  expect(got).toEqual({ composer: 260, inside: true, sizes: ['44x44'] })
})

test('at 375px, a small filled button draws 32px and takes a 44px tap', async ({ page: target }) => {
  await target.setViewportSize({ width: 375, height: 800 })
  await openQuieter(target)
  // The shortest labels put two tap areas closest together.
  await target.locator('.answers > [data-slot="button"]').evaluateAll((nodes) => { for (const node of nodes) node.textContent = 'I' })
  const got = await target.locator('.answers > [data-slot="button"]').evaluateAll((nodes) => nodes.map((node) => {
    node.scrollIntoView({ block: 'center', behavior: 'instant' })
    const { left, top, width, height } = node.getBoundingClientRect()
    const hit = (x: number, y: number) => document.elementFromPoint(x, y) === node
    const [x, y] = [left + width / 2, top + height / 2]
    // Just inside each edge of the 44px target, which its neighbour must not take.
    return { height, natural: width < 44, above: hit(x, y - 21), below: hit(x, y + 21), before: hit(x - 21, y), after: hit(x + 21, y) }
  }))
  const small = { height: 32, natural: true, above: true, below: true, before: true, after: true }
  expect(got).toEqual([small, small])
})

// A conversation between one person and an assistant, from the package stylesheets alone: turns, link cards, the
// composer's toolbar row, and the side panel, docked in its frame. An app renders the buttons with ui-sdk's markup.
const icon = '<svg aria-hidden="true"><use href="#i-file"/></svg>'
const button = (label: string, attrs = '') => `<button data-slot="button" data-size="sm" type="button" ${attrs}>${label}</button>`
const linkCard = (title: string, attrs = '') => `<a class="link-card" href="#x" ${attrs}>${icon}<span class="link-card-title">${title}</span><span class="link-card-detail">Text, 12 KB</span></a>`
const attach = `<div role="group" aria-label="Attach">${['Files', 'Folder from this computer'].map((name) => button(`${icon}${name}`, 'data-variant="ghost"')).join('')}<button class="quiet-action" type="button" aria-label="Attach a link">${icon}</button></div>`
const toolbar = (id: string, fieldMarkup: string, extra = '') => `<div class="composer is-active" id="${id}"><div class="composer-box">${fieldMarkup}<div class="composer-bar">${attach}${extra}${button(icon, 'data-icon-only aria-label="Send"')}</div></div></div>`
const assistant = `<!doctype html><html lang="en"><head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>@layer ui-sdk, base, components;</style>
  ${['tokens', 'ui-sdk', 'feedback', 'conversation'].map((name) => `<link rel="stylesheet" href="language/${name}.css">`).join('')}
  </head><body>
  <svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="i-file" viewBox="0 0 16 16"><path d="M4 2h8v12H4z"/></symbol></svg>
  <div class="side-panel-frame"><main><ol class="turns" aria-label="Conversation with Assistant">
    <li class="turn own"><div><div class="msg-head"><span class="author">You</span><time>09:38</time></div><div class="msg-body"><p>Short question?</p></div><div class="turn-actions"><button class="quiet-action" type="button" aria-label="Copy message">${icon}</button></div></div></li>
    <li class="turn"><span class="avatar" aria-hidden="true">A</span><div><div class="msg-head"><span class="author">Assistant</span><time>09:39</time></div><div class="msg-body"><p>Two files.</p>${linkCard('plan.md', 'aria-current="true"')}${linkCard(`${'a-long-file-name'.repeat(8)}.txt`)}</div><div class="turn-actions"><button class="quiet-action" type="button" aria-label="Copy message">${icon}</button></div></div></li></ol>
    ${toolbar('plain', '<textarea aria-label="Ask" rows="1"></textarea>')}
    ${toolbar('rich', field('rich', '<div class="cm-line">Ask</div>'), '<button class="quiet-action format-toggle" type="button" aria-label="Formatting" aria-expanded="false">Aa</button>')}
    <div style="height: 200vh"></div></main>
    <aside class="side-panel" aria-labelledby="title"><div class="pane-resize" role="separator" aria-orientation="vertical" aria-label="Resize" tabindex="0"></div><div class="pane-head"><div class="pane-title"><h2 id="title" tabindex="-1">${'a-long-file-name'.repeat(4)}.txt</h2><p>Text, 12 KB</p></div><div class="pane-actions">${button('Download', 'data-variant="secondary"')}<button class="quiet-action" type="button" aria-label="Close">${icon}</button></div></div><div class="pane-body"><div style="height: 200vh"></div></div></aside></div>
  </body></html>`

const openAssistant = async (target: Page, width: number, height = 900) => {
  await target.setViewportSize({ width, height })
  await target.route(`${origin}**`, (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (path === 'assistant.html') return route.fulfill({ contentType: 'text/html', body: assistant })
    return route.fulfill({ path: new URL(path, root).pathname })
  })
  await target.goto(`${origin}assistant.html`)
}
const rect = (target: Page, selector: string) => target.locator(selector).first().evaluate((node) => {
  const { left, right, top, bottom, width, height } = node.getBoundingClientRect()
  return { left, right, top, bottom, width, height }
})

test('with only the package stylesheets, the assistant conversation sets the reader’s own turns apart, by place and by name', async ({ page: target, browser }) => {
  await openAssistant(target, 1280)
  const [list, bubble, reply] = [await rect(target, '.turns'), await rect(target, '.turn.own .msg-body'), await rect(target, '.turn:not(.own) .msg-body')]
  expect(bubble.right).toBeCloseTo(list.right, 0)
  expect(bubble.width).toBeLessThan(200)
  expect(reply.left).toBe(list.left + 32 + 12)
  const fills = await target.evaluate(() => ['.turn.own .msg-body', '.turn:not(.own) .msg-body'].map((selector) => getComputedStyle(document.querySelector(selector)!).backgroundColor))
  expect(fills[0]).not.toBe('rgba(0, 0, 0, 0)')
  expect(fills[1]).toBe('rgba(0, 0, 0, 0)')
  // "You" takes no room, and a screen reader still reads it first.
  expect((await rect(target, '.turn.own .author')).width).toBe(1)
  await expect(target.locator('.turns')).toMatchAriaSnapshot(`
    - list "Conversation with Assistant":
      - listitem:
        - text: You
        - time: 09:38
        - paragraph: Short question?
      - listitem:
        - text: Assistant
        - time: 09:39`)
  const forced = await browser.newContext({ forcedColors: 'active' })
  const page = await forced.newPage()
  await openAssistant(page, 1280)
  expect((await rect(page, '.turn.own .author')).width).toBeGreaterThan(20)
  const edges = await page.evaluate(() => {
    const [bubbleStyle, current, author] = ['.turn.own .msg-body', '.link-card[aria-current]', '.author'].map((selector) => getComputedStyle(document.querySelector(selector)!))
    return { bubble: bubbleStyle.borderTopColor, text: author.color, current: current.borderInlineStartWidth }
  })
  expect(edges).toEqual({ bubble: edges.text, text: edges.text, current: '3px' })
  await forced.close()
})

test('with only the package stylesheets, a link card is one link whose long name wraps, and the current card keeps its fill under hover', async ({ page: target }) => {
  await openAssistant(target, 1280)
  const cards = target.locator('.link-card')
  await expect(target.getByRole('link', { name: 'plan.md Text, 12 KB' })).toHaveAttribute('aria-current', 'true')
  const look = (index: number) => cards.nth(index).evaluate((node) => {
    const style = getComputedStyle(node)
    const svg = getComputedStyle(node.querySelector('svg')!)
    return { fill: style.backgroundColor, line: style.textDecorationLine, fits: node.scrollWidth <= node.clientWidth, icon: [svg.width, svg.fill, svg.strokeWidth], height: node.getBoundingClientRect().height }
  })
  const [current, long] = [await look(0), await look(1)]
  expect(current).toMatchObject({ line: 'none', fits: true, icon: ['16px', 'none', '1.5px'] })
  expect(long).toMatchObject({ line: 'none', fits: true })
  expect(long.height).toBeGreaterThan(current.height + 10)
  const hovered = async (index: number) => {
    await cards.nth(index).hover()
    await cards.nth(index).evaluate((node) => Promise.all(node.getAnimations().map((animation) => animation.finished)))
    return look(index)
  }
  expect((await hovered(0)).fill).toBe(current.fill)
  expect(await hovered(1)).toMatchObject({ line: 'none' })
  expect((await look(1)).fill).not.toBe(long.fill)
})

test('with only the package stylesheets, the actions of a turn show with the pointer or focus, always on touch, and move nothing', async ({ page: target, browser }) => {
  await openAssistant(target, 1600)
  const row = '.turn:not(.own) .turn-actions'
  const shows = (on: Page) => on.locator(row).evaluate((node) => {
    node.getAnimations().forEach((animation) => animation.finish())
    return getComputedStyle(node).opacity === '1'
  })
  const text = '.turn:not(.own) .msg-body p'
  const below = async () => (await rect(target, '#plain')).top
  await target.mouse.move(1590, 890)
  const start = await below()
  expect(await shows(target)).toBe(false)
  await target.locator(text).hover()
  expect([await shows(target), await below()]).toEqual([true, start])
  await target.mouse.move(1590, 890)
  await target.locator(`${row} button`).focus()
  expect(await shows(target)).toBe(true)
  expect(await rect(target, `${row} svg`)).toMatchObject({ width: 16, height: 16, left: (await rect(target, text)).left })
  expect(await target.locator(`${row} svg`).evaluate((svg) => getComputedStyle(svg).fill)).toBe('none')

  const context = await browser.newContext({ hasTouch: true, isMobile: true })
  const phone = await context.newPage()
  await openAssistant(phone, 320)
  await phone.locator('.side-panel').evaluate((panel) => panel.remove())
  expect(await shows(phone)).toBe(true)
  const last = await rect(phone, `${row} button`)
  expect(last).toMatchObject({ width: 44, height: 44 })
  expect((await rect(phone, `${row} svg`)).left).toBe((await rect(phone, text)).left)
  // The wide target stays inside the reader's own turn, and above what follows the last one.
  expect((await rect(phone, '.turn.own .turn-actions button')).right).toBe((await rect(phone, '.turn.own .msg-body')).right)
  expect(last.bottom).toBeLessThanOrEqual((await rect(phone, '#plain')).top)
  await context.close()
})

test('with only the package stylesheets, the composer’s toolbar row sits under the text, and wraps at 320px with Send at the end', async ({ page: target }) => {
  await openAssistant(target, 1600)
  const at = async (id: string, fieldSelector: string) => {
    const [box, text, group, send] = [await rect(target, `#${id} .composer-box`), await rect(target, `#${id} ${fieldSelector}`), await rect(target, `#${id} [role="group"]`), await rect(target, `#${id} [aria-label="Send"]`)]
    return { box, text, group, send }
  }
  for (const [id, selector] of [['plain', 'textarea'], ['rich', '.md-field']]) {
    const { box, text, group, send } = await at(id, selector)
    expect([text.width, text.height]).toEqual([box.width - 12, 28])
    expect([group.top - text.bottom, group.height, group.left - box.left]).toEqual([4, 28, 6])
    expect([box.right - send.right, box.bottom - send.bottom, send.width]).toEqual([6, 6, 28])
  }
  await expect(target.locator('#rich .format-toggle')).toBeHidden()
  expect(await rect(target, '#plain .quiet-action')).toMatchObject({ width: 28, height: 28 })
  await target.locator('.side-panel').evaluate((node) => node.remove())
  await target.setViewportSize({ width: 320, height: 800 })
  const { box, text, group, send } = await at('plain', 'textarea')
  expect(text.height).toBe(44)
  expect(group.height).toBe(44 * 2 + 4)
  expect([box.right - send.right, box.bottom - send.bottom, send.width]).toEqual([12, 12, 32])
  expect(await target.locator('#plain [role="group"] > button').evaluateAll((nodes, limit) => nodes.every((node) => node.getBoundingClientRect().height === 44 && node.getBoundingClientRect().right <= limit), send.left)).toBe(true)
  await expect(target.locator('#rich .format-toggle')).toBeVisible()
  expect(await rect(target, '#rich .format-toggle')).toMatchObject({ width: 44, height: 44 })
  expect(await target.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test('with only the package stylesheets, the side panel docks beside the page, and covers it when modal', async ({ page: target }) => {
  await openAssistant(target, 1280)
  expect(await rect(target, 'main')).toMatchObject({ left: 0, width: 1280 - 34 * 16 })
  expect(await rect(target, '.side-panel')).toMatchObject({ right: 1280, top: 0, width: 34 * 16, height: 900 })
  // It stays in view while the page scrolls, and its own body scrolls under the header.
  await target.evaluate(() => window.scrollTo({ top: 600, behavior: 'instant' }))
  expect((await rect(target, '.side-panel')).top).toBe(0)
  expect(await target.locator('.pane-body').evaluate((node) => node.scrollHeight > node.clientHeight)).toBe(true)
  // The host sets the width; the page keeps 24rem and the panel 22rem.
  const width = async (value: string) => {
    await target.locator('.side-panel-frame').evaluate((node, size) => (node as HTMLElement).style.setProperty('--pane-width', size), value)
    return (await rect(target, '.side-panel')).width / 16
  }
  expect([await width('30rem'), await width('90rem'), await width('5rem')]).toEqual([30, 80 - 24, 22])
  await target.setViewportSize({ width: 1600, height: 900 })
  expect(await width('90rem')).toBe(60)
  await target.setViewportSize({ width: 1280, height: 900 })
  await target.locator('.side-panel').evaluate((node) => { node.hidden = true })
  expect((await rect(target, 'main')).width).toBe(1280)
  // In a native dialog, closed it shows nothing, and modal it fills the window at any width.
  await target.setViewportSize({ width: 320, height: 640 })
  await target.locator('.side-panel').evaluate((node) => {
    const dialog = document.createElement('dialog')
    dialog.className = 'side-panel'
    dialog.setAttribute('aria-modal', 'true')
    dialog.append(...node.childNodes)
    node.remove()
    document.body.append(dialog)
  })
  await expect(target.locator('.side-panel')).toBeHidden()
  const lock = () => target.evaluate(() => getComputedStyle(document.documentElement).overflowY)
  expect(await lock()).toBe('visible')
  await target.locator('dialog').evaluate((node: HTMLDialogElement) => node.showModal())
  // The page behind it does not scroll.
  expect(await lock()).toBe('hidden')
  expect(await rect(target, 'dialog')).toEqual({ left: 0, top: 0, right: 320, bottom: 640, width: 320, height: 640 })
  await expect(target.locator('.pane-resize')).toBeHidden()
  expect(await rect(target, '.pane-actions > .quiet-action')).toMatchObject({ width: 44, height: 44 })
  // The actions move together under a title that would drop below 12rem.
  const [title, actions] = [await rect(target, '.pane-title'), await rect(target, '.pane-actions')]
  expect(actions.top).toBeGreaterThanOrEqual(title.bottom)
  expect(actions.right).toBe(320 - 8)
  expect(await target.locator('dialog').evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
})

test('in an application, the page and the side panel scroll on their own, and the window does not', async ({ page: target }) => {
  await openAssistant(target, 1280, 500)
  const extra = (selector: string) => target.locator(selector).evaluate((node) => node.scrollHeight - node.clientHeight)
  expect(await extra('html')).toBeGreaterThan(0)
  await target.locator('.side-panel-frame').evaluate((node: HTMLElement) => { node.dataset.scroll = 'panes' })
  for (const height of [500, 320]) {
    await target.setViewportSize({ width: 1280, height })
    expect(await extra('html')).toBe(0)
    expect(await extra('.side-panel-frame > main')).toBeGreaterThan(0)
    expect(await extra('.pane-body')).toBeGreaterThan(0)
    expect((await rect(target, '.side-panel')).bottom).toBe(height)
  }
  // The wheel moves only the part under the pointer, to its end.
  const top = (selector: string) => target.locator(selector).evaluate((node) => Math.round(node.scrollTop))
  const [pageEnd, panelEnd] = [await extra('.side-panel-frame > main'), await extra('.pane-body')]
  await target.mouse.move(200, 200)
  await target.mouse.wheel(0, 9000)
  await expect.poll(() => top('.side-panel-frame > main')).toBe(pageEnd)
  expect(await top('.pane-body')).toBe(0)
  await target.mouse.move(1100, 200)
  await target.mouse.wheel(0, 9000)
  await expect.poll(() => top('.pane-body')).toBe(panelEnd)
  expect(await top('html')).toBe(0)
  // Under an app bar, the frame takes the height that is left.
  await target.evaluate(() => {
    document.body.style.cssText = 'display: flex; flex-direction: column; height: 100dvh; margin: 0'
    document.body.insertAdjacentHTML('afterbegin', '<div style="flex: none; height: 48px">App</div>')
  })
  expect(await extra('html')).toBe(0)
  expect(await rect(target, '.side-panel-frame')).toMatchObject({ top: 48, bottom: 320 })
  await target.locator('.side-panel').evaluate((node) => { node.hidden = true })
  expect(await extra('html')).toBe(0)
  expect((await rect(target, '.side-panel-frame > main')).width).toBe(1280)
  // On paper there is nothing to scroll.
  await target.emulateMedia({ media: 'print' })
  expect(await extra('.side-panel-frame > main')).toBe(0)
})

test('with only the package stylesheets, an entity row keeps its parts together and is one target over the whole row', async ({ page: target }) => {
  await target.setViewportSize({ width: 320, height: 800 })
  await openQuieter(target)
  const row = target.locator('#entities > li')
  const got = await row.evaluate((node) => {
    const box = (selector: string) => node.querySelector(selector)!.getBoundingClientRect()
    const cover = getComputedStyle(node.querySelector('a')!, '::after')
    return {
      tile: [box('.row-tile').width, box('.row-tile').height], below: box('.row-note').top >= box('.row-text').bottom - 1,
      beside: box('.row-tile').right <= box('.row-text').left, chevron: box('.row-end svg').top < box('.badge').bottom && box('.row-end svg').bottom > box('.badge').top,
      short: box('.row-main').height <= 4 * parseFloat(getComputedStyle(node.querySelector('.row-note')!).lineHeight) + 1,
      cover: [parseFloat(cover.width), parseFloat(cover.height)], row: [node.getBoundingClientRect().width, node.getBoundingClientRect().height],
      fits: node.scrollWidth <= node.clientWidth,
    }
  })
  expect(got).toMatchObject({ tile: [36, 36], below: true, beside: true, chevron: true, short: true, fits: true })
  expect(got.cover[0]).toBeCloseTo(got.row[0], 0)
  expect(got.cover[1]).toBeCloseTo(got.row[1], 0)
  await target.keyboard.press('Tab')
  await row.locator('a').focus()
  expect(await row.evaluate((node) => getComputedStyle(node).outlineStyle)).toBe('solid')
})
