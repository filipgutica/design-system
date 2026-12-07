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
