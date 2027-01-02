import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { tokens } from '@filipgutica/design-system'

// Behaviour of the catalogue shell in language/components.html: Find, the / shortcut, location
// tracking, the tablet drawer, the tab glide, the live slider's value, the page without JavaScript,
// overflow, forced colors, and axe.
const url = new URL('../../language/components.html', import.meta.url).href
const railLink = (page: Page, name: string) => page.locator('#rail .rail-list a', { hasText: new RegExp(`^${name}$`) })
const current = (page: Page) => page.locator('#rail [aria-current="location"]')

const controlHeights: Record<string, number> = { sm: 28, md: 32, lg: 36 }
const touchHeight = 44

// Measure compound controls at their visible boundary (the search and number field wrappers and choice label).
// Compact tool-call disclosures have their own recipe. The hover toolbar's own tests check its sizes.
const controlTargets = [
  '.btn', '.input', '.select', '.range', '.check', '.switch', '.toggle', '.search', '.number-field', '.multiselect',
  '.segmented', '.segmented > button', '.tab', '.radio-card', 'textarea',
  '[role="option"]', '.navlist a', '.crumbs a', '.chip[href]',
  '.overflow > button:not(.msg-tools *)', '.menu-list [role="menuitem"]', '.copy-link', '.page-head > .site-name',
  '.header a', '.actions > a:not(.btn)', 'button.copy', '.close', '.full', '.projects > summary', '.wrap-toggle',
  '.number-field > .quiet-action', '.combobox-toggle',
].join(', ')

const renderedControls = (page: Page) => page.locator(`:is(${controlTargets}):visible`).evaluateAll((elements) => elements.map((element) => {
  // The caption names the size independently of the attribute that keeps the specimen small.
  const caption = element.closest('.state')?.querySelector(':scope > .caption')?.textContent?.trim()
  const specimenSize = caption && /^(sm|md|lg)$/.test(caption) ? caption : undefined
  const label = element.id || element.getAttribute('aria-label') || element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 48)
  const { height, width } = element.getBoundingClientRect()
  return {
    label: `${element.tagName.toLowerCase()}.${element.getAttribute('class') ?? ''} ${label ?? ''}`.trim(),
    size: element.closest('[data-size]')?.getAttribute('data-size') ?? 'md',
    specimenSize,
    height,
    width,
    // Search and a few standalone compact actions use the small height on desktop.
    compact: element.matches('.search, .crumbs a, .overflow > button, .copy-link, .page-head > .site-name, .composer-box textarea'),
    // Header links are navigation rows at the control height, not the row height.
    row: element.matches('[role="option"], .navlist a, .menu-list [role="menuitem"]') && !element.matches('.page-head .strip a, .site-links a'),
    // The phone header samples and the phone frames show the touch size at every width.
    alwaysTouch: element.matches('.navlist.text-links a, .phone-head .projects > summary, .phone-head > .strip a, .composer-phone-demo .btn, .side-panel-phone-demo .btn'),
    // Toggle cards and padded menu triggers can grow to fit their contents.
    contentHeight: element.matches('.toggle, .btn.menu-glyph, .radio-card, textarea, .navlist a, .crumbs a'),
    textButton: element.matches('.btn.text'),
    chip: element.matches('.chip[href]'),
    option: element.matches('.segmented > button'),
    iconOption: element.matches('.segmented[data-icon-only] > button'),
    iconButton: element.matches('.btn[data-icon-only]'),
    // A small filled button draws 32px at touch widths, inside a 44px tap area.
    slimTouch: element.matches('.btn[data-size="sm"]:not(.ghost, .text)'),
    consoleSizedButton: element.matches('.btn[data-size]'),
    // The number field steppers and the combobox chevron are separate targets inside a field.
    touchSquare: element.matches('.number-field > .quiet-action, .combobox-toggle'),
  }
}))

const specimenBoxes = (controls: Awaited<ReturnType<typeof renderedControls>>) => controls
  .filter(({ specimenSize }) => specimenSize)
  .map(({ label, height }) => ({ label, height }))

for (const file of ['components.html', 'reference.html', 'product.html', 'docs.html', 'guide.html', 'visualizations/dashboard.html']) {
  for (const width of [1280, 800, 375]) {
    test(`${file} renders control sizes at ${width}px`, async ({ page }) => {
      const touch = width <= 800
      const measureAt = async (viewportWidth: number) => {
        await page.setViewportSize({ width: viewportWidth, height: 900 })
        await page.goto(new URL(file, url).href)
        const controls = await renderedControls(page)
        // At touch widths the application example shows its list or its detail, so measure both.
        if (file !== 'reference.html' || viewportWidth > 800) return controls
        await page.locator('#list [role="option"]').first().click()
        return [...controls, ...await renderedControls(page)]
      }
      const desktopSpecimens = touch && file === 'components.html' ? specimenBoxes(await measureAt(1280)) : null
      const controls = await measureAt(width)
      expect(controls.length).toBeGreaterThan(0)
      for (const control of controls) {
        const { label, specimenSize, height, option } = control
        // Desktop text buttons are inline actions with 4px padding and no fixed control height.
        if (!touch && control.textButton) continue
        const desktopHeight = control.compact ? 28 : control.row ? 36 : control.chip ? 24 : controlHeights[control.size]
        const target = specimenSize ? controlHeights[specimenSize] : control.slimTouch && (touch || control.alwaysTouch) ? 32 : touch || control.alwaysTouch ? touchHeight : desktopHeight
        // The track owns the control height. Each option is inset 2px from its top and bottom.
        const expected = target - (option ? 4 : 0)
        if (control.contentHeight) {
          expect.soft(height, label).toBeGreaterThanOrEqual(expected)
        } else {
          expect.soft(height, label).toBe(expected)
        }
        // A round control is a circle only on a square box, at every size and on touch.
        if (control.iconOption || control.iconButton) expect.soft(control.width, label).toBeCloseTo(height, 1)
        if (touch && control.touchSquare && !specimenSize) expect.soft(control.width, label).toBe(touchHeight)
        if (file === 'reference.html' && touch && (option || control.consoleSizedButton)) {
          expect.soft(control.width, label).toBeGreaterThanOrEqual(expected)
        }
      }
      if (desktopSpecimens) {
        expect(desktopSpecimens.length).toBeGreaterThan(0)
        expect(specimenBoxes(controls)).toEqual(desktopSpecimens)
      }
    })
  }
}

// A lone icon is a circle only on a button with its own fill. A see-through lone icon is a quiet action, a tile:
// an icon-only ghost or text button would look like one at rest and hover in a different shape.
for (const file of ['components.html', 'reference.html', 'product.html', 'docs.html']) {
  test(`${file} marks every icon-only button, and none is ghost or text`, async ({ page }) => {
    await page.goto(new URL(file, url).href)
    const problems = await page.locator('.btn').evaluateAll((buttons) => buttons.flatMap((button) => {
      const text = button.textContent?.trim() ?? ''
      const iconOnly = button.hasAttribute('data-icon-only')
      const name = button.getAttribute('aria-label') ?? text
      if (!text && !iconOnly) return [`${name}: no text and no data-icon-only`]
      if (iconOnly && text) return [`${name}: data-icon-only with text`]
      if (iconOnly && !button.getAttribute('aria-label')) return ['an icon-only button with no aria-label']
      if (iconOnly && button.matches('.ghost, .text')) return [`${name}: an icon-only ghost or text button`]
      return []
    }))
    expect(problems).toEqual([])
  })
}

// A flex row stretches its items to the tallest one; an icon-only button keeps its square box.
test('an icon-only button stays a circle in a row with a taller sibling', async ({ page }) => {
  await page.goto(url)
  const box = await page.locator('#button .btn[data-icon-only][aria-label="Send"]').first().evaluate((button) => {
    const row = document.createElement('div')
    row.style.display = 'flex'
    row.innerHTML = '<div style="height: 72px"></div>'
    document.querySelector('main')!.append(row)
    row.append(button)
    const { width, height } = button.getBoundingClientRect()
    return { width, height }
  })
  expect(box).toEqual({ width: 32, height: 32 })
})

test.describe('desktop', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('Find filters the rail and shows the empty state', async ({ page }) => {
    await page.goto(url)
    const find = page.locator('#find')
    await find.fill('tog')
    await expect(page.locator('#rail .rail-list a:visible')).toHaveText(['Switch', 'Toggle button', 'Segmented control'])
    await expect(page.locator('#find-count')).toHaveText('3 matches')
    await find.fill('tooltip')
    await expect(page.locator('#rail .rail-list a:visible')).toHaveCount(0)
    await expect(page.locator('#find-empty')).toBeVisible()
    await expect(page.locator('#find-empty q')).toHaveText('tooltip')
    await expect(page.locator('#find-count')).toHaveText('No matches')
    await page.locator('#find-clear').click()
    await expect(find).toBeFocused()
    await expect(page.locator('#find-empty')).toBeHidden()
    await expect(railLink(page, 'Button')).toBeVisible()
  })

  test('Enter goes to the first match, and Escape clears the query before it leaves the field', async ({ page }) => {
    await page.goto(url)
    const find = page.locator('#find')
    await find.fill('modal')
    await find.press('Escape')
    await expect(find).toHaveValue('')
    await expect(find).toBeFocused()
    await find.fill('modal')
    await find.press('Enter')
    await expect(page).toHaveURL(/#dialog$/)
    await expect(page.locator('#dialog')).toBeFocused()
  })

  test('/ focuses Find, types normally in a field, and does nothing once shortcuts are off', async ({ page }) => {
    await page.goto(url)
    await page.keyboard.press('/')
    await expect(page.locator('#find')).toBeFocused()
    const specimen = page.locator('#in-rest')
    await specimen.fill('')
    await specimen.press('/')
    await expect(specimen).toHaveValue('/')
    await page.locator('#shortcut-switch').click()
    await expect(page.locator('#shortcut-switch')).toHaveAttribute('aria-checked', 'false')
    await expect(page.locator('#find')).not.toHaveAttribute('aria-keyshortcuts')
    await expect(page.locator('#rail .find > .key')).toBeHidden()
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
    await page.keyboard.press('/')
    await expect(page.locator('#find')).not.toBeFocused()
    // The choice is saved.
    await page.reload()
    await expect(page.locator('#shortcut-switch')).toHaveAttribute('aria-checked', 'false')
  })

  test('the location follows a hash and scrolling', async ({ page }) => {
    await page.goto(`${url}#slider`)
    await expect(current(page)).toHaveText('Slider')
    // The jump glides, and Chromium finishes it over a wheel made on the way, so the reader scrolls once it lands.
    await page.evaluate(() => new Promise((done) => {
      addEventListener('scrollend', done, { once: true })
      location.hash = 'badge'
    }))
    await expect(current(page)).toHaveText('Badge')
    await page.mouse.move(900, 450)
    await page.mouse.wheel(0, 1600)
    await expect(current(page)).not.toHaveText('Badge')
    await page.locator('#dialog').evaluate((el) => el.scrollIntoView())
    await expect(current(page)).toHaveText('Dialog')
    // The current row stays in view inside the rail's own list.
    await page.locator('#page-type-and-helpers').evaluate((el) => el.scrollIntoView())
    await expect(current(page)).toHaveText('Page type and helpers')
    await expect(current(page)).toBeInViewport()
  })

  // Each glide check activates the tab and samples the animation in one evaluate, so a 300ms glide
  // cannot finish between the two.
  test('the tab fill glides to the new tab', async ({ page }) => {
    await page.goto(`${url}#tabs`)
    const list = page.getByRole('tablist', { name: 'Monitor', exact: true })
    const glide = await list.evaluate((el) => {
      el.querySelectorAll<HTMLElement>('[role="tab"]')[2].click()
      return { slide: (el as HTMLElement).dataset.slide, names: el.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName).sort() }
    })
    expect(glide).toEqual({ slide: 'right', names: ['glide-left', 'glide-right'] })
    await expect(list).not.toHaveAttribute('data-slide')
    await expect(list.getByRole('tab', { name: 'Settings' })).toHaveAttribute('aria-selected', 'true')
  })

  test('the live slider’s visible value follows the keyboard and the pointer', async ({ page }) => {
    await page.goto(`${url}#slider`)
    const slider = page.locator('#sl-rest')
    const value = page.locator('output[for="sl-rest"]')
    await expect(value).toHaveText('40%')
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(value).toHaveText('41%')
    const box = (await slider.boundingBox())!
    await page.mouse.click(box.x + box.width * 0.9, box.y + box.height / 2)
    const pointed = Number(await slider.inputValue())
    expect(pointed).toBeGreaterThan(80)
    await expect(value).toHaveText(`${pointed}%`)
  })

  test('a keyboard tab change glides too', async ({ page }) => {
    await page.goto(`${url}#tabs`)
    const list = page.getByRole('tablist', { name: 'Monitor', exact: true })
    const glide = await list.evaluate((el) => {
      const first = el.querySelector<HTMLElement>('[role="tab"]')!
      first.focus()
      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
      const names = el.getAnimations({ subtree: true }).map((a) => (a as CSSAnimation).animationName).filter((name) => name?.startsWith('glide-')).sort()
      return { slide: (el as HTMLElement).dataset.slide, focused: document.activeElement?.textContent, names }
    })
    expect(glide).toEqual({ slide: 'right', focused: 'Settings', names: ['glide-left', 'glide-right'] })
  })

  test('an interrupted glide starts from where the fill is', async ({ page }) => {
    await page.goto(`${url}#tabs`)
    const list = page.getByRole('tablist', { name: 'Monitor', exact: true })
    // Overview to Settings, then History one frame later. The fill is still near Overview, left of
    // History, so the second glide goes right; starting from Settings' own box would send it left.
    const slide = await list.evaluate(async (el) => {
      const [, history, settings] = el.querySelectorAll<HTMLElement>('[role="tab"]')
      settings.click()
      await new Promise((done) => requestAnimationFrame(done))
      history.click()
      return (el as HTMLElement).dataset.slide
    })
    expect(slide).toBe('right')
  })

  test('the skip links move focus to main and to the rail list', async ({ page }) => {
    await page.goto(url)
    await page.keyboard.press('Tab')
    await expect(page.locator('body > a.skip[href="#main"]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#main')).toBeFocused()
    await page.goto(`${url}?again`)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.locator('body > a.skip[href="#contents"]')).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page.locator('#contents')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(railLink(page, 'By purpose')).toBeFocused()
  })

  test('resizing moves the rail between the page and the drawer, and the pages and appearance stay in the header', async ({ page }) => {
    await page.goto(url)
    const where = () => page.evaluate(() => ({
      rail: document.getElementById('rail')!.parentElement!.id || document.getElementById('rail')!.parentElement!.className,
      pages: document.querySelector('nav[aria-label="Pages"]')!.parentElement!.className,
      appearance: document.querySelector('[aria-label="Appearance"]')!.parentElement!.className,
      trigger: document.getElementById('section-menu')!.hidden,
    }))
    const desktop = { rail: 'layout', pages: 'page-head', appearance: 'page-head', trigger: true }
    expect(await where()).toEqual(desktop)
    await page.setViewportSize({ width: 390, height: 844 })
    await expect.poll(where).toEqual({ rail: 'nav-drawer-body', pages: 'page-head', appearance: 'page-head', trigger: false })
    await page.locator('#section-menu').click()
    await expect(page.locator('#nav-drawer')).toBeVisible()
    await page.setViewportSize({ width: 1280, height: 900 })
    await expect.poll(where).toEqual(desktop)
    await expect(page.locator('#nav-drawer')).toBeHidden()
  })

  test('a resize keeps a jump whose landing the page bottom clamped', async ({ page }) => {
    // The page cannot scroll this target up to the inset, so the jump lands at the bottom and must still hold.
    // Widening the page shortens it, so the clamped landing moves and the page sits at the new one.
    await page.setViewportSize({ width: 1000, height: 2100 })
    await page.goto(`${url}#page-type-and-helpers`)
    await expect(current(page)).toHaveText('Page type and helpers')
    const before = await page.evaluate(() => scrollY)
    await page.setViewportSize({ width: 1280, height: 2100 })
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    expect(before - await page.evaluate(() => scrollY)).toBeGreaterThan(100)
    await expect(current(page)).toHaveText('Page type and helpers')
  })

  test('a resize keeps a jump whose smooth scroll is still on its way', async ({ page }) => {
    // The tokens.css base scrolls the page smoothly under normal motion. The resize
    // fires after the hash change, which measures the jump again, and before the scroll arrives.
    // The viewport is tall enough that the page bottom clamps the jump, below the target's own landing.
    await page.setViewportSize({ width: 1280, height: 2800 })
    await page.goto(url)
    const startY = await page.evaluate(async () => {
      const hashed = new Promise((done) => addEventListener('hashchange', done, { once: true }))
      document.querySelector<HTMLAnchorElement>('#rail a[href="#page-type-and-helpers"]')!.click()
      await hashed
      dispatchEvent(new Event('resize'))
      return scrollY
    })
    const bottom = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
    expect(startY).toBeLessThan(bottom - 1000)
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(bottom - 2)
    await expect(current(page)).toHaveText('Page type and helpers')
  })

  test('many small resizes during a jump do not move its landing', async ({ page }) => {
    // Each 1px resize is within the tolerance alone. Measuring the landing again on each one would let it drift
    // 40px, and the jump would then hold the row after the reader scrolls away.
    await page.setViewportSize({ width: 1280, height: 2800 })
    await page.goto(url)
    await page.evaluate(async () => {
      const hashed = new Promise((done) => addEventListener('hashchange', done, { once: true }))
      document.querySelector<HTMLAnchorElement>('#rail a[href="#page-type-and-helpers"]')!.click()
      await hashed
    })
    // A frame between resizes delivers each one as its own resize event; without it they coalesce into one.
    for (let shrink = 1; shrink <= 40; shrink++) {
      await page.setViewportSize({ width: 1280, height: 2800 - shrink })
      await page.evaluate(() => new Promise((done) => requestAnimationFrame(done)))
    }
    const settled = () => page.evaluate(async () => {
      const y = scrollY
      await new Promise((done) => setTimeout(done, 150))
      return scrollY === y
    })
    await expect.poll(settled).toBe(true)
    await page.evaluate(() => scrollBy({ top: 10, behavior: 'instant' }))
    await expect(current(page)).not.toHaveText('Page type and helpers')
  })
})

test('selected tabs, rows, and links draw nothing outside the box that hover fills', async ({ page }) => {
  await page.goto(url)
  const shadows = await page.evaluate(() => [
    ['tab', '#tabs .tab[aria-selected="true"]', '::before'],
    ['navigation row', '.navlist a[aria-current="page"]'],
    ['table row', '.table tbody tr[aria-selected="true"] > th', '::before'],
    ['list option', '.rows [role="option"][aria-selected="true"]'],
    ['open list row', '.rows > li[aria-current="true"]:not(.own *)'],
    ['open list row in your own message', '.own .rows > li[aria-current="true"]'],
  ].map(([name, selector, pseudo]) => [name, getComputedStyle(document.querySelector(selector!)!, pseudo).boxShadow]))
  // Only the last one lifts, because its fill is close to the bubble's.
  const lifted = shadows.pop()!
  expect(lifted[1]).not.toBe('none')
  expect(shadows).toEqual([['tab', 'none'], ['navigation row', 'none'], ['table row', 'none'], ['list option', 'none'], ['open list row', 'none']])
})

// At 801px the catalogue's five header links overflow the strip, which fades the edges it clips. A link
// reached with Tab scrolls fully into view, and clear of any fade still showing.
test('a header link reached with Tab scrolls clear of the strip’s faded edges', async ({ page }) => {
  await page.setViewportSize({ width: 801, height: 900 })
  await page.goto(url)
  const strip = page.locator('.page-head .strip')
  const links = strip.locator('a')
  await links.first().focus()
  for (let i = 1; i < await links.count(); i++) {
    await page.keyboard.press('Tab')
    await expect(links.nth(i)).toBeFocused()
    const label = await links.nth(i).textContent()
    await expect.poll(() => links.nth(i).evaluate((link) => {
      const list = link.parentElement!
      const clip = list.dataset.clip ?? ''
      const box = list.getBoundingClientRect()
      const row = link.getBoundingClientRect()
      return row.left >= box.left + (clip.includes('start') ? 24 : 0) - 0.5 && row.right <= box.right - (clip.includes('end') ? 24 : 0) + 0.5
    }), `${label} sits clear of the fades`).toBe(true)
  }
})

test.describe('reduced motion', () => {
  test.use({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' })

  test('the tab fill moves at once', async ({ page }) => {
    await page.goto(`${url}#tabs`)
    const list = page.getByRole('tablist', { name: 'Monitor', exact: true })
    const glide = await list.evaluate((el) => {
      el.querySelectorAll<HTMLElement>('[role="tab"]')[2].click()
      return { slide: (el as HTMLElement).dataset.slide, count: el.getAnimations({ subtree: true }).length }
    })
    expect(glide).toEqual({ slide: undefined, count: 0 })
  })
})

test.describe('tablet and phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  // Inert examples of a state grow like live controls; only a size specimen keeps its size.
  test('the trigger opens the drawer on the current row, and a link closes it and focuses the target', async ({ page }) => {
    await page.goto(`${url}#slider`)
    await expect(current(page)).toHaveText('Slider')
    await expect(page.locator('#section-menu')).toHaveText('Components: Slider')
    const scrolled = await page.evaluate(() => scrollY)
    // The trigger sits above the content, so it takes focus without scrolling, and Slider stays current.
    await page.locator('#section-menu').evaluate((button) => button.focus({ preventScroll: true }))
    await page.keyboard.press('Enter')
    const drawer = page.locator('#nav-drawer')
    await expect(drawer).toBeVisible()
    await expect(current(page)).toBeFocused()
    await expect(current(page)).toBeInViewport()
    expect(await page.evaluate(() => scrollY)).toBe(scrolled)
    // The drawer is named after the rail and holds Find, the rail's groups, and the shortcut switch.
    await expect(drawer.getByRole('heading', { name: 'Components', exact: true })).toBeVisible()
    await expect(drawer.locator('.rail > *:visible')).toHaveCount(3)
    await drawer.locator('a', { hasText: /^Dialog$/ }).click()
    await expect(drawer).toBeHidden()
    await expect(page.locator('#dialog')).toBeFocused()
    await expect(page.locator('#dialog')).toBeInViewport()
    await expect(page).toHaveURL(/#dialog$/)
  })

  test('a deep link keeps tracking once the rail moves into the drawer', async ({ page }) => {
    // The rail sits above main until the script moves it, so the landing is measured after the move.
    await page.goto(`${url}#slider`)
    await expect(current(page)).toHaveText('Slider')
    await expect(page.locator('#slider')).toBeInViewport()
    await page.mouse.move(200, 500)
    await page.mouse.wheel(0, 2000)
    await expect(current(page)).not.toHaveText('Slider')
  })

  test('a jump that a resize interrupts keeps tracking', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(`${url}#slider`)
    await expect(current(page)).toHaveText('Slider')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('#section-menu')).toBeVisible()
    await page.mouse.move(200, 500)
    await page.mouse.wheel(0, 2000)
    await expect(current(page)).not.toHaveText('Slider')
  })

  for (const width of [1280, 390, 320]) test(`the overflow menu follows the menu button pattern at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(`${url}#overflow-menu`)
    const trigger = page.getByRole('button', { name: 'More actions for API latency' })
    const menu = page.locator('#overflow-live')
    const item = (name: string) => menu.getByRole('menuitem', { name })
    // The trigger takes the quiet action's hover text colour over its muted rest.
    const textColor = await page.evaluate(() => {
      const probe = document.body.appendChild(document.createElement('i'))
      probe.style.color = 'var(--color-text)'
      const color = getComputedStyle(probe).color
      probe.remove()
      return color
    })
    await expect(page.locator('#overflow-menu .quiet-action.is-hover')).toHaveCSS('color', textColor)
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(menu).toBeVisible()
    // The open menu stays inside the viewport.
    const box = (await menu.boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    expect(box.y).toBeGreaterThanOrEqual(0)
    // The page scrolls by whole pixels, so an edge flush with the window can round past it by up to half of one.
    expect(box.y + box.height).toBeLessThanOrEqual(900.5)
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    await expect(item('Rename')).toBeFocused()
    // Arrows wrap and skip the disabled Export; Home, End, and a first letter move focus.
    await page.keyboard.press('ArrowDown')
    await expect(item('Duplicate')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(item('Delete…')).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await expect(item('Rename')).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(item('Delete…')).toBeFocused()
    await page.keyboard.press('Home')
    await expect(item('Rename')).toBeFocused()
    await page.keyboard.press('d')
    await expect(item('Duplicate')).toBeFocused()
    await page.keyboard.press('End')
    await expect(item('Delete…')).toBeFocused()
    // Escape closes it and returns focus to the trigger.
    await page.keyboard.press('Escape')
    await expect(menu).toBeHidden()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await expect(trigger).toBeFocused()
    // Up Arrow opens it on the last item; Tab closes it and moves on.
    await page.keyboard.press('ArrowUp')
    await expect(item('Delete…')).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(menu).toBeHidden()
    // Running an item closes the menu and returns focus to the trigger.
    await trigger.click()
    await item('Duplicate').click()
    await expect(menu).toBeHidden()
    await expect(trigger).toBeFocused()
    // A destructive item confirms in a dialog, which returns focus to the trigger when it closes.
    await trigger.click()
    await item('Delete…').click()
    await expect(page.locator('#live-dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('#live-dialog')).toBeHidden()
    await expect(trigger).toBeFocused()
    // A press outside closes it.
    await trigger.click()
    await page.mouse.click(5, 5)
    await expect(menu).toBeHidden()
  })

  test('the page behind an open drawer does not scroll, and keeps its place', async ({ page }) => {
    await page.goto(`${url}#badge`)
    await expect(current(page)).toHaveText('Badge')
    const before = await page.evaluate(() => scrollY)
    // The / shortcut opens the drawer where the reader is; the trigger itself sits at the top of the page.
    await page.keyboard.press('/')
    await expect(page.locator('#nav-drawer')).toBeVisible()
    // Wheel over the backdrop, to the right of the drawer, and give the scroll two frames to land.
    await page.mouse.move(370, 500)
    await page.mouse.wheel(0, 1000)
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
    expect(await page.evaluate(() => scrollY)).toBe(before)
    await expect(current(page)).toHaveText('Badge')
    await page.keyboard.press('Escape')
    await expect(page.locator('#nav-drawer')).toBeHidden()
    expect(await page.evaluate(() => scrollY)).toBe(before)
  })

  test('the skip link to the rail is left out, because the rail is in the drawer', async ({ page }) => {
    await page.goto(url)
    await expect(page.locator('a.skip[href="#contents"]')).toBeHidden()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Tab')
    await expect(page.locator('a.skip[href="#contents"]')).not.toBeFocused()
  })

  test('/ opens the drawer with Find focused, and neither it nor a tap on the trigger scrolls the page', async ({ page }) => {
    await page.goto(`${url}#badge`)
    const before = await page.evaluate(() => scrollY)
    expect(before).toBeGreaterThan(0)
    await page.keyboard.press('/')
    await expect(page.locator('#find')).toBeFocused()
    expect(await page.evaluate(() => scrollY)).toBe(before)
    await page.keyboard.press('Escape')
    await expect(page.locator('#nav-drawer')).toBeHidden()
    expect(await page.evaluate(() => scrollY)).toBe(before)
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }))
    await page.locator('#section-menu').click()
    await expect(page.locator('#nav-drawer')).toBeVisible()
    expect(await page.evaluate(() => scrollY)).toBe(0)
  })

  // The backdrop belongs to the dialog element, so a press on it is a press on the dialog outside the drawer's box.
  test.describe('outside the drawer', { tag: '@webkit' }, () => {
    test.use({ hasTouch: true })
    const outside = { x: 370, y: 500 }

    test('a tap or click outside closes the drawer and focuses the trigger, and a press that starts inside keeps it open', async ({ page }) => {
      await page.goto(url)
      const trigger = page.locator('#section-menu')
      const drawer = page.locator('#nav-drawer')
      const title = drawer.locator('.drawer-head h4')
      // Read at once: a drawer that starts to close stays visible while it slides out.
      const open = () => drawer.evaluate((dialog: HTMLDialogElement) => dialog.open && !('closing' in dialog.dataset))
      await trigger.click()
      await expect(drawer).toBeVisible()
      await title.tap()
      expect(await open()).toBe(true)
      // A drag from inside the drawer that ends outside it.
      const { x, y, width, height } = (await title.boundingBox())!
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      await page.mouse.move(outside.x, outside.y)
      await page.mouse.up()
      expect(await open()).toBe(true)
      await page.touchscreen.tap(outside.x, outside.y)
      await expect(drawer).toBeHidden()
      await expect(trigger).toBeFocused()
      await trigger.click()
      await expect(drawer).toBeVisible()
      await page.mouse.click(outside.x, outside.y)
      await expect(drawer).toBeHidden()
      await expect(trigger).toBeFocused()
    })

    for (const reducedMotion of ['no-preference', 'reduce'] as const) {
      test(`after a / open, a tap outside returns focus to the trigger without scrolling the page, with reduced motion ${reducedMotion}`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion })
        await page.goto(url)
        // Scrolled by the reader, not by a deep link: WebKit on Linux scrolls back to a link's target when the
        // drawer opens, whatever takes focus.
        await page.evaluate(() => new Promise((done) => { scrollTo({ top: 5000, behavior: 'instant' }); requestAnimationFrame(() => requestAnimationFrame(done)) }))
        const before = await page.evaluate(() => scrollY)
        expect(before).toBe(5000)
        await page.keyboard.press('/')
        await expect(page.locator('#find')).toBeFocused()
        expect(await page.evaluate(() => scrollY), 'the open scrolled the page').toBe(before)
        await page.touchscreen.tap(370, 500)
        await expect(page.locator('#nav-drawer')).toBeHidden()
        await expect(page.locator('#section-menu')).toBeFocused()
        expect(await page.evaluate(() => scrollY), 'the close scrolled the page').toBe(before)
      })
    }

    test('the live drawer specimen closes on a click outside and focuses its button', async ({ page }) => {
      await page.goto(url)
      const button = page.locator('#drawer [data-open="live-drawer"]')
      await button.click()
      await expect(page.locator('#live-drawer')).toBeVisible()
      await page.mouse.click(outside.x, outside.y)
      await expect(page.locator('#live-drawer')).toBeHidden()
      await expect(button).toBeFocused()
    })

    test('with reduced motion, a tap outside closes the drawer at once and does not reach the page behind it', async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(url)
      await page.locator('#section-menu').click()
      await expect(page.locator('#nav-drawer')).toBeVisible()
      await page.evaluate(() => {
        const reached: string[] = (window as unknown as { reached: string[] }).reached = []
        document.addEventListener('click', (e) => { if (!(e.target as Element).closest('dialog')) reached.push((e.target as Element).tagName) }, true)
      })
      await page.touchscreen.tap(outside.x, outside.y)
      await expect(page.locator('#nav-drawer')).toBeHidden()
      expect(await page.evaluate(() => (window as unknown as { reached: string[] }).reached)).toEqual([])
    })
  })
})

// The slideout: the drawer's layer from the trailing edge, for filters and detail, with a footer that stacks on phones.
test.describe('slideout', () => {
  const openSlideout = async (page: Page) => {
    await page.goto(url)
    const button = page.locator('[data-open="live-slideout"]')
    const slideout = page.locator('#live-slideout')
    await button.click()
    await expect(slideout).toBeVisible()
    // The slide in has finished, so the box is where it rests.
    await slideout.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)))
    return { button, slideout }
  }

  for (const width of [1280, 390]) {
    test.describe(`at ${width}px`, () => {
      test.use({ viewport: { width, height: 800 } })

      test('it sits on the trailing edge, full height, 75% wide up to 384px, and the page behind does not scroll', async ({ page }) => {
        const { slideout } = await openSlideout(page)
        const box = (await slideout.boundingBox())!
        // The fixed layer's box: the viewport, less any scrollbar gutter the page reserves.
        const viewport = await page.evaluate(() => {
          const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'position: fixed; inset: 0' }))
          const { right } = probe.getBoundingClientRect()
          probe.remove()
          return right
        })
        expect(box.x + box.width).toBe(viewport)
        expect(box.width).toBeCloseTo(Math.min(0.75 * viewport, 384), 1)
        expect(box.y).toBe(0)
        expect(box.height).toBe(800)
        expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe('hidden')
      })
    })
  }

  test('Escape and each footer action slide it out and return focus to the trigger', async ({ page }) => {
    const { button, slideout } = await openSlideout(page)
    await page.keyboard.press('Escape')
    await expect(slideout).toBeHidden()
    await expect(button).toBeFocused()
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).not.toBe('hidden')
    for (const name of ['Apply', 'Close filters']) {
      await button.click()
      await slideout.getByRole('button', { name }).click()
      await expect(slideout).toBeHidden()
      await expect(button).toBeFocused()
    }
  })

  test('Reset clears the filters and keeps it open', async ({ page }) => {
    const { slideout } = await openSlideout(page)
    const healthy = slideout.getByRole('checkbox', { name: 'Healthy' })
    await healthy.check()
    await slideout.getByRole('button', { name: 'Reset' }).click()
    await expect(healthy).not.toBeChecked()
    await expect(slideout).toBeVisible()
  })

  test('in a right-to-left page it rests on the trailing edge, the left', async ({ page }) => {
    await page.goto(url)
    await page.evaluate(() => { document.documentElement.dir = 'rtl' })
    await page.locator('[data-open="live-slideout"]').click()
    const slideout = page.locator('#live-slideout')
    await slideout.evaluate((el) => Promise.all(el.getAnimations().map((animation) => animation.finished)))
    expect((await slideout.boundingBox())!.x).toBe(0)
  })

  test.describe('on a phone', () => {
    test.use({ viewport: { width: 390, height: 844 } })

    test('the footer actions stack at full width, with the primary action last', async ({ page }) => {
      const { slideout } = await openSlideout(page)
      const foot = (await slideout.locator('.slideout-foot').boundingBox())!
      const [reset, apply] = await Promise.all(['Reset', 'Apply'].map(async (name) => (await slideout.getByRole('button', { name }).boundingBox())!))
      expect(apply.y).toBeGreaterThan(reset.y + reset.height - 1)
      for (const action of [reset, apply]) expect(action.width).toBeGreaterThan(foot.width - 2 * 16 - 3)
    })
  })

  test.describe('outside it', { tag: '@webkit' }, () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
    const outside = { x: 20, y: 400 }

    test('a tap or click outside closes it and focuses the trigger, and a press that starts inside keeps it open', async ({ page }) => {
      const { button, slideout } = await openSlideout(page)
      const title = slideout.locator('#live-slideout-title')
      const open = () => slideout.evaluate((dialog: HTMLDialogElement) => dialog.open && !('closing' in dialog.dataset))
      await title.tap()
      expect(await open()).toBe(true)
      // A drag from inside the slideout that ends outside it.
      const { x, y, width, height } = (await title.boundingBox())!
      await page.mouse.move(x + width / 2, y + height / 2)
      await page.mouse.down()
      await page.mouse.move(outside.x, outside.y)
      await page.mouse.up()
      expect(await open()).toBe(true)
      await page.touchscreen.tap(outside.x, outside.y)
      await expect(slideout).toBeHidden()
      await expect(button).toBeFocused()
      await button.click()
      await expect(slideout).toBeVisible()
      await page.mouse.click(outside.x, outside.y)
      await expect(slideout).toBeHidden()
      await expect(button).toBeFocused()
    })
  })
})

// The backdrop belongs to the dialog element, so a press on it is a press on the dialog outside the dialog's box.
// The dialogs are centred with a margin at both widths, so the top left corner is outside them.
test.describe('outside a dialog', { tag: '@webkit' }, () => {
  const outside = { x: 8, y: 8 }
  const open = async (page: Page, { opener = '[data-open="live-dialog"]', id = 'live-dialog' } = {}) => {
    await page.goto(url)
    const button = page.locator(opener)
    const dialog = page.locator(`#${id}`)
    await button.click()
    await expect(dialog).toBeVisible()
    const box = (await dialog.boundingBox())!
    expect(outside.x < box.x || outside.y < box.y, 'the outside point is inside the dialog').toBe(true)
    return { button, dialog }
  }

  for (const { input, viewport } of [
    { input: 'tap', viewport: { width: 390, height: 844 } },
    { input: 'click', viewport: { width: 1280, height: 900 } },
  ] as const) {
    test.describe(`${input} at ${viewport.width}px`, () => {
      test.use({ viewport, hasTouch: input === 'tap' })

      test(`a ${input} outside closes the dialog and focuses its button, and a press that starts inside keeps it open`, async ({ page }) => {
        const { button, dialog } = await open(page)
        const title = dialog.locator('#live-dialog-title')
        await (input === 'tap' ? title.tap() : title.click())
        await expect(dialog).toBeVisible()
        // A drag from inside the dialog that ends outside it.
        const { x, y, width, height } = (await title.boundingBox())!
        await page.mouse.move(x + width / 2, y + height / 2)
        await page.mouse.down()
        await page.mouse.move(outside.x, outside.y)
        await page.mouse.up()
        await expect(dialog).toBeVisible()
        await (input === 'tap' ? page.touchscreen.tap(outside.x, outside.y) : page.mouse.click(outside.x, outside.y))
        await expect(dialog).toBeHidden()
        await expect(button).toBeFocused()
      })

      test(`the viewer names the capture, fits the viewport, and a ${input} outside closes it and focuses its button`, async ({ page }) => {
        const { button, dialog } = await open(page, { opener: '[data-full-size]', id: 'capture-viewer' })
        await expect(dialog).toHaveAccessibleName('status capture')
        // The body is the one scroll region, named by the title; a viewer has no footer.
        await expect(dialog.getByRole('region', { name: 'status capture' })).toHaveAttribute('tabindex', '0')
        await expect(dialog.locator('.dialog-foot')).toHaveCount(0)
        const box = (await dialog.boundingBox())!
        expect(box.x).toBeGreaterThanOrEqual(0)
        expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
        expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
        await (input === 'tap' ? page.touchscreen.tap(outside.x, outside.y) : page.mouse.click(outside.x, outside.y))
        await expect(dialog).toBeHidden()
        await expect(button).toBeFocused()
      })
    })
  }

  test.describe('tap at 390px with reduced motion', () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' })

    test('a tap outside closes the dialog and does not reach the page behind it', async ({ page }) => {
      const { dialog } = await open(page)
      await page.evaluate(() => {
        const reached: string[] = (window as unknown as { reached: string[] }).reached = []
        document.addEventListener('click', (e) => { if (!(e.target as Element).closest('dialog')) reached.push((e.target as Element).tagName) }, true)
      })
      await page.touchscreen.tap(outside.x, outside.y)
      await expect(dialog).toBeHidden()
      expect(await page.evaluate(() => (window as unknown as { reached: string[] }).reached)).toEqual([])
    })
  })

  test.describe('viewer at 320px', () => {
    test.use({ viewport: { width: 320, height: 640 }, colorScheme: 'light' })

    test('a capture wider than the viewer keeps its text on the terminal background while the body scrolls', async ({ page }) => {
      const { dialog } = await open(page, { opener: '[data-full-size]', id: 'capture-viewer' })
      const body = dialog.getByRole('region', { name: 'status capture' })
      expect(await body.evaluate((element) => element.scrollWidth > element.clientWidth), 'the capture overflows the viewer').toBe(true)
      const { plate, text } = await dialog.locator('.screen').evaluate((element) => ({ plate: element.getBoundingClientRect().width, text: element.scrollWidth }))
      // scrollWidth rounds to whole pixels.
      expect(plate).toBeGreaterThan(text - 1)
    })
  })
})

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  for (const width of [390, 1280]) {
    test(`every link is visible and Find is hidden at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(url)
      const links = page.locator('#rail .rail-list a')
      expect(await links.count()).toBeGreaterThan(30)
      for (const link of await links.all()) await expect(link).toBeVisible()
      await expect(page.locator('#find')).toBeHidden()
      await expect(page.locator('#section-menu')).toBeHidden()
      for (const link of await page.locator('.page-head .strip a').all()) await expect(link).toBeVisible()
    })
  }
})

for (const width of [390, 720, 1280]) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(url)
    // Overflow is content wider than the page's box. The page reserves a scrollbar gutter, which a browser
    // with hidden scrollbars (headless Linux) leaves empty, so the difference can be negative there.
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
  })
}

// Rendered recipes. Contrast and corners are read from computed styles, so overrides, whitespace, and
// corner longhands settle as Chromium renders them. Every specimen is measured in each state class it
// shows (.is-hover, .is-active, .is-focus, aria-pressed).
const docText = async (page: Page, file: string) => {
  await page.goto(new URL(`../../language/${file}`, import.meta.url).href)
  return page.locator('body').innerText()
}

type Pair = { selector: string; min: number; textPseudo?: string; fillPseudo?: string; edge?: boolean }
const contrastPairs: Record<string, Pair> = {
  'every enabled primary button label': { selector: '.btn:not(.secondary, .ghost, .danger, .text):not(:disabled)', min: 4.5 },
  'every enabled danger button label': { selector: '.btn.danger:not(:disabled)', min: 4.5 },
  'every danger menu item': { selector: '.menu-list [role="menuitem"].danger', min: 4.5 },
  'every status badge label': { selector: '.badge:is(.success, .warning, .danger, .info)', min: 4.5 },
  'every message tag and resolution note, on its row': { selector: '.msg-head .tag', min: 4.5 },
  'the Agent badge on a selected message': { selector: '.msg[aria-current="true"] .msg-head .badge', min: 4.5 },
  'every link card title and detail, at rest and current': { selector: '.link-card:not(.is-hover) :is(.link-card-title, .link-card-detail)', min: 4.5 },
  'every selected list row\'s text and metadata': { selector: '.rows > li[aria-current="true"] > :is(.row-text, .row-meta)', min: 4.5 },
  'every task title, due line, and note': { selector: '.task-row :is(.task-title, .task-due, .task-note > span)', min: 4.5 },
  'every open task check’s edge, on its fill and on the page': { selector: '.task-check input:not(:checked)', edge: true, min: 3 },
  'every due preset label and time': { selector: '.due-presets > button > :is(span, time)', min: 4.5 },
  'every count card label and count': { selector: '.count-card > :is(.count-label, .count-value)', min: 4.5 },
  'the text of the reader’s own turns, on its bubble': { selector: '.turn.own .msg-body p', min: 4.5 },
  'every enabled toggle card label and description': { selector: '.toggle:not(:disabled) :is(.toggle-text, .toggle-text small)', min: 4.5 },
  'every selected segmented label on its thumb': { selector: '.segmented button[aria-pressed="true"]:not(:disabled)', fillPseudo: '::before', min: 4.5 },
  'shell command text on the code well': { selector: '.code.command .line', min: 4.5 },
  'every radio card preview, on its frame': { selector: '.radio-card .choice-preview', min: 3 },
  'the accent shell prompt on the code well': { selector: '.code.command .line', textPseudo: '::before', min: 3 },
  'every code block header label and Copy on the frame': { selector: '.code-head :is(b, .lang, .copy)', min: 4.5 },
  'every code block Copy at rest, in muted text': { selector: '.code .copy:not(.is-hover, [data-copied])', min: 4.5 },
  'every source line, line number, and syntax colour on its panel': { selector: '.code :is(.line, .ln, .k, .s, .n, .c)', min: 4.5 },
  'every focused field edge, on its fill and on the surface around it': { selector: ':is(.input, .select, .textarea, .search, .number-field).is-focus', edge: true, min: 3 },
}
// Each specimen's text (or edge) colour over the background colours stacked under it. Chromium computes
// colours as rgb() or color(srgb …); anything else throws, so a pair cannot pass unread. The helper does not
// model paint order: a background image in the stack, or a host background over a pseudo-element fill,
// makes the specimen fail as unmeasured.
const ratios = (page: Page, pair: Pair) => page.locator(pair.selector).evaluateAll((nodes, { textPseudo, fillPseudo, edge }) => {
  const parse = (value: string) => {
    const rgb = value.match(/^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/)
    if (rgb) return [Number(rgb[1]) / 255, Number(rgb[2]) / 255, Number(rgb[3]) / 255, rgb[4] === undefined ? 1 : Number(rgb[4])]
    const srgb = value.match(/^color\(srgb ([-\d.e]+) ([-\d.e]+) ([-\d.e]+)(?: \/ ([\d.]+))?\)$/)
    if (srgb) return [Number(srgb[1]), Number(srgb[2]), Number(srgb[3]), srgb[4] === undefined ? 1 : Number(srgb[4])]
    throw new Error(`unsupported colour: ${value}`)
  }
  const over = (top: number[], bottom: number[]) => [0, 1, 2].map((i) => top[i] * top[3] + bottom[i] * (1 - top[3])).concat(1)
  // The layers down to the first opaque one, innermost first; anything under that is hidden.
  const ground = (node: Element, pseudo?: string) => {
    const styles = pseudo ? [getComputedStyle(node, pseudo)] : []
    for (let el: Element | null = node; el; el = el.parentElement) styles.push(getComputedStyle(el))
    if (pseudo && (parse(styles[1].backgroundColor)[3] > 0 || styles[1].backgroundImage !== 'none')) {
      throw new Error(`a host background over the ${pseudo} fill: ${styles[1].backgroundColor} ${styles[1].backgroundImage}`)
    }
    const layers: number[][] = []
    for (const style of styles) {
      if (style.backgroundImage !== 'none') throw new Error(`a background image: ${style.backgroundImage}`)
      const colour = parse(style.backgroundColor)
      layers.push(colour)
      if (colour[3] === 1) break
    }
    return layers.reverse().reduce((below, layer) => over(layer, below), [1, 1, 1, 1])
  }
  const luminance = (c: number[]) => c.slice(0, 3).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  const ratio = (ink: number[], below: number[]) => {
    const [hi, lo] = [luminance(over(ink, below)), luminance(below)].sort((a, b) => b - a)
    return (hi + 0.05) / (lo + 0.05)
  }
  return nodes.flatMap((node, index) => {
    const name = `${node.className} #${index} "${node.textContent?.trim().slice(0, 24)}"`
    try {
      if (edge) {
        const ink = parse(getComputedStyle(node).borderTopColor)
        return [{ name: `${name} on its fill`, ratio: ratio(ink, ground(node)) }, { name: `${name} on its surface`, ratio: ratio(ink, ground(node.parentElement!)) }]
      }
      return [{ name, ratio: ratio(parse(getComputedStyle(node, textPseudo).color), ground(node, fillPseudo)) }]
    } catch (error) {
      return [{ name, ratio: Number.NaN, unmeasured: (error as Error).message }]
    }
  })
}, pair)
const below = (measured: { name: string; ratio: number; unmeasured?: string }[], min: number) => measured.filter(({ ratio }) => !(ratio >= min))
  .map(({ name, ratio, unmeasured }) => `${name}: ${unmeasured ? `unmeasured, ${unmeasured}` : `${ratio.toFixed(2)}:1`}`)

// Shape follows role (DESIGN.md, Surfaces): the rendered corners of each role's parts equal its token.
// The slider track and the select picker are engine pseudo-elements that computed styles cannot reach;
// the node literal-radius guard covers them.
const shapeRoles: Record<string, string[]> = {
  '--radius-control': ['.btn:not(.rail-summary, .menu-glyph, [data-icon-only])', '.quiet-action:not(.projects > summary, .msg-tools .quiet-action, .number-field > .quiet-action, .account-trigger)', '.segmented:not([data-icon-only])', '.msg-tools', '.task-swipe[data-swipe]', '.task-swipe-hint', '.task-archive'],
  // A lone icon that acts on its own fill: an icon-only button, on a square box.
  '--radius-circle': ['.btn[data-icon-only]', '.account-trigger > .avatar', '.app-sidebar-foot .face'],
  '--radius-pill': ['.stat-change', '.switch-track', '.toggle-track', '.switch-track::after', '.toggle-track::after', '.progress', '.score .pips i', '.badge', '.navlist a[aria-current="location"]::before', '.segmented[data-icon-only]'],
  '--radius-inline': ['.tab', '.navlist a:not(.projects .navlist a)', '.crumbs a', '.site-name', '.rows [role="option"]', '.rows > li', '.table tbody th[scope="row"]::before', '.table tbody .table-group th', '.msg', '.avatar:not(.account-trigger > .avatar)', ':is(.tool, .answered) > summary', '.account-trigger', '.app-identity > .mark', '.row-tile', '.task-open'],
  // Small marks inside text or a row: the checkbox, the keyboard key, and a mention.
  '--radius-mark': ['.check input:not([type="radio"])', '.key', '.mention', '.entity', '.stat-readout', '.row-check', '.msg-body :not(pre) > code', '.msg-body :is(li, li > p:first-child) > input[type="checkbox"]:first-child'],
  // One-line controls that are not actions take the field corner: the select, the project-menu trigger,
  // the labelled contents trigger at rest and pressed, its no-JavaScript summary, and the skip link.
  '--radius-field': ['.input', '.select', '.textarea', '.search', '.multiselect', '.number-field', '.number-field > .quiet-action', '.toggle', '.due-presets > button', '.pager a', '.projects > summary', '.menu-glyph', '.rail-summary', '.skip'],
  '--radius-panel': ['.picker', '.radio-card', '.alert', '.surface', '.card', '.stat', '.figure-plate', '.dialog', '.code:not(.example > .code)', '.example', '.capture', '.projects .navlist', '.menu-list', '.composer-box', '.tool-body', '.thread-demo', '.msg-body pre', '.appbar-demo', '.action-bar-demo', '.app-sidebar-demo', '.account-demo', '.account-panel', '.turn.own .msg-body', '.link-card', '.side-panel-demo', '.side-panel-phone-demo', '.undo-bar', '.count-card', '.entity-details'],
}
// Shapes that sit inside a rounded container are concentric with it: its radius minus the gap. Rows that sit
// --space-1 inside a panel, and a code block's source panel; and a segmented option and its thumb, --inset inside its track.
// Each radius resolves inside its container, where a local gap such as --inset is set.
const concentricShapes = [
  { radius: 'calc(var(--radius-panel) - var(--space-1))', container: 'body', selectors: ['.select option', '.picker li', '.projects .navlist a', '.menu-list [role="menuitem"]', '.account-action', '.code:not(.example > .code) > pre'] },
  { radius: 'calc(var(--radius-control) - var(--inset))', container: '.segmented:not([data-icon-only])', selectors: ['.segmented:not([data-icon-only]) button', '.segmented:not([data-icon-only]) button::before'] },
  { radius: 'calc(var(--radius-control) - var(--space-1))', container: 'body', selectors: ['.msg-tools .quiet-action'] },
  // A choice badge, its count, and the buttons beside them sit --space-1 inside the field.
  { radius: 'calc(var(--radius-field) - var(--space-1))', container: 'body', selectors: ['.choice', '.choice-count', '.choice-remove', '.choices-clear'] },
  // A chip is as tall as a segmented option and takes its corner, so it does not read as a pill.
  { radius: 'calc(var(--radius-control) - 2px)', container: 'body', selectors: ['.chip'] },
  { radius: 'calc(var(--radius-panel) - 13px)', container: 'body', selectors: ['.radio-card .choice-preview'] },
  // Icon-only: round options in a pill track. A px radius keeps the thumb a pill, not an ellipse, while it glides.
  { radius: 'calc(var(--radius-pill) - var(--inset))', container: '.segmented[data-icon-only]', selectors: ['.segmented[data-icon-only] button', '.segmented[data-icon-only] button::before'] },
]
// Every rounded rectangle is a squircle, and a pill, a circle, or a 50% corner is truly round. The base corner's
// specimen in reference.html is the plain round corner the token names.
const cornerShapeProblems = (page: Page) => page.evaluate(() => [...document.querySelectorAll('body *')].flatMap((node) => [null, '::before', '::after'].flatMap((pseudo) => {
  const style = getComputedStyle(node, pseudo)
  if ((pseudo && style.content === 'none') || node.matches('[data-token="--radius-base"] > .shape-box')) return []
  const names = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'] as const
  const corners = names.map((name) => [style[`border${name}Radius`], style.getPropertyValue(`corner-${name.replace(/(?!^)[A-Z]/, '-$&').toLowerCase()}-shape`)])
  const wrong = corners.filter(([radius, shape]) => radius !== '0px' && shape !== (radius.endsWith('%') || Number.parseFloat(radius) > 900 ? 'superellipse(1)' : 'superellipse(1.6)'))
  return wrong.length === 0 ? [] : [`${node.tagName.toLowerCase()}${[...node.classList].map((name) => `.${name}`).join('')}${pseudo ?? ''}: ${wrong[0].join(' ')}`]
})))
const shapeProblems = (page: Page) => page.evaluate(({ roles, concentric }) => {
  const corners = (style: CSSStyleDeclaration) => [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].join(' ')
  const problems = new Set<string>()
  const resolve = (radius: string, container: string) => {
    const probe = document.querySelector(container)?.appendChild(document.createElement('i'))
    if (!probe) {
      problems.add(`${radius}: no ${container} to resolve it in`)
      return ''
    }
    probe.style.borderRadius = radius
    const value = getComputedStyle(probe).borderTopLeftRadius
    probe.remove()
    // An unset gap makes the calc() invalid, which computes to 0px and would match a thumb with no corner.
    if (value === '0px') problems.add(`${radius}: resolves to 0px in ${container}`)
    return value
  }
  const expected = [
    // A role token can be a calc() of --radius-base, so it resolves through a probe as a length, as the corners do.
    ...Object.entries(roles).flatMap(([token, list]) => {
      const value = resolve(`var(${token})`, 'body')
      return list.map((selector) => [selector, value])
    }),
    ...concentric.flatMap(({ radius, container, selectors }) => {
      const value = resolve(radius, container)
      return selectors.map((selector) => [selector, value])
    }),
  ].map(([selector, value]) => ({ base: selector.replace(/::[\w-]+$/, ''), pseudo: selector.match(/::[\w-]+$/)?.[0] ?? null, selector, value }))
  for (const { base, pseudo, selector, value } of expected) {
    const nodes = [...document.querySelectorAll(base)]
    if (nodes.length === 0) problems.add(`${selector}: no specimen`)
    for (const node of nodes) {
      const got = corners(getComputedStyle(node, pseudo))
      if (got !== `${value} ${value} ${value} ${value}`) problems.add(`${selector}: ${got}, not ${value}`)
    }
  }
  // Any other corner is none, round, or the corners of the shape it fills.
  for (const node of document.querySelectorAll('body *')) {
    for (const pseudo of [null, '::before', '::after']) {
      const got = corners(getComputedStyle(node, pseudo))
      const host = pseudo ? node : node.parentElement
      if (got === '0px 0px 0px 0px' || got === '50% 50% 50% 50%' || (host && got === corners(getComputedStyle(host)))) continue
      if (expected.some((rule) => rule.pseudo === pseudo && node.matches(rule.base))) continue
      problems.add(`${node.tagName.toLowerCase()}${[...node.classList].map((name) => `.${name}`).join('')}${pseudo ?? ''}: ${got}, with no role`)
    }
  }
  return [...problems]
}, { roles: shapeRoles, concentric: concentricShapes })

// Every theme in tokens.json, the default first. Each one renders the recipes with its theme file loaded
// after tokens.css on :root, as a consumer loads it.
const { themes } = tokens
const openInTheme = async (page: Page, theme: string) => {
  await page.goto(url)
  await page.addStyleTag({ url: new URL(`../../dist/themes/${theme}.css`, import.meta.url).href })
  // The new hue starts each control's colour transition from the default one; measure where they end.
  // Only transitions: the busy spinner's animation never ends.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((animation) => animation instanceof CSSTransition).map((animation) => animation.finished)))
}

test.describe('rendered recipes', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(colorScheme, () => {
      test.use({ colorScheme })

      for (const theme of Object.keys(themes) as (keyof typeof themes)[]) {
        test.describe(theme, () => {
          // A list opened from a dialog once had the dialog's own fill, and on some phones no shadow, so nothing showed where it ended.
          test('floating layer: a list, a menu, and a panel stand apart from a dialog by their fill or edge, without a shadow', async ({ page }) => {
            await openInTheme(page, theme)
            const layers = await page.evaluate(() => {
              const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
              // The colours as the browser draws them, each over the one before, so a transparent edge shows the fill.
              const luminance = (...colours: string[]) => {
                context.clearRect(0, 0, 1, 1)
                for (const colour of colours) {
                  context.fillStyle = colour
                  context.fillRect(0, 0, 1, 1)
                }
                const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data].map((part) => (part / 255 <= 0.04045 ? part / 255 / 12.92 : ((part / 255 + 0.055) / 1.055) ** 2.4))
                return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
              }
              const contrast = (one: number, two: number) => (Math.max(one, two) + 0.05) / (Math.min(one, two) + 0.05)
              const fillOf = (element: Element) => getComputedStyle(element).backgroundColor
              const dialog = luminance(fillOf(document.querySelector('#dialog .dialog')!))
              return ['.picker:has(.is-hover)', '.menu-list:has(.is-highlight)', '.account-panel', '.projects .navlist', '.undo-bar', '.msg-tools', '.entity-open > .entity-details'].map((selector) => {
                const layer = document.querySelector<HTMLElement>(selector)!
                const fill = fillOf(layer)
                const row = layer.querySelector(':is(li, button):is(.is-hover, .is-highlight)')
                const rule = layer.querySelector('[role="separator"]')
                return {
                  selector,
                  width: getComputedStyle(layer).borderTopWidth,
                  edge: contrast(luminance(fill, getComputedStyle(layer).borderTopColor), dialog),
                  fill: contrast(luminance(fill), dialog),
                  row: row && !layer.matches('.msg-tools') ? contrast(luminance(fill, fillOf(row)), luminance(fill)) : null,
                  rule: rule ? contrast(luminance(fill, getComputedStyle(rule).borderTopColor), luminance(fill)) : null,
                }
              })
            })
            for (const { selector, width, edge, fill, row, rule } of layers) {
              expect(width, `${selector} edge width`).toBe('1px')
              expect(edge, `${selector} edge on a dialog`).toBeGreaterThan(1.5)
              // Paper leaves little room above a dialog, so in light the edge does the work.
              if (colorScheme === 'dark') expect(fill, `${selector} fill on a dialog`).toBeGreaterThan(1.12)
              if (row !== null) expect(row, `${selector} hovered row`).toBeGreaterThan(1.07)
              if (rule !== null) expect(rule, `${selector} divider`).toBeGreaterThan(1.2)
            }
            expect(layers.filter(({ row }) => row !== null).length).toBeGreaterThan(1)
            expect(layers.filter(({ rule }) => rule !== null).length).toBeGreaterThan(1)
          })

          test('the theme file sets the accent and the tokens that follow it to its tokens.json values', async ({ page }) => {
            await openInTheme(page, theme)
            const names = ['color-project', 'color-accent', 'color-focus', 'color-nav-current-text']
            const rendered = await page.evaluate((list) => list.map((name) => {
              const probe = document.createElement('i')
              probe.style.color = `var(--${name})`
              document.body.append(probe)
              const value = getComputedStyle(probe).color
              probe.remove()
              return value
            }), names)
            const expected = await page.evaluate((list) => list.map((value) => {
              const probe = document.createElement('i')
              probe.style.color = value
              document.body.append(probe)
              const out = getComputedStyle(probe).color
              probe.remove()
              return out
            }), names.map((name) => themes[theme][colorScheme][name as keyof (typeof themes)[typeof theme]['light']]))
            expect(rendered).toEqual(expected)
          })

          for (const [name, pair] of Object.entries(contrastPairs)) {
            test(`contrast: ${name} reaches ${pair.min}:1`, async ({ page }) => {
              await openInTheme(page, theme)
              const measured = await ratios(page, pair)
              expect(measured.length).toBeGreaterThan(0)
              expect(below(measured, pair.min)).toEqual([])
            })
          }

          test('each component renders the corner radius of its role, and no other part has one', async ({ page }) => {
            await openInTheme(page, theme)
            expect(await shapeProblems(page)).toEqual([])
          })
        })
      }

      test('contrast: the toggle card ratios in decisions.md match the render', async ({ page }) => {
        const row = (await docText(page, 'decisions.md')).split('\n').find((line) => line.startsWith('| Toggle card |'))
        await page.goto(url)
        // The one card with a description is the live one: press it, with no transition to sample midway.
        await page.addStyleTag({ content: '.toggle { transition: none; }' })
        await page.locator('.toggle:has(small)').evaluate((node) => node.setAttribute('aria-pressed', 'true'))
        const measured = await ratios(page, { selector: '.toggle:has(small) :is(.toggle-text, .toggle-text small)', min: 0 })
        expect(measured).toHaveLength(2)
        expect(below(measured, 0)).toEqual([])
        for (const { ratio } of measured) expect(row).toContain(`${ratio.toFixed(2)}:1`)
      })
    })
  }

  test('the contrast check fails a hover rule that hides the primary label', async ({ page }) => {
    await page.goto(url)
    await page.addStyleTag({ content: '.btn:is(:hover, .is-hover):not(:disabled) { color: var(--color-button-hover); }' })
    expect(below(await ratios(page, contrastPairs['every enabled primary button label']), 4.5)).toEqual([expect.stringMatching(/^btn is-hover #\d+ ".*": 1\.00:1$/)])
  })

  test('the contrast check fails a fill it cannot measure: a background image, or a host background over a pseudo-element fill', async ({ page }) => {
    await page.goto(url)
    await page.addStyleTag({ content: `.btn:is(:hover, .is-hover):not(:disabled) { background-image: linear-gradient(var(--color-accent-text), var(--color-accent-text)); }
      .segmented button[aria-pressed="true"] { background: var(--color-segmented-current-text); }` })
    expect(below(await ratios(page, contrastPairs['every enabled primary button label']), 4.5)).toEqual([expect.stringMatching(/^btn is-hover #\d+ ".*": unmeasured, a background image: linear-gradient/)])
    const segmented = below(await ratios(page, contrastPairs['every selected segmented label on its thumb']), 4.5)
    expect(segmented.length).toBeGreaterThan(0)
    for (const line of segmented) expect(line).toMatch(/unmeasured, a host background over the ::before fill/)
    await page.addStyleTag({ content: `.segmented button[aria-pressed="true"] { background: linear-gradient(var(--color-segmented-current-text), var(--color-segmented-current-text)); }` })
    const imaged = below(await ratios(page, contrastPairs['every selected segmented label on its thumb']), 4.5)
    expect(imaged).toHaveLength(segmented.length)
    for (const line of imaged) expect(line).toMatch(/unmeasured, a host background over the ::before fill: rgba\(0, 0, 0, 0\) linear-gradient/)
  })

  test('the DESIGN.md shape table names each role token with its value', async ({ page }) => {
    const table = [...(await docText(page, 'DESIGN.md')).matchAll(/^\s*\| [^|]+ \| (Pill|Circle|\d+px) \| `(--radius-[\w-]+)` \|/gm)].map(([, shape, token]) => [token, shape])
    expect(table.map(([token]) => token).sort()).toEqual(Object.keys(shapeRoles).sort())
    await page.goto(url)
    // Resolved as a length on a probe: a role token can be a calc() of --radius-base.
    const resolved = () => page.evaluate((tokens) => tokens.map((token) => {
      const probe = document.body.appendChild(document.createElement('i'))
      probe.style.borderRadius = `var(${token})`
      const value = getComputedStyle(probe).borderTopLeftRadius
      probe.remove()
      return value
    }), table.map(([token]) => token))
    // The table gives the plain round corners; where the browser draws squircles, --corner-scale lengthens each one.
    const scaled = (shape: string, scale: number) => (shape === 'Pill' || shape === 'Circle' ? '999px' : `${Number.parseFloat(shape) * scale}px`)
    expect(await resolved()).toEqual(table.map(([, shape]) => scaled(shape, 1.4)))
    await page.addStyleTag({ content: ':root { --corner-scale: 1; }' })
    expect(await resolved()).toEqual(table.map(([, shape]) => scaled(shape, 1)))
  })

  for (const name of ['components.html', 'reference.html', 'guide.html', 'docs.html', 'product.html', 'visualizations/dashboard.html']) {
    test(`${name}: a rounded rectangle is a squircle, and a pill, a circle, and a 50% mark are round`, async ({ page }) => {
      await page.goto(new URL(name, url).href)
      expect(await cornerShapeProblems(page)).toEqual([])
    })
  }

  test('the select picker is a squircle, and the corner shape check catches a squircle pill and a round rectangle', async ({ page }) => {
    await page.goto(url)
    expect(await page.locator('.select').first().evaluate((node) => getComputedStyle(node, '::picker(select)').getPropertyValue('corner-top-left-shape'))).toBe('superellipse(1.6)')
    await page.addStyleTag({ content: '.badge, .check input[type="radio"] { corner-shape: superellipse(1.6) } .card { corner-shape: round }' })
    const problems = await cornerShapeProblems(page)
    expect(problems).toContain('span.badge: 999px superellipse(1.6)')
    expect(problems).toContain('input: 50% superellipse(1.6)')
    expect(problems.some((line) => /\.card: 21px superellipse\(1\)$/.test(line))).toBe(true)
  })


  test('the shape check catches a role override, a corner longhand, and a radius with no role', async ({ page }) => {
    await page.goto(url)
    // Control, inline, and field share one corner, so the planted override takes a token of another value.
    await page.addStyleTag({ content: '.tab{border-radius:var(--radius-panel)} .key { border-top-left-radius: var(--radius-pill) } .purpose { border-radius: var(--radius-control) }' })
    const problems = await shapeProblems(page)
    expect(problems).toContain('.tab: 21px 21px 21px 21px, not 14px')
    expect(problems).toContain('.key: 999px 7px 7px 7px, not 7px')
    expect(problems).toContain('p.purpose: 14px 14px 14px 14px, with no role')
  })
})

// In forced colors a fill takes the system background, and an SVG keeps the colour it sets. The badge's tone
// dot and the alert's status icon must still draw, in the system text colour of their label.
for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`forced colors, ${colorScheme}`, () => {
    test.use({ forcedColors: 'active', colorScheme, viewport: { width: 1280, height: 900 } })

    test('each status badge keeps its tone dot in the label colour', async ({ page }) => {
      await page.goto(url)
      const badges = await page.locator('#badge .badge:is(.success, .warning, .danger, .info)').evaluateAll((items) => items.map((item) => ({
        text: getComputedStyle(item).color,
        dot: getComputedStyle(item, '::before').backgroundColor,
        canvas: getComputedStyle(document.body).backgroundColor,
      })))
      expect(badges).toHaveLength(4)
      for (const { text, dot, canvas } of badges) {
        expect(dot).toBe(text)
        expect(dot).not.toBe(canvas)
      }
    })

    test('each alert icon takes the alert text colour', async ({ page }) => {
      await page.goto(url)
      const alerts = await page.locator('#alert .alert').evaluateAll((items) => items.map((item) => ({
        text: getComputedStyle(item).color,
        icon: getComputedStyle(item.querySelector('.icon')!).color,
      })))
      expect(alerts).toHaveLength(6)
      for (const { text, icon } of alerts) expect(icon).toBe(text)
    })

    // Each expected system colour is read from a probe, as the Wrap lines check does.
    test('the number field signs take the button text colour, and a disabled sign the disabled colour', async ({ page }) => {
      await page.goto(url)
      const signs = await page.locator('#nf-min').evaluate((input) => {
        const system = (name: string) => {
          const probe = document.body.appendChild(document.createElement('i'))
          probe.style.color = name
          const colour = getComputedStyle(probe).color
          probe.remove()
          return colour
        }
        const [down, up] = [...input.parentElement!.querySelectorAll('button')].map((button) => getComputedStyle(button.querySelector('.icon')!).color)
        return { down, up, buttonText: system('ButtonText'), grayText: system('GrayText') }
      })
      expect(signs.up).toBe(signs.buttonText)
      expect(signs.down).toBe(signs.grayText)
    })

    test('the combobox active option keeps a Highlight ring inside its edge', async ({ page }) => {
      await page.goto(url)
      const ring = await page.locator('#cb-open-list [data-active]').evaluate((option) => {
        const probe = document.body.appendChild(document.createElement('i'))
        probe.style.color = 'Highlight'
        const highlight = getComputedStyle(probe).color
        probe.remove()
        const style = getComputedStyle(option)
        return { highlight, colour: style.outlineColor, style: style.outlineStyle, offset: parseFloat(style.outlineOffset) }
      })
      expect(ring.colour).toBe(ring.highlight)
      expect(ring.style).toBe('solid')
      expect(ring.offset).toBeLessThan(0)
    })
  })
}

// The live number fields and combobox in components.html. Each locale block checks that the page reads back
// what its own formatter writes.
for (const { locale, quantity, weight, quantityUp } of [
  { locale: 'de-DE', quantity: '1.200', weight: '12,5', quantityUp: '1.201' },
  { locale: 'ar-EG', quantity: '١٬٢٠٠', weight: '١٢٫٥', quantityUp: '١٬٢٠١' },
]) {
  test.describe(`number field in ${locale}`, () => {
    test.use({ locale })

    test('the seed values keep their numbers, and a step reads the shown digits', async ({ page }) => {
      await page.goto(`${url}#number-field`)
      await expect(page.locator('#nf-live')).toHaveValue(quantity)
      await expect(page.locator('#nf-live')).toHaveAttribute('aria-valuenow', '1200')
      await expect(page.locator('#nf-weight')).toHaveValue(weight)
      await expect(page.locator('#nf-weight')).toHaveAttribute('aria-valuenow', '12.5')
      await page.locator('#nf-live').press('ArrowUp')
      await expect(page.locator('#nf-live')).toHaveValue(quantityUp)
      await expect(page.locator('#nf-live')).toHaveAttribute('aria-valuenow', '1201')
      // A negative number as the locale writes it, direction marks included, reads as a number and clamps to the minimum.
      const minusOne = await page.evaluate(() => new Intl.NumberFormat().format(-1))
      await page.locator('#nf-weight').fill(minusOne)
      await page.locator('#nf-weight').press('Tab')
      await expect(page.locator('#nf-weight')).toHaveAttribute('aria-valuenow', '0')
    })
  })
}

test.describe('live record fields', () => {
  test.use({ locale: 'en-US' })

  test('a typed fraction keeps its digits in the field, the value, and the value text', async ({ page }) => {
    await page.goto(`${url}#number-field`)
    const weight = page.locator('#nf-weight')
    await weight.fill('3.1234')
    await weight.press('Tab')
    await expect(weight).toHaveValue('3.1234')
    await expect(weight).toHaveAttribute('aria-valuenow', '3.1234')
    await expect(weight).toHaveAttribute('aria-valuetext', '3.1234 kg')
    // Committing a typed value keeps every digit; only a step rounds.
    await weight.fill('0.0000001')
    await weight.press('Tab')
    await expect(weight).toHaveValue('0.0000001')
    await expect(weight).toHaveAttribute('aria-valuenow', '1e-7')
    await expect(weight).toHaveAttribute('aria-valuetext', '0.0000001 kg')
    // Past the digits the field can show, all three agree on what it shows.
    await weight.fill('0.000000000000000000001')
    await weight.press('Tab')
    await expect(weight).toHaveValue('0')
    await expect(weight).toHaveAttribute('aria-valuenow', '0')
    await expect(weight).toHaveAttribute('aria-valuetext', '0 kg')
  })

  test('typing a number in range updates the value, its text, and both buttons; other text changes none', async ({ page }) => {
    await page.goto(`${url}#number-field`)
    const weight = page.locator('#nf-weight')
    const [down, up] = [page.getByRole('button', { name: 'Decrease weight' }), page.getByRole('button', { name: 'Increase weight' })]
    await weight.fill('0')
    await expect(weight).toHaveAttribute('aria-valuenow', '0')
    await expect(weight).toHaveAttribute('aria-valuetext', '0 kg')
    await expect(down).toBeDisabled()
    await expect(up).toBeEnabled()
    await weight.fill('1')
    await expect(down).toBeEnabled()
    for (const text of ['600', 'abc', '']) {
      await weight.fill(text)
      await expect(weight).toHaveAttribute('aria-valuenow', '1')
      await expect(weight).toHaveAttribute('aria-valuetext', '1 kg')
      await expect(down).toBeEnabled()
      await expect(up).toBeEnabled()
    }
    // A step starts from the number the field last showed, not from the last committed one.
    await weight.fill('0')
    await weight.fill('abc')
    await weight.press('ArrowUp')
    await expect(weight).toHaveAttribute('aria-valuenow', '0.5')
  })

  test('each stepper takes clicks over the field edge it spans', async ({ page }) => {
    await page.setViewportSize({ width: 768, height: 900 })
    await page.goto(`${url}#number-field`)
    for (const [name, outer] of [['Decrease quantity', 'left'], ['Increase quantity', 'right']] as const) {
      const button = page.locator('[data-live-number]').first().getByRole('button', { name })
      await button.scrollIntoViewIfNeeded()
      const missed = await button.evaluate((element, outer) => {
        const box = element.getBoundingClientRect()
        const [middleX, middleY] = [box.left + box.width / 2, box.top + box.height / 2]
        // The outer side, top, and bottom lie on the field's 1px edge.
        const points = [[outer === 'left' ? box.left + 0.5 : box.right - 0.5, middleY], [middleX, box.top + 0.5], [middleX, box.bottom - 0.5]]
        return points.filter(([x, y]) => !element.contains(document.elementFromPoint(x, y)))
      }, outer)
      expect(missed, name).toEqual([])
    }
  })

  test('the multiselect keeps its parts on one line inside the field', async ({ page }) => {
    await page.goto(url)
    for (const width of [1280, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.locator('.multiselect').evaluateAll((fields) => fields.flatMap((field) => {
        const box = field.getBoundingClientRect()
        const id = field.querySelector('input')?.id
        // Only the long-label specimen has a cut label: where two badges do not fit, a count stands in.
        const cut = [...field.querySelectorAll('.choice-label')].filter((label) => label.scrollWidth > label.clientWidth && id !== 'ms-long')
        const outside = [...field.children].filter((part) => part.checkVisibility()).filter((part) => {
          const { left, right, top, bottom } = part.getBoundingClientRect()
          return left < box.left || right > box.right + 0.5 || top < box.top || bottom > box.bottom
        })
        // A drawing that hides a badge has no room for it beside the others and the input's 12px.
        const badges = [...field.querySelectorAll<HTMLElement>('.choice')]
        const hidden = badges.filter((badge) => !badge.checkVisibility())
        const stand = field.querySelector<HTMLElement>('.at-narrow')
        if (hidden.length && stand) {
          stand.style.display = 'none'
          for (const badge of badges) badge.style.cssText = 'display: inline-flex; flex-shrink: 0'
        }
        const fits = hidden.length > 0 && field.scrollWidth <= field.clientWidth ? hidden : []
        for (const part of [...badges, ...(stand ? [stand] : [])]) part.removeAttribute('style')
        return [...cut, ...outside, ...fits].map((part) => `${id}: ${part.className || part.tagName}`)
      }))).toEqual([])
    }
  })

  test('leaving the combobox keeps the choice, even when the text names another option', async ({ page }) => {
    await page.goto(`${url}#combobox`)
    const input = page.locator('#cb-live')
    await input.fill('Hex nut M6')
    await input.press('Tab')
    await expect(input).toHaveValue('Hex bolt M8')
    await expect(page.locator('#cb-live-list [aria-selected="true"]')).toHaveText(['Hex bolt M8'])
  })

  test('the first Escape closes the list and puts the chosen label back; the second clears the text and the choice', async ({ page }) => {
    await page.goto(`${url}#combobox`)
    const input = page.locator('#cb-live')
    await input.fill('nut')
    await expect(input).toHaveAttribute('aria-expanded', 'true')
    await input.press('Escape')
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await expect(input).toHaveValue('Hex bolt M8')
    await input.press('Escape')
    await expect(input).toHaveValue('')
    await expect(page.locator('#cb-live-list [aria-selected="true"]')).toHaveCount(0)
    // A list the chevron closed still leaves typed text, so the first Escape puts the label back.
    await page.reload()
    await input.fill('nut')
    await page.locator('[data-live-combobox] .combobox-toggle').click()
    await expect(input).toHaveAttribute('aria-expanded', 'false')
    await input.press('Escape')
    await expect(input).toHaveValue('Hex bolt M8')
    await expect(page.locator('#cb-live-list [aria-selected="true"]')).toHaveText(['Hex bolt M8'])
  })

  test('the chosen option is named without its check, and the field autocompletes from a list', async ({ page }) => {
    await page.goto(`${url}#combobox`)
    const input = page.locator('#cb-live')
    await expect(input).toHaveAttribute('aria-autocomplete', 'list')
    await input.press('ArrowDown')
    await expect(page.locator('#cb-live-list').getByRole('option', { name: 'Hex bolt M8', exact: true })).toHaveAttribute('aria-selected', 'true')
  })

  // fit-content(12rem) caps the column only at a term's min-content width, so a term must be able to wrap anywhere.
  test('an unbroken description list term keeps the term column at 12rem', async ({ page }) => {
    await page.goto(`${url}#description-list`)
    const width = await page.locator('#description-list .state.wide .description-list').evaluate((list) => {
      list.querySelector('dt')!.textContent = 'Supplierreferencewithoutanyspaceinit'
      return list.querySelector('dt')!.getBoundingClientRect().width
    })
    expect(width).toBeLessThanOrEqual(192)
  })

  test('a narrow description list keeps each term beside its value, with a line between pairs', async ({ page }) => {
    await page.goto(`${url}#description-list`)
    const pairs = await page.locator('#description-list .state.narrow .description-list > div').evaluateAll((divs) => divs.map((div) => {
      const [term, value] = [...div.children].map((child) => child.getBoundingClientRect())
      return { beside: value!.left > term!.right, sameLine: value!.top < term!.bottom, line: getComputedStyle(div).borderTopWidth }
    }))
    expect(pairs).toEqual(Array(4).fill({ beside: true, sameLine: true, line: '1px' }))
  })

  for (const width of [320, 390]) test(`a narrow row reads as words, with no second column and nothing past its edges, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(`${url}#table`)
    // Where each slot is drawn, from the edges of the row's text. What only a screen reader gets is 1px wide.
    const read = (name: string) => page.getByRole('table', { name, exact: true, includeHidden: true }).locator('tbody tr').evaluateAll((rows) => rows.map((row) => {
      const edge = row.getBoundingClientRect()
      const padding = parseFloat(getComputedStyle(row).paddingInlineStart)
      const cells = [...row.children].filter((cell) => cell.getBoundingClientRect().width > 1).map((cell) => {
        const drawn = [cell, ...cell.querySelectorAll('*')].map((node) => node.getBoundingClientRect()).filter((box) => box.width > 1)
        const text = document.createRange()
        text.selectNodeContents(cell)
        return { spare: Math.round(cell.getBoundingClientRect().right - text.getBoundingClientRect().right), slot: (cell as HTMLElement).dataset.rowSlot ?? (cell.tagName === 'TH' ? 'name' : 'pair'), left: Math.round(Math.min(...drawn.map((box) => box.left)) - edge.left - padding), right: Math.round(edge.right - padding - Math.max(...drawn.map((box) => box.right))), top: drawn[0]!.top, bottom: drawn[0]!.bottom }
      })
      return { overflow: row.scrollWidth - row.clientWidth, cells }
    }))
    for (const name of ['Sites, narrow', 'Parts to ship, narrow', 'Parts to pick, narrow']) for (const { overflow, cells } of await read(name)) {
      expect(overflow, name).toBe(0)
      const at = (slot: string) => cells.filter((cell) => cell.slot === slot)
      const [title] = at('name')
      for (const { left, right } of cells) expect(Math.min(left, right), name).toBeGreaterThanOrEqual(0)
      // A pair is as wide as its label and its value. In a column of labels it has room to spare.
      for (const { spare } of at('pair')) expect(spare, `${name}: a label is right beside its value`).toBe(0)
      for (const state of at('end')) {
        expect(state.right, `${name}: the state ends at the edge`).toBe(0)
        expect(state.top, `${name}: the state is on the name's line`).toBeLessThan(title!.bottom)
      }
      // Each line starts at one edge, below the line before it.
      let line = title!
      for (const slot of ['main', 'quiet', 'pair', 'input']) {
        const [first] = at(slot)
        if (!first) continue
        expect(first.left, `${name}: ${slot} starts at the edge`).toBe(0)
        expect(first.top, `${name}: ${slot} is below`).toBeGreaterThanOrEqual(line.bottom - 2)
        line = first
      }
    }
  })

  test('a name whose longest word leaves no room wraps, and its state goes to the next line, still at the end', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(`${url}#table`)
    const row = page.getByRole('table', { name: 'Sites, narrow', includeHidden: true }).locator('tbody tr').nth(1)
    await row.locator('th a').evaluate((name) => { name.textContent = 'Warehousewithoutanyspaceinitsverylongname' })
    const { overflow, name, state, end } = await row.evaluate((tr) => {
      const box = tr.querySelector('[data-row-slot="end"]')!.getBoundingClientRect()
      return { overflow: tr.scrollWidth - tr.clientWidth, name: tr.querySelector('th')!.getBoundingClientRect().bottom, state: box.top, end: tr.getBoundingClientRect().right - parseFloat(getComputedStyle(tr).paddingInlineEnd) - box.right }
    })
    expect(overflow).toBe(0)
    expect(state).toBeGreaterThanOrEqual(name)
    expect(end).toBeCloseTo(0, 0)
  })

  test('at 320px the usual state is plain text, and a group heading is as wide as its rows', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(`${url}#table`)
    await expect(page.getByRole('table', { name: 'Monitors', exact: true }).getByRole('row', { name: /^API latency/ }).getByText('Passing')).toBeVisible()
    const widths = await page.locator('#table .table-group').evaluateAll((groups) => groups.map((group) => [group.firstElementChild!.getBoundingClientRect().width, group.nextElementSibling!.getBoundingClientRect().width]))
    for (const [heading, row] of widths) expect(heading).toBe(row)
    await page.setViewportSize({ width: 1280, height: 800 })
    await expect(page.locator('#table .state.wide').first().getByText('Passing').first()).toBeHidden()
  })

  test('a narrow row keeps every value for a screen reader, once', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(`${url}#table`)
    // A pinned example is inert, so nothing in it has a role.
    await page.locator('#table .state.narrow').evaluateAll((all) => { for (const each of all) each.removeAttribute('inert') })
    await expect(page.getByRole('table', { name: 'Sites, narrow' })).toMatchAriaSnapshot(`
      - table "Sites, narrow":
        - rowgroup:
          - row "Site Town Manager Status Bays"
        - rowgroup:
          - row "North yard Halvorsen Bay Ada Lovelace Open 14"
          - row "Depot 4 Rizford Alan Turing Closed 6"
          - row "Old mill overflow store Port Ellery Katherine Johnson Open 22"
    `)
    const ship = page.getByRole('table', { name: 'Parts to ship, narrow' }).getByRole('row', { name: /^Pump seal/ })
    await expect(ship.getByRole('cell')).toHaveCount(6)
    await expect(ship).toHaveAccessibleName(/^Pump seal Aisle 1, bay 7 PS-0047 6 4 2 /)
    await expect(ship.getByRole('spinbutton', { name: 'Ship now, Pump seal' })).toHaveAccessibleDescription('4 of 6 ready')
    await expect(page.locator('#ship-bolt')).toHaveAttribute('aria-valuenow', '1200')
    // The field has room for a large number.
    expect(await page.locator('#ship-bolt').evaluate((input) => input.scrollWidth - input.clientWidth)).toBe(0)
  })

  for (const which of ['wide', 'phone']) test(`a focused field stays clear of the action bar, ${which}`, async ({ page }) => {
    await page.goto(`${url}#action-bar`)
    const frame = page.getByRole('region', { name: `Order, ${which}` })
    await frame.focus()
    const overhang = await frame.evaluate((node) => node.querySelector('.action-bar')!.getBoundingClientRect().bottom - node.getBoundingClientRect().bottom)
    expect(Math.abs(overhang), 'the bar is at the bottom of the frame').toBeLessThanOrEqual(1)
    for (const name of ['Customer', 'Contact', 'Street', 'City', 'Parcels', 'Reference']) {
      await page.keyboard.press('Tab')
      const field = frame.getByLabel(name)
      await expect(field).toBeFocused()
      const gap = await field.evaluate((node) => node.closest('.action-bar-demo')!.querySelector('.action-bar')!.getBoundingClientRect().top - node.getBoundingClientRect().bottom)
      expect(gap, name).toBeGreaterThan(0)
    }
  })

  for (const width of [320, 390, 600]) test(`on a phone the action bar is one row, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto(`${url}#action-bar`)
    for (const bar of await page.locator('.action-bar').all()) {
      const { bottoms, bar: box, frame } = await bar.evaluate((node) => ({
        bottoms: [...node.children].map((child) => Math.round(child.getBoundingClientRect().bottom)),
        bar: node.getBoundingClientRect().width, frame: node.parentElement!.clientWidth,
      }))
      expect(bottoms).toEqual([bottoms[0], bottoms[0]])
      expect(box).toBe(frame)
    }
  })
})

test.describe('app search', () => {
  const live = (page: Page) => page.locator('#live-app-search')
  const names = (page: Page) => live(page).locator('a:visible').allTextContents()

  test('it finds every kind, arrow keys move through the kinds, and Enter opens the chosen or the first result', { tag: '@webkit' }, async ({ page }) => {
    await page.goto(url)
    const [wide, bar] = [0, 1].map((at) => page.locator('#app-search [data-search-page]').nth(at))
    const input = live(page).getByRole('searchbox')
    const title = wide.locator('h4')
    await wide.getByRole('button', { name: 'Search projects, people, and files' }).click()
    await expect(input).toBeFocused()
    await input.pressSequentially('garden')
    await expect(live(page).getByRole('status')).toHaveText('3 results')
    await expect(live(page).locator('h5:visible')).toHaveText(['Projects', 'People', 'Files'])
    expect(await names(page)).toEqual(['Garden survey', 'Sam Lee', 'Garden plan.pdf'])
    await expect(live(page).getByRole('link', { name: 'Sam Lee' })).toHaveAccessibleDescription('Surveyor · Garden survey')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await expect(live(page).getByRole('link', { name: 'Sam Lee' })).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await page.keyboard.press('ArrowUp')
    await expect(input).toBeFocused()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await expect(live(page)).toBeHidden()
    await expect(title).toHaveText('Sam Lee')
    await expect(title).toBeFocused()

    await bar.getByRole('button', { name: 'Search' }).click()
    await expect(input).toHaveValue('')
    await input.pressSequentially('shelf')
    await page.keyboard.press('Enter')
    await expect(bar.locator('h4')).toHaveText('Shelf drawings.pdf')
    await expect(title).toHaveText('Sam Lee')
  })

  test('Ctrl K and ⌘K open it, and one Escape closes it with words in the field and returns focus', { tag: '@webkit' }, async ({ page }) => {
    await page.goto(url)
    const from = page.locator('#app-search .copy-link')
    await from.focus()
    for (const keys of ['Control+k', 'Meta+k']) {
      await page.keyboard.press(keys)
      await expect(live(page).getByRole('searchbox')).toBeFocused()
      await page.keyboard.type('zebra')
      await expect(live(page).getByRole('status')).toHaveText('No results for “zebra”.')
      await page.keyboard.press('Enter')
      await expect(live(page)).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(live(page)).toBeHidden()
      await expect(from).toBeFocused()
    }
  })

  test('the field stays still as results come and go, and on a phone the dialog starts at the top edge', async ({ page }) => {
    for (const [width, height, top] of [[1280, 800, 96], [390, 800, 0], [390, 390, 0], [390, 220, 0]]) {
      await page.setViewportSize({ width, height })
      await page.goto(url)
      await page.locator('#app-search button.search').click()
      const input = live(page).getByRole('searchbox')
      const before = (await input.boundingBox())!.y
      await input.fill('garden')
      await expect(live(page).locator('a:visible')).toHaveCount(3)
      for (let i = 0; i < 3; i += 1) await page.keyboard.press('ArrowDown')
      await expect(live(page).getByRole('link', { name: 'Garden plan.pdf' })).toBeInViewport({ ratio: height > 300 ? 1 : 0.5 })
      expect((await input.boundingBox())!.y).toBe(before)
      expect((await live(page).boundingBox())!.y).toBeCloseTo(top, 0)
    }
  })
})

// The code block is a frame that holds the header, with the source in a panel --space-1 inside it on the
// other sides. A live example's source is flush with its frame and is left out.
test.describe('entity badge', () => {
  const live = (page: Page) => page.locator('#entity-badge [data-live-entity]').first()

  test('its details open on a resting pointer, stay while the pointer is on them, and close after it leaves', async ({ page }) => {
    await page.goto(`${url}#entity-badge`)
    const details = live(page).locator('.entity-details')
    await live(page).locator('button').hover()
    await expect(details).toBeVisible()
    await details.hover()
    await page.waitForTimeout(400)
    await expect(details).toBeVisible()
    await page.mouse.move(2, 2)
    await expect(details).toBeHidden()
  })

  test('they open on keyboard focus, keep focus on the badge, and close on Escape and on leaving', async ({ page }) => {
    await page.goto(url)
    const badge = live(page).locator('button')
    const details = live(page).locator('.entity-details')
    await page.locator('#entity-badge .copy-link').focus()
    await page.keyboard.press('Tab')
    await expect(badge).toBeFocused()
    await expect(badge).toHaveAttribute('aria-expanded', 'true')
    await expect(details).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(details).toBeHidden()
    await expect(badge).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(details).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(details).toBeHidden()
  })

  test('in a table that scrolls, the details of the last row are whole, and they follow the badge', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 840 })
    await page.goto(url)
    const row = page.locator('#entity-badge .table-scroll [data-live-entity]')
    await row.locator('button').click()
    const seen = () => row.evaluate((wrap) => {
      const details = wrap.querySelector('.entity-details')!
      const [at, box] = [wrap.querySelector('button')!, details].map((part) => part.getBoundingClientRect())
      const inside = [[box.left + 20, box.top + 8], [box.left + 20, box.bottom - 8]].every(([x, y]) => details.contains(document.elementFromPoint(x, y)))
      return { inside, gap: Math.round(Math.max(box.top - at.bottom, at.top - box.bottom)) }
    })
    expect(await seen()).toEqual({ inside: true, gap: 4 })
    await row.evaluate((wrap) => scrollBy({ top: wrap.getBoundingClientRect().bottom - innerHeight + 5, behavior: 'instant' }))
    await expect.poll(seen).toEqual({ inside: true, gap: 4 })
  })

  for (const how of ['a press', 'keyboard focus']) test(`the details close when their table scrolls the badge out of view, opened by ${how}`, async ({ page }) => {
    await page.goto(url)
    const scroller = page.locator('#entity-badge .table-scroll')
    const badge = scroller.locator('[data-live-entity] button')
    await scroller.evaluate((box) => {
      box.style.cssText += 'max-height: 160px; overflow-y: auto;'
      box.append(Object.assign(document.createElement('div'), { style: 'height: 400px' }))
    })
    await badge.scrollIntoViewIfNeeded()
    if (how === 'a press') await badge.click()
    else await badge.focus()
    await scroller.evaluate((box) => box.scrollTo({ top: 20, behavior: 'instant' }))
    await page.waitForTimeout(200)
    await expect(badge).toHaveAttribute('aria-expanded', 'true')
    await scroller.evaluate((box) => box.scrollTo({ top: 400, behavior: 'instant' }))
    await expect(badge).toHaveAttribute('aria-expanded', 'false')
    await expect(scroller.locator('.entity-details')).toBeHidden()
  })

  test('with the pointer on the badge, Enter still closes the details, and Escape closes them before what is around them', async ({ page }) => {
    await page.goto(url)
    const badge = live(page).locator('button')
    const details = live(page).locator('.entity-details')
    await page.locator('#entity-badge .copy-link').focus()
    await badge.hover()
    await page.keyboard.press('Tab')
    await expect(details).toBeVisible()
    await page.keyboard.press('Enter')
    await expect(details).toBeHidden()
    await page.evaluate(() => document.addEventListener('keydown', (e) => { if (e.key === 'Escape') document.body.dataset.escaped = 'true' }))
    await page.keyboard.press('Enter')
    await page.keyboard.press('Escape')
    await expect(details).toBeHidden()
    expect(await page.evaluate(() => document.body.dataset.escaped)).toBeUndefined()
  })

  test('the badge alone names the agent and whom it acts for, in a button and in a row that is one link', async ({ page }) => {
    await page.goto(url)
    await expect(live(page).getByRole('button')).toHaveAccessibleName('Agent (Claude Code, on behalf of Sam Lee)')
    await expect(page.locator('#entity-badge .rows .entity').first()).toHaveText('Agent (Claude Code, on behalf of Sam Lee)')
    await expect(page.locator('#entity-badge .rows :is(a, button).entity')).toHaveCount(0)
  })

  test('who and when share a line, and every badge is one line that stays in its container', { tag: '@webkit' }, async ({ page }) => {
    await page.goto(url)
    for (const width of [1280, 375, 320]) {
      await page.setViewportSize({ width, height: 900 })
      const lines = await page.locator('#entity-badge .entity-line:has(time)').evaluateAll((items) => items.map((line) => {
        const [badge, time] = [line.querySelector('.entity')!, line.querySelector('time')!].map((part) => part.getBoundingClientRect())
        return Math.abs((badge.top + badge.bottom) - (time.top + time.bottom)) / 2
      }))
      expect(lines).toHaveLength(2)
      for (const apart of lines) expect(apart).toBeLessThan(4)
      const badges = await page.locator('#entity-badge .entity').evaluateAll((items) => items.map((badge) => {
        const name = badge.querySelector('.entity-name')!
        const [box, around] = [badge, badge.closest('.state')!].map((part) => part.getBoundingClientRect())
        return { cut: name.scrollWidth > name.clientWidth, mark: getComputedStyle(name).textOverflow, long: Boolean(badge.closest('[data-long-name]')), tall: box.height > 24, out: box.right > around.right + 0.5 }
      }))
      // Only the two names that are wider than their container are cut.
      expect(badges.filter(({ cut, mark }) => cut && mark === 'ellipsis')).toHaveLength(2)
      expect(badges.every(({ cut, long, tall, out }) => cut === long && !tall && !out)).toBe(true)
    }
  })

  test('a name that is cut shows whole on hover, focus, and a press, and a link shows it without giving up its page', async ({ page }) => {
    await page.goto(url)
    const [person, app] = [0, 1].map((n) => page.locator('#entity-badge [data-long-name] [data-live-entity]').nth(n))
    await expect(person.getByRole('button')).toHaveAccessibleName('Alexandria Montgomery-Featherstone')
    await person.getByRole('button').click()
    await expect(person.locator('.entity-details')).toHaveText('Alexandria Montgomery-Featherstone')
    await expect(person.locator('.entity-details')).toBeVisible()
    // Also a number without a place to break.
    expect(await person.locator('.entity-details').evaluate((box) => {
      box.querySelector('strong')!.textContent = '4471902233817264'.repeat(3)
      return { open: box.clientWidth > 0, over: box.scrollWidth - box.clientWidth }
    })).toEqual({ open: true, over: 0 })
    await page.setViewportSize({ width: 320, height: 800 })
    await page.keyboard.press('Tab')
    await expect(person.locator('.entity-details')).toBeHidden()
    await expect(app.getByRole('link')).toBeFocused()
    await expect(app.locator('.entity-details')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(app.locator('.entity-details')).toBeHidden()
    await app.getByRole('link').hover()
    await expect(app.locator('.entity-details')).toBeVisible()
    await app.getByRole('link').click()
    await expect(page.locator('#entity-page:target')).toBeInViewport()
  })

  test('a tap opens the details, a tap outside closes them, and two lines of taps never overlap', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 375, height: 800 }, hasTouch: true })
    const page = await context.newPage()
    await page.goto(`${url}#entity-badge`)
    const details = live(page).locator('.entity-details')
    await live(page).locator('button').tap()
    await expect(details).toBeVisible()
    await page.waitForTimeout(400)
    await expect(details).toBeVisible()
    await page.locator('#entity-badge .purpose').tap()
    await expect(details).toBeHidden()
    const line = page.locator('#entity-badge .entity-line:has(a + a, [data-live-entity] a):not([data-long-name] *)')
    await line.evaluate((text) => { text.style.width = '11rem' })
    const taps = await line.locator('a.entity').evaluateAll((links) => links.map((link) => {
      const { top, bottom } = link.getBoundingClientRect()
      const inset = parseFloat(getComputedStyle(link, '::after').top)
      return { top: top + 1 + inset, bottom: bottom - 1 - inset }
    }))
    expect(taps.every(({ top, bottom }) => bottom - top >= 24)).toBe(true)
    const [app, client] = taps
    expect(client.top).toBeGreaterThan(app.top)
    expect(client.top).toBeGreaterThanOrEqual(app.bottom - 0.5)
    await context.close()
  })

  test('in forced colors the icon takes the name’s colour and the badge keeps an edge', async ({ browser }) => {
    const context = await browser.newContext({ forcedColors: 'active' })
    const page = await context.newPage()
    await page.goto(url)
    const badges = await page.locator('#entity-badge .entity').evaluateAll((items) => items.map((item) => ({
      name: getComputedStyle(item.querySelector('.entity-name')!).color,
      icon: getComputedStyle(item.querySelector('.icon')!).color,
      edge: getComputedStyle(item).borderTopColor,
      canvas: getComputedStyle(document.body).backgroundColor,
    })))
    for (const { name, icon, edge, canvas } of badges) {
      expect(icon).toBe(name)
      expect(edge).not.toBe(canvas)
    }
    await context.close()
  })
})

test('the code block source panel is 4px inside its frame, with concentric corners', async ({ page }) => {
  await page.goto(url)
  const blocks = await page.locator('.code:not(.example > .code)').evaluateAll((frames) => frames.map((frame) => {
    const pre = frame.querySelector(':scope > pre')!
    const head = frame.querySelector(':scope > .code-head')
    const [outer, panel] = [frame.getBoundingClientRect(), pre.getBoundingClientRect()]
    const border = parseFloat(getComputedStyle(frame).borderTopWidth)
    return {
      head: !!head,
      frame: getComputedStyle(frame).borderRadius,
      panel: getComputedStyle(pre).borderRadius,
      top: head ? panel.top - head.getBoundingClientRect().bottom : panel.top - outer.top - border,
      left: panel.left - outer.left - border,
      bottom: outer.bottom - panel.bottom - border,
      // In a compact block Copy sits beside the panel, --space-1 away, as the frame is on the other sides.
      right: head ? outer.right - panel.right - border : frame.querySelector(':scope > .copy')!.getBoundingClientRect().left - panel.right,
    }
  }))
  // Source and shell specimens, with and without a header, on the same code well.
  expect(blocks.filter(({ head }) => head).length).toBeGreaterThanOrEqual(2)
  expect(blocks.filter(({ head }) => !head).length).toBeGreaterThanOrEqual(3)
  // Under a header the panel meets the header; without one it sits 4px below the frame's edge.
  for (const block of blocks) expect(block).toEqual({ head: block.head, frame: '21px', panel: '17px', top: block.head ? 0 : 4, left: 4, bottom: 4, right: 4 })
})

// A segmented control lines up with the buttons beside it: at each size its track is a same-size button's height,
// and the pressed option, which is its own thumb, sits as far from the track's top edge as from its bottom edge.
// Its label sits centred in the option too, measured in Inter, which the catalogue does not load itself.
test.describe('segmented control alignment', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  const sizes = [
    { size: 'sm', track: '#segmented-control .segmented[data-size="sm"]', button: '#button .btn[data-size="sm"]' },
    { size: 'md', track: '#segmented-control .segmented[aria-label="View"]', button: '#button .btn[data-size="md"]' },
    { size: 'lg', track: '#segmented-control .segmented[data-size="lg"]', button: '#button .btn[data-size="lg"]' },
  ]
  for (const { size, track, button } of sizes) {
    test(`${size}: the track is a button's height, and the pressed option and its label sit centred`, async ({ page }) => {
      await page.goto(url)
      await page.addStyleTag({ url: new URL('../../fonts/fonts.css', import.meta.url).href })
      await page.evaluate(async () => {
        await Promise.all(['400 1rem "Inter"', '500 1rem "Inter"'].map((font) => document.fonts.load(font)))
        await document.fonts.ready
      })
      expect(await page.evaluate(() => [...document.fonts].some((face) => face.family.includes('Inter') && face.status === 'loaded'))).toBe(true)
      const [trackHeight, buttonHeight] = await Promise.all([page.locator(track).first(), page.locator(button).first()]
        .map((node) => node.evaluate((element) => element.getBoundingClientRect().height)))
      expect(Math.abs(trackHeight - buttonHeight), `track ${trackHeight}px, button ${buttonHeight}px`).toBeLessThan(0.5)
      const gaps = await page.locator(`${track} button[aria-pressed="true"]`).first().evaluate((option) => {
        const [outer, box] = [option.parentElement!.getBoundingClientRect(), option.getBoundingClientRect()]
        const label = [...option.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())!
        const range = document.createRange()
        range.selectNodeContents(label)
        const text = range.getBoundingClientRect()
        const next = option.nextElementSibling!.getBoundingClientRect()
        return { thumb: [box.top - outer.top, outer.bottom - box.bottom], start: box.left - outer.left, between: next.left - box.right, label: [text.top - box.top, box.bottom - text.bottom] }
      })
      // The track insets its options 2px from its outer edge, with 2px between them.
      for (const inset of [...gaps.thumb, gaps.start, gaps.between]) expect(inset, `insets ${JSON.stringify(gaps)}`).toBeCloseTo(2, 1)
      expect(Math.abs(gaps.label[0] - gaps.label[1]), `label gaps ${gaps.label}`).toBeLessThan(0.5)
    })
  }
})

// The hover toolbar is one Tab stop with arrow keys between its buttons; the thread panel's handle is a separator
// that the arrow keys resize from 20rem to 40rem. At touch widths the handle hides, and only keyboard focus shows the toolbar.
// The thread panel's live demo; the resolved specimen beside it is inert.
const liveThread = '#thread-panel .state:not([inert]) > .thread-demo'

test('conversation.css leaves the catalogue’s own recipes alone: an open overflow trigger keeps its tint, and List selection stays 360px', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(url)
  const fill = await page.locator('#overflow-menu .quiet-action[aria-expanded="true"]').first().evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(fill).not.toBe('rgba(0, 0, 0, 0)')
  const width = await page.locator('.rows[role="listbox"]').first().evaluate((el) => el.getBoundingClientRect().width)
  expect(width).toBe(360)
})

test('the app bar specimen’s Menu opens the navigation drawer and says so, and closing it says it is closed', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  const menu = page.locator('#app-bar .appbar [aria-label="Menu"]').first()
  // aria-controls names the drawer only while it is rendered.
  await expect(menu).not.toHaveAttribute('aria-controls')
  await menu.click()
  await expect(page.locator('#app-drawer')).toHaveAttribute('open', '')
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await expect(menu).toHaveAttribute('aria-controls', 'app-drawer')
  await page.keyboard.press('Escape')
  await expect(page.locator('#app-drawer')).not.toHaveAttribute('open', '')
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await expect(menu).not.toHaveAttribute('aria-controls')
})

test.describe('conversation keyboard', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('the composer sends on Enter and keeps the field, starts a new line on Shift+Enter, and sends no blank text', async ({ page }) => {
    await page.goto(url)
    const field = page.locator('#cmp-live')
    await field.focus()
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('')
    await field.pressSequentially('   ')
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('   ')
    await field.fill('Scroll for now.')
    await page.keyboard.press('Shift+Enter')
    await field.pressSequentially('Wrap later.')
    await expect(field).toHaveValue('Scroll for now.\nWrap later.')
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('')
    await expect(field).toBeFocused()
    // Enter that ends an input method's composition belongs to the input method.
    await field.fill('こんにちは')
    await field.dispatchEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true, cancelable: true })
    await expect(field).toHaveValue('こんにちは')
  })

  test('at phone width a long URL wraps inside its message, and the thread header keeps its channel name and rings clear of its rule', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 900 })
    await page.goto(url)
    const pageWidth = () => page.evaluate(() => document.documentElement.scrollWidth)
    const before = await pageWidth()
    await page.locator('#message-row .msg-body p').first().evaluate((p) => { p.textContent = `https://example.com/${'a'.repeat(200)}` })
    expect(await pageWidth()).toBe(before)
    expect(before).toBeLessThanOrEqual(375)
    const head = page.locator(`${liveThread} .pane-head`)
    // The title takes the first row whole, so the channel name is not cut short.
    expect(await head.locator('h4 span').evaluate((name) => name.scrollWidth <= name.clientWidth)).toBe(true)
    // A focus ring reaches --focus-offset plus --focus-width (5px) outside Resolve, and must stop above the 1px rule.
    const [box, button] = await Promise.all([head.boundingBox(), head.getByRole('button', { name: 'Resolve' }).boundingBox()])
    expect(box!.y + box!.height - 1 - (button!.y + button!.height)).toBeGreaterThanOrEqual(5)
  })

  test('in forced colors the resolution check and the tag dot take the system text colour', async ({ browser }) => {
    const context = await browser.newContext({ forcedColors: 'active', viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    await page.goto(url)
    const colours = await page.locator('#message-row').evaluate((section) => ({
      text: getComputedStyle(section.querySelector('.msg-head .author')!).color,
      check: getComputedStyle(section.querySelector('.tag.resolved .icon')!).color,
      dot: getComputedStyle(section.querySelector('.tag:not(.resolved)')!, '::before').backgroundColor,
    }))
    expect(colours.check).toBe(colours.text)
    expect(colours.dot).toBe(colours.text)
    await context.close()
  })

  test('Resolve marks the thread done, ends its replies with the resolution, and moves focus to the pane heading', async ({ page }) => {
    await page.goto(url)
    const pane = page.locator(`${liveThread} .thread-pane`)
    await expect(pane.locator('.pane-head .badge')).toHaveText('Needs you')
    await pane.getByRole('button', { name: 'Resolve' }).click()
    await expect(pane.locator('.pane-head .badge')).toHaveText('Done')
    await expect(pane.getByRole('button', { name: 'Resolve' })).toHaveCount(0)
    await expect(pane.locator('.pane-head h4')).toBeFocused()
    await expect(pane.getByRole('status')).toHaveText('Thread resolved')
    await expect(pane.locator('.pane-body .msg').last().locator('.tag')).toHaveText('Resolved the thread')
    await expect(pane.locator('.pane-body .tag:not(.resolved)')).toHaveCount(0)
    await expect(pane.locator('.composer-hint')).toContainText('A reply reopens the thread.')
    // One reply list drives both counts, the pane's and the channel root's.
    const rootCount = page.locator(`${liveThread} > .stream .msg[aria-current="true"] .msg-links`)
    await expect(pane.locator('.reply-count')).toHaveText('3 replies')
    await expect(rootCount).toHaveText('3 replies')
    // A reply reopens the thread: the Done badge leaves, Resolve comes back, and the hint returns.
    await pane.locator('textarea').fill('Reopening: wrap needs another look.\nSecond line.')
    await pane.locator('textarea').press('Enter')
    await expect(pane.locator('.pane-head .badge')).toBeHidden()
    await expect(pane.getByRole('button', { name: 'Resolve' })).toBeVisible()
    await expect(pane.getByRole('status')).toHaveText('Thread reopened')
    await expect(pane.locator('.composer-hint')).not.toContainText('reopens')
    await expect(pane.locator('.pane-body .msg').last()).toContainText('Reopening: wrap needs another look.')
    // A multiline reply keeps its line break.
    await expect(pane.locator('.pane-body .msg').last().locator('.msg-body p br')).toHaveCount(1)
    expect(await pane.locator('.pane-body .msg').last().locator('.msg-body p').innerText()).toBe('Reopening: wrap needs another look.\nSecond line.')
    await expect(pane.locator('.reply-count')).toHaveText('4 replies')
    await expect(rootCount).toHaveText('4 replies')
  })

  test('in a pane of fixed height the body scrolls and the composer stays in the pane', async ({ page }) => {
    await page.goto(url)
    const pane = page.locator(`${liveThread} .thread-pane`)
    await pane.evaluate((node) => { (node as HTMLElement).style.height = '20rem' })
    const [paneBox, composerBox] = await Promise.all([pane.boundingBox(), pane.locator('.composer').boundingBox()])
    expect(composerBox!.y + composerBox!.height).toBeLessThanOrEqual(paneBox!.y + paneBox!.height + 0.5)
    expect(await pane.locator('.pane-body').evaluate((body) => body.scrollHeight > body.clientHeight)).toBe(true)
  })

  test('the hover toolbar shows on focus within, and Left and Right Arrow move a single Tab stop', async ({ page }) => {
    await page.goto(url)
    const bar = page.locator('#hover-toolbar .msg-tools').first()
    const buttons = bar.locator('button[aria-label]:not([role="menuitem"])')
    await expect(bar).toHaveCSS('opacity', '0')
    await buttons.first().focus()
    await expect(bar).toHaveCSS('opacity', '1')
    expect(await buttons.evaluateAll((list) => list.map((b) => (b as HTMLElement).tabIndex))).toEqual([0, -1, -1])
    await page.keyboard.press('ArrowRight')
    await expect(buttons.nth(1)).toBeFocused()
    await page.keyboard.press('End')
    await expect(buttons.nth(2)).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(buttons.first()).toBeFocused()
    await page.keyboard.press('ArrowLeft')
    await expect(buttons.nth(2)).toBeFocused()
    expect(await buttons.evaluateAll((list) => list.map((b) => (b as HTMLElement).tabIndex))).toEqual([-1, -1, 0])
  })

  test('the thread handle widens the pane with Left Arrow and stops where the channel keeps 16rem, or at 40rem', async ({ page }) => {
    await page.goto(url)
    const handle = page.locator(`${liveThread} .pane-resize`)
    const pane = page.locator(`${liveThread} .thread-pane`)
    const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
    const width = () => pane.evaluate((node) => node.getBoundingClientRect().width)
    expect(Math.round(await width())).toBe(26 * rem)
    await handle.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(handle).toHaveAttribute('aria-valuenow', '27')
    expect(Math.round(await width())).toBe(27 * rem)
    for (let i = 0; i < 20; i += 1) await page.keyboard.press('ArrowLeft')
    const frameRem = await page.locator(liveThread).evaluate((node) => node.getBoundingClientRect().width) / rem
    const max = Math.max(20, Math.min(40, Math.floor(frameRem - 16)))
    await expect(handle).toHaveAttribute('aria-valuemax', String(max))
    await expect(handle).toHaveAttribute('aria-valuenow', String(max))
    // The separator reports the width the pane really takes, and the channel keeps at least 16rem.
    expect(Math.round(await width())).toBe(max * rem)
    expect(frameRem * rem - (await width())).toBeGreaterThanOrEqual(16 * rem - 1)
    await page.keyboard.press('ArrowRight')
    await expect(handle).toHaveAttribute('aria-valuenow', String(max - 1))
  })

  test('a desktop frame too narrow for both panes stacks them; a wide one keeps the channel at least 16rem', async ({ page }) => {
    const layout = () => page.locator(liveThread).evaluate((frame) => {
      const [stream, pane] = [frame.querySelector('.stream')!, frame.querySelector('.thread-pane')!].map((node) => node.getBoundingClientRect())
      return { stacked: pane.top > stream.top, channel: stream.width, handle: getComputedStyle(frame.querySelector('.pane-resize')!).display }
    })
    const rem = await page.evaluate(() => parseFloat(getComputedStyle(document.documentElement).fontSize))
    await page.setViewportSize({ width: 900, height: 900 })
    await page.goto(url)
    expect(await layout()).toMatchObject({ stacked: true, handle: 'none' })
    await page.setViewportSize({ width: 1280, height: 900 })
    const wide = await layout()
    expect(wide.stacked).toBe(false)
    expect(wide.channel).toBeGreaterThanOrEqual(16 * rem - 1)
  })

  test('a touch screen wider than a tablet never shows the hover toolbar', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1200, height: 900 }, hasTouch: true })
    const page = await context.newPage()
    await page.goto(url)
    await page.locator('#message-row .msg button').first().focus()
    await expect(page.locator('#message-row .msg-tools').first()).toBeHidden()
    await context.close()
  })

  for (const width of [320, 390, 800]) {
    test(`at ${width}px Tab reaches Reply, Copy, and More, which show below the message`, async ({ page }) => {
      await page.setViewportSize({ width, height: 700 })
      // Showing the toolbar scrolls the page, and a smooth scroll would still be moving while the boxes are read.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(url)
      const rows = page.locator('#message-row .state:not([inert]) .msg')
      const bar = rows.first().locator('.msg-tools')
      const tool = (name: string) => bar.getByRole('button', { name })
      await expect(bar).toHaveCSS('opacity', '0')
      // Start from the Tab stop before the row, with the row's foot at the bottom of the screen, so showing the toolbar must scroll.
      await page.locator('#message-row .copy-link').focus()
      await rows.first().evaluate((row) => window.scrollBy(0, row.getBoundingClientRect().bottom - innerHeight))
      const rest = (await rows.first().boundingBox())!.height
      await page.keyboard.press('Tab')
      await expect(tool('Reply in thread')).toBeFocused()
      await expect(bar).toHaveCSS('opacity', '1')
      await expect(tool('Reply in thread')).toBeInViewport({ ratio: 1 })
      const [row, body, strip] = await Promise.all([rows.first(), rows.first().locator('.msg-body'), bar].map(async (part) => (await part.boundingBox())!))
      expect(row.height).toBeGreaterThan(rest)
      expect(strip.y).toBeGreaterThanOrEqual(body.y + body.height)
      expect(strip.x).toBeCloseTo(body.x, 0)
      expect(strip.y + strip.height).toBeLessThanOrEqual(row.y + row.height)
      for (const name of ['Reply in thread', 'Copy link to message', 'More message actions']) {
        await expect(tool(name)).toBeFocused()
        const { width: w, height: h } = (await tool(name).boundingBox())!
        expect([w, h], name).toEqual([touchHeight, touchHeight])
        if (name !== 'More message actions') await page.keyboard.press('ArrowRight')
      }
      await page.keyboard.press('Enter')
      const item = bar.getByRole('menuitem', { name: 'Mark unread' })
      await expect(item).toBeFocused()
      await expect(item).toBeInViewport({ ratio: 1 })
      await page.keyboard.press('Escape')
      await expect(tool('More message actions')).toBeFocused()
      // The next Tab stop is the next row's toolbar, and this row closes to its resting height.
      await page.keyboard.press('Tab')
      await expect(rows.nth(1).getByRole('button', { name: 'Reply in thread' })).toBeFocused()
      await expect(bar).toHaveCSS('opacity', '0')
      expect((await rows.first().boundingBox())!.height).toBe(rest)
    })
  }

  test('at 320px and double text the shown toolbar wraps, and its menu stays on the screen', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 812 })
    // An arrow key pressed during a smooth scroll can stop it with a fraction of a pixel out of view.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(url)
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    const bar = page.locator('#message-row .state:not([inert]) .msg-tools').first()
    await page.locator('#message-row .copy-link').focus()
    await page.keyboard.press('Tab')
    for (const name of ['Reply in thread', 'Copy link to message', 'More message actions']) {
      await expect(bar.getByRole('button', { name })).toBeFocused()
      await expect(bar.getByRole('button', { name })).toBeInViewport({ ratio: 1 })
      if (name !== 'More message actions') await page.keyboard.press('ArrowRight')
    }
    await page.keyboard.press('Enter')
    for (const item of await bar.getByRole('menuitem').all()) await expect(item).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  })

  test('at tablet width a pointer press on a shown toolbar button still lands its click', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(url)
    const bar = page.locator('#message-row .state:not([inert]) .msg-tools').first()
    await page.locator('#message-row .copy-link').focus()
    await page.keyboard.press('Tab')
    await expect(bar).toHaveCSS('opacity', '1')
    await bar.getByRole('button', { name: 'More message actions' }).click()
    await expect(bar.getByRole('menu')).toBeVisible()
    await bar.getByRole('menuitem', { name: 'Mark unread' }).click()
    await expect(bar.getByRole('menu')).toBeHidden()
  })

  test('at tablet width the toolbar stays while More is open with its menu outside the row, as ui-sdk’s Menu renders it', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(url)
    const bar = page.locator('#message-row .state:not([inert]) .msg-tools').first()
    await bar.evaluate((node) => {
      node.querySelector('[aria-haspopup]')!.setAttribute('aria-expanded', 'true')
      const item = document.body.appendChild(document.createElement('button'))
      item.focus()
    })
    await expect(bar).toHaveCSS('opacity', '1')
    await expect(bar).toHaveCSS('position', 'static')
  })

  test('at tablet width a tap on a text field in a message does not show the toolbar', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await page.goto(url)
    const row = page.locator('#message-row .state:not([inert]) .msg').first()
    await row.locator('.msg-body').evaluate((body) => { body.insertAdjacentHTML('beforeend', '<textarea aria-label="Answer"></textarea>') })
    await row.getByLabel('Answer').tap()
    await expect(row.getByLabel('Answer')).toBeFocused()
    await expect(row.locator('.msg-tools')).toHaveCSS('opacity', '0')
    await context.close()
  })

  for (const hasTouch of [false, true]) {
    test(`at tablet width ${hasTouch ? 'a tap' : 'hover or a click'} never shows the toolbar or moves the row`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch, isMobile: hasTouch })
      const page = await context.newPage()
      await page.goto(url)
      const row = page.locator('#message-row .state:not([inert]) .msg').first()
      const bar = row.locator('.msg-tools')
      // A link in the body takes focus when it is pressed, which must not count as keyboard focus.
      await row.locator('.msg-body p').evaluate((p) => { p.insertAdjacentHTML('beforeend', ' <a href="#message-row">PR #31</a>'); p.lastElementChild!.addEventListener('click', (e) => e.preventDefault()) })
      const link = row.getByRole('link', { name: 'PR #31' })
      const rest = (await row.boundingBox())!.height
      // Where the hidden toolbar lies, a press reaches the message.
      await bar.scrollIntoViewIfNeeded()
      const hit = await bar.evaluate((node) => {
        const box = node.getBoundingClientRect()
        const at = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
        return { inRow: !!at?.closest('.msg'), inBar: node.contains(at) }
      })
      expect(hit).toEqual({ inRow: true, inBar: false })
      if (hasTouch) await link.tap()
      else {
        await row.hover()
        await expect(bar).toHaveCSS('opacity', '0')
        await link.click()
      }
      await expect(link).toBeFocused()
      await expect(bar).toHaveCSS('opacity', '0')
      expect((await row.boundingBox())!.height).toBe(rest)
      await context.close()
    })
  }

  test('at tablet width the handle hides, and the pane takes the full width', async ({ page }) => {
    await page.setViewportSize({ width: 720, height: 900 })
    await page.goto(url)
    await expect(page.locator(`${liveThread} .pane-resize`)).toBeHidden()
    const [frame, pane] = await Promise.all(['', ' .thread-pane'].map((selector) => page.locator(`${liveThread}${selector}`).evaluate((node) => node.getBoundingClientRect().width)))
    expect(Math.abs(frame - 2 - pane)).toBeLessThan(0.5)
  })
})

// The side panel's live demo: a card opens it docked where the frame has 46rem, and in a modal dialog elsewhere.
test.describe('side panel', () => {
  test.use({ viewport: { width: 1280, height: 900 } })
  const parts = (page: Page) => {
    const demo = page.locator('.side-panel-demo:not([inert] *)')
    return { demo, docked: demo.locator('.side-panel-frame > .side-panel'), modal: demo.locator('dialog'), first: demo.locator('[data-panel="plan"]'), second: demo.locator('[data-panel="run"]') }
  }
  const widthOf = (box: { evaluate: (fn: (node: Element) => number) => Promise<number> }) => box.evaluate((node) => node.getBoundingClientRect().width)

  test('a card opens it docked with focus on its title, and Escape gives the page its width and the card its focus back', async ({ page }) => {
    await page.goto(url)
    const { demo, docked, first, second } = parts(page)
    const column = demo.locator('.side-panel-frame > div')
    const full = await widthOf(column)
    await first.click()
    const title = docked.locator('.pane-title > h4')
    await expect(title).toHaveText('table-rendering-plan.md')
    await expect(title).toBeFocused()
    await expect(first).toHaveAttribute('aria-current', 'true')
    expect(await widthOf(column)).toBeCloseTo(full - await widthOf(docked), 0)
    // Another card replaces the content and takes over as the current one.
    await second.click()
    await expect(title).toHaveText(/^narrow-width-snapshots/)
    await expect(title).toBeFocused()
    await expect(demo.locator('.link-card[aria-current="true"]')).toHaveCount(1)
    // Escape in the page beside the panel belongs to the page.
    await first.focus()
    await page.keyboard.press('Escape')
    await expect(docked).toBeVisible()
    await docked.getByRole('button', { name: 'Close preview' }).focus()
    await page.keyboard.press('Escape')
    await expect(docked).toBeHidden()
    await expect(second).toBeFocused()
    await expect(second).not.toHaveAttribute('aria-current')
    expect(await widthOf(column)).toBe(full)
  })

  test('the handle resizes it with the arrow keys, a drag, and a click, between 22rem and a page of 24rem', async ({ page }) => {
    await page.goto(url)
    const { demo, docked, first } = parts(page)
    await first.click()
    const handle = docked.locator('.pane-resize')
    const max = Math.floor(await demo.locator('.side-panel-frame').evaluate((node) => node.clientWidth) / 16) - 24
    await expect(handle).toHaveAttribute('aria-valuemax', String(max))
    // The start width is the 34rem default, cut to what the frame allows.
    await expect(handle).toHaveAttribute('aria-valuenow', String(Math.min(34, max)))
    await handle.focus()
    await page.keyboard.press('ArrowRight')
    await expect(handle).toHaveAttribute('aria-valuenow', String(max - 1))
    expect(await widthOf(docked)).toBe((max - 1) * 16)
    const box = (await handle.boundingBox())!
    await page.mouse.move(box.x + 3, box.y + 100)
    await page.mouse.down()
    await page.mouse.move(box.x + 600, box.y + 100, { steps: 4 })
    await page.mouse.up()
    await expect(handle).toHaveAttribute('aria-valuenow', '22')
    expect(await widthOf(docked)).toBe(22 * 16)
    // A click steps to the next width, and from the widest around to the narrowest. The drag above did not count as one.
    // The frame is 75rem here, wide enough to hold all three.
    await demo.evaluate((node) => { (node as HTMLElement).style.minWidth = '1202px' })
    await expect(handle).toHaveAttribute('aria-valuemax', '51')
    for (const width of [34, 51, 22]) {
      await handle.click()
      await expect(handle).toHaveAttribute('aria-valuenow', String(width))
    }
  })

  test('on a phone it is a modal that covers the page, a resize moves it between its forms, and Close returns focus', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 480 })
    await page.goto(url)
    const { docked, modal, second } = parts(page)
    await second.click()
    await expect(modal).toBeVisible()
    // It is as wide as the whole page, which reserves a gutter for a desktop browser's scrollbar.
    expect(await modal.boundingBox()).toEqual({ x: 0, y: 0, width: await widthOf(page.locator('body')), height: 480 })
    expect(await modal.evaluate((node) => node.matches(':modal'))).toBe(true)
    await expect(modal.locator('.pane-resize')).toBeHidden()
    await expect(modal.locator('.pane-title > h4')).toBeFocused()
    const body = modal.locator('.pane-body')
    expect(await body.evaluate((node) => node.scrollHeight > node.clientHeight && node.scrollWidth <= node.clientWidth)).toBe(true)
    await page.setViewportSize({ width: 1280, height: 480 })
    await expect(modal).toBeHidden()
    await expect(docked.locator('.pane-title > h4')).toBeFocused()
    await page.setViewportSize({ width: 375, height: 480 })
    await expect(modal).toBeVisible()
    await modal.getByRole('button', { name: 'Close preview' }).click()
    await expect(modal).toBeHidden()
    await expect(second).toBeFocused()
    await expect(second).toBeInViewport({ ratio: 1 })
    await page.setViewportSize({ width: 375, height: 950 })
    await second.evaluate((node) => scrollBy({ top: node.getBoundingClientRect().top - 700, behavior: 'instant' }))
    await second.press('Enter')
    await expect(modal).toBeVisible()
    await page.setViewportSize({ width: 375, height: 400 })
    await page.keyboard.press('Escape')
    await expect(modal).toBeHidden()
    await expect(second).toBeInViewport({ ratio: 1 })
    await expect(second).toBeFocused()
  })
})

// Quiet actions take a faint overlay of their own colour: 6% under a hovering pointer and 12% pressed.
const alphaOf = (value: string) => {
  if (value === 'transparent') return 0
  const alpha = value.match(/^(?:rgba\(.*, |color\(srgb .* \/ )([\d.]+)\)$/)
  return alpha ? Number(alpha[1]) : 1
}
const stubClipboard = (page: Page) => page.addInitScript(() => {
  // A test sets window.failCopy to make the next copies fail.
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { if ((window as unknown as { failCopy?: boolean }).failCopy) throw new Error('denied') } } })
})

test.describe('code wrap', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('Wrap lines wraps a code block, and Copy still copies its lines', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { (window as unknown as { copied: string[] }).copied.push(text) } } })
      ;(window as unknown as { copied: string[] }).copied = []
    })
    await page.goto(url)
    const source = [
      "export const runbook = 'https://docs.example.com/runbooks/api-latency/p95-breach-escalation-and-rollback-steps'",
      "export const message = 'API p95 latency stayed above the threshold for five minutes, so the on-call engineer is paged'",
    ].join('\n')
    const block = page.locator('#code-block .code:has(#code-wrap-src)')
    const other = page.locator('#code-block .code:has(#code-src)')
    const toggle = block.locator('.wrap-toggle')
    const scrolls = () => block.locator('pre').evaluate((pre) => pre.scrollWidth > pre.clientWidth)
    // Off by default: the long lines scroll sideways. The name stays; the state is aria-pressed.
    await expect(toggle).toHaveAccessibleName('Wrap lines')
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(await scrolls()).toBe(true)
    await block.locator('.copy').click()
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await expect(toggle).toHaveAccessibleName('Wrap lines')
    expect(await scrolls()).toBe(false)
    // The state is per block.
    await expect(other).not.toHaveAttribute('data-wrap')
    await expect(other.locator('.wrap-toggle')).toHaveAttribute('aria-pressed', 'false')
    // Each line number stays on its line's first visual row.
    const [number, text] = await block.locator('.line').first().evaluate((line) => [line.children[0], line.children[1]].map((part) => part.getBoundingClientRect().top))
    expect(Math.abs(number - text)).toBeLessThan(2)
    await block.locator('.copy').click()
    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    expect(await scrolls()).toBe(true)
    expect(await page.evaluate(() => (window as unknown as { copied: string[] }).copied)).toEqual([source, source])
  })

  test('in forced colors Wrap lines on has a Highlight border and icon, at rest and on hover', async ({ page }) => {
    await page.emulateMedia({ forcedColors: 'active' })
    await page.goto(url)
    const toggle = page.locator('#code-block .code:has(#code-wrap-src) .wrap-toggle')
    const colours = () => toggle.evaluate((button) => {
      const highlight = document.createElement('i')
      highlight.style.color = 'Highlight'
      document.body.append(highlight)
      const expected = getComputedStyle(highlight).color
      highlight.remove()
      return { expected, border: getComputedStyle(button).borderTopColor, icon: getComputedStyle(button.querySelector('.icon')!).color }
    })
    await toggle.click()
    await page.mouse.move(0, 0)
    const rest = await colours()
    expect(rest.border).toBe(rest.expected)
    expect(rest.icon).toBe(rest.expected)
    await toggle.hover()
    const hover = await colours()
    expect(hover.border).toBe(hover.expected)
    expect(hover.icon).toBe(hover.expected)
  })

  test('every code block with a header or an example has Wrap lines before Copy, and a compact block has none', async ({ page }) => {
    await page.goto(url)
    const blocks = await page.locator('.code').evaluateAll((codes) => codes.map((code) => ({
      multi: Boolean(code.querySelector(':scope > .code-head') || code.parentElement?.matches('.example')),
      order: [...code.querySelectorAll('.wrap-toggle, .copy')].map((button) => button.classList.contains('copy') ? 'copy' : 'wrap').join(' '),
    })))
    expect(blocks.length).toBeGreaterThan(3)
    for (const { multi, order } of blocks) expect(order).toBe(multi ? 'wrap copy' : 'copy')
  })
})

test.describe('quiet action fill', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test('a hovering pointer adds a 6% fill, and a press 12%', async ({ page }) => {
    await page.goto(url)
    const copy = page.locator('#code-block .code-head .copy[data-copy="code-src"]')
    const alpha = () => copy.evaluate((button) => getComputedStyle(button).backgroundColor).then(alphaOf)
    await copy.hover()
    await expect.poll(alpha).toBeCloseTo(0.06, 3)
    await page.mouse.down()
    await expect.poll(alpha).toBeCloseTo(0.12, 3)
    await page.mouse.up()
  })
})

test.describe('quiet action fill on a touch screen', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })

  test('a tap leaves no fill behind', async ({ page }) => {
    await stubClipboard(page)
    await page.goto(url)
    expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false)
    const copy = page.locator('#code-block .code-head .copy[data-copy="code-src"]')
    await copy.tap()
    await expect(copy.locator('use')).toHaveAttribute('href', '#i-tick')
    // A touch screen keeps :hover on the tapped button, so a hover fill would stay.
    await expect(copy).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
  })
})

// A successful copy swaps the icon for a tick for 1.5s and announces it. The label and name stay.
test.describe('copy feedback', () => {
  test.use({ viewport: { width: 1280, height: 900 } })

  test.beforeEach(async ({ page }) => {
    await page.clock.install()
    await stubClipboard(page)
    await page.goto(url)
  })

  test('Copy shows a tick for 1.5s, and a second click restarts the wait', async ({ page }) => {
    const copy = page.locator('#code-block .code-head .copy[data-copy="code-src"]')
    const icon = copy.locator('use')
    // Muted at rest; the block's text colour while the tick shows.
    const colour = (selector: string) => page.locator(selector).first().evaluate((node) => getComputedStyle(node).color)
    const [muted, codeText] = [await colour('#code-block .code-head .lang'), await colour('#code-block .code .line')]
    expect(muted).not.toBe(codeText)
    await expect(copy).toHaveCSS('color', muted)
    await copy.click()
    await expect(icon).toHaveAttribute('href', '#i-tick')
    // With the pointer off, only the copied state can hold the text colour.
    await page.mouse.move(0, 0)
    await expect(copy).toHaveCSS('color', codeText)
    await expect(page.locator('#copy-status')).toHaveText('Copied.')
    await expect(copy).toHaveText('Copy')
    await expect(copy).toHaveAccessibleName('Copy')
    await page.clock.runFor(1000)
    await copy.click()
    await page.clock.runFor(1000)
    // 2s after the first click: the first wait did not end the second.
    await expect(icon).toHaveAttribute('href', '#i-tick')
    await page.clock.runFor(600)
    await expect(icon).toHaveAttribute('href', '#i-copy')
    await page.mouse.move(0, 0)
    await expect(copy).toHaveCSS('color', muted)
  })

  test('copy link shows a tick, then its link icon again', async ({ page }) => {
    const link = page.locator('[data-copy-link="code-block"]')
    await link.click()
    await expect(link.locator('use')).toHaveAttribute('href', '#i-tick')
    await expect(page.locator('#copy-status')).toHaveText('Link copied.')
    await expect(link).toHaveAccessibleName('Copy link to Code block')
    await page.clock.runFor(1500)
    await expect(link.locator('use')).toHaveAttribute('href', '#i-link')
  })

  test('a failed copy keeps the copy icon and says so', async ({ page }) => {
    const copy = page.locator('#code-block .code-head .copy[data-copy="code-src"]')
    const icon = copy.locator('use')
    await page.evaluate(() => { (window as unknown as { failCopy: boolean }).failCopy = true })
    await copy.click()
    await expect(page.locator('#copy-status')).toHaveText('Copy failed. Select the text instead.')
    await expect(icon).toHaveAttribute('href', '#i-copy')
    // A failure during a tick puts the copy icon back at once.
    await page.evaluate(() => { (window as unknown as { failCopy: boolean }).failCopy = false })
    await copy.click()
    await expect(icon).toHaveAttribute('href', '#i-tick')
    await page.evaluate(() => { (window as unknown as { failCopy: boolean }).failCopy = true })
    await copy.click()
    await expect(page.locator('#copy-status')).toHaveText('Copy failed. Select the text instead.')
    await expect(icon).toHaveAttribute('href', '#i-copy')
  })
})

// Two copies in flight finish 1s apart. Each finished copy restarts the wait, so the tick stays until 1.5s after the
// last one, on the catalogue and on the reference page's own copy script.
for (const [file, selector] of [['components.html', '#code-block .code-head .copy[data-copy="code-src"]'], ['reference.html', '#detail .copy']]) {
  test(`${file}: two copies in flight keep the tick until 1.5s after the last one finishes`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.clock.install()
    await page.addInitScript(() => {
      // The first copy finishes after 1s and the second after 2s, counted from the clicks.
      const delays = [1000, 2000]
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => new Promise((resolve) => setTimeout(resolve, delays.shift())) } })
    })
    await page.goto(new URL(`../../language/${file}`, import.meta.url).href)
    const copy = page.locator(selector)
    const icon = copy.locator('use')
    await copy.click()
    await copy.click()
    await page.clock.runFor(2600)
    // The first copy's wait would have ended at 2.5s.
    await expect(icon).toHaveAttribute('href', '#i-tick')
    await page.clock.runFor(1000)
    await expect(icon).toHaveAttribute('href', '#i-copy')
  })
}

test('every specimen has a caption', async ({ page }) => {
  await page.goto(url)
  await expect(page.locator('.state:not(:has(> .caption))')).toHaveCount(0)
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe finds no violations in ${colorScheme}`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme, viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    await page.goto(url)
    const { violations } = await new AxeBuilder({ page }).analyze()
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    await context.close()
  })
}

test('docs.html keeps a clicked section current through its smooth jump, even when the page end stops it short', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto(new URL('docs.html', url).href)
  const rail = page.getByRole('navigation', { name: 'On this page' })
  await rail.getByRole('link', { name: 'Structure', exact: true }).click()
  // Wait until the glide lands: the page holds still for three frames.
  await page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done))
    for (let still = 0, last = scrollY; still < 3;) { await frame(); still = scrollY === last ? still + 1 : 0; last = scrollY }
  })
  await expect(rail.locator('[aria-current="location"]')).toHaveText('Structure')
})

test('a long dialog keeps its actions visible on a laptop and scrolls as a sheet when space runs out', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 600 })
  await page.goto(url)
  await page.locator('[data-open="live-dialog"]').click()
  const dialog = page.locator('#live-dialog')
  const body = dialog.locator('.dialog-body')
  await body.evaluate((el) => { el.textContent = el.textContent!.repeat(20) })
  await expect(dialog.getByRole('button', { name: 'Delete' })).toBeInViewport({ ratio: 1 })
  expect(await body.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true)

  await page.setViewportSize({ width: 320, height: 568 })
  await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
  expect(await body.evaluate((el) => el.scrollHeight === el.clientHeight)).toBe(true)
  await dialog.evaluate((el) => { el.scrollTop = el.scrollHeight })
  await expect(dialog.getByRole('button', { name: 'Delete' })).toBeInViewport({ ratio: 1 })
})

for (const width of [320, 375]) {
  test(`double text keeps the account choices and catalogue in bounds at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 })
    await page.goto(url)
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await page.locator('[aria-controls="acct-live-panel"]').click()
    const panel = page.locator('#acct-live-panel')
    await expect(panel).toBeVisible()
    expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    for (const name of ['System', 'Light', 'Dark']) {
      await expect(panel.getByRole('button', { name, exact: true })).toBeInViewport({ ratio: 1 })
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  })

  test(`double text leaves the dialog actions in reach at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 })
    await page.goto(url)
    await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
    await page.locator('[data-open="live-dialog"]').click()
    const dialog = page.locator('#live-dialog')
    for (const name of ['Cancel', 'Delete']) {
      await expect(dialog.getByRole('button', { name })).toBeInViewport({ ratio: 1, timeout: 1500 })
    }
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    const body = dialog.locator('.dialog-body')
    await body.evaluate((el) => { el.textContent = el.textContent!.repeat(3) })
    expect(await body.evaluate((el) => el.clientHeight > 0 && el.scrollHeight > el.clientHeight)).toBe(true)
    await expect(dialog.getByRole('button', { name: 'Delete' })).toBeInViewport({ ratio: 1 })
    await dialog.getByRole('button', { name: 'Cancel' }).click()
    await expect(page.locator('[data-open="live-dialog"]')).toBeFocused()
  })
}

// A visual choice says its effect in words, and the picture repeats it by shape, not by colour.
for (const width of [1280, 390]) {
  test(`at ${width}px a radio card preview adds a picture to a choice that its words already explain`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(url)
    const group = page.getByRole('group', { name: 'Photo fit', exact: true })
    const fit = group.getByRole('radio', { name: 'Fit Whole photo, empty sides.', exact: true })
    const crop = group.getByRole('radio', { name: 'Crop Full frame, edges cut off.', exact: true })
    await expect(fit).toBeChecked()
    await fit.focus()
    await page.keyboard.press('ArrowRight')
    await expect(crop).toBeChecked()
    await expect(crop).toBeFocused()
    await expect(crop.locator('..')).toHaveCSS('outline-style', 'solid')
    const previews = await group.locator('.choice-preview').evaluateAll((nodes) => nodes.map((svg) => {
      const frame = svg.getBoundingClientRect()
      const card = svg.closest('.radio-card')!.getBoundingClientRect()
      const photo = svg.querySelector('use')!.getBoundingClientRect()
      return {
        hidden: svg.getAttribute('aria-hidden'),
        source: svg.querySelector('use')!.getAttribute('href'),
        whole: photo.height <= frame.height + 1,
        fills: photo.width >= frame.width * 0.9,
        centred: Math.abs((frame.left - card.left) - (card.right - frame.right)) < 1,
      }
    }))
    expect(previews).toEqual([
      { hidden: 'true', source: '#photo', whole: true, fills: false, centred: true },
      { hidden: 'true', source: '#photo', whole: false, fills: true, centred: true },
    ])
  })
}

test('in forced colors a radio card preview takes the system text colour', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(url)
  const colours = await page.locator('.radio-card .choice-preview').evaluateAll((nodes) => nodes.map((svg) => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.color = 'CanvasText'
    const text = getComputedStyle(probe).color
    probe.remove()
    return getComputedStyle(svg).color === text
  }))
  expect(colours).toEqual([true, true])
})
