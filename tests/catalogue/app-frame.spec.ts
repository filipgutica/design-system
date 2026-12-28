import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

// The application frame in language/components.html: navigation group labels, the app bar's Menu, the
// navigation drawer that holds the moved sidebar, and the account panel in its footer.
const url = new URL('../../language/components.html', import.meta.url).href

// The first live grouped list in the Navigation list section.
const liveGroups = (page: Page) => page.locator('#navigation-list .state:not([inert]) [role="group"]')

const box = (locator: Locator) => locator.evaluate((el) => {
  const rect = el.getBoundingClientRect()
  const style = getComputedStyle(el)
  return { top: rect.top, bottom: rect.bottom, textStart: rect.left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth) }
})

for (const width of [1280, 390]) {
  test.describe(`group labels at ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } })

    test('a group label reads as a heading: text colour, semibold, the rows’ size, aligned with the row text', async ({ page }) => {
      await page.goto(url)
      const group = liveGroups(page).first()
      const label = group.locator('.group-label')
      const row = group.locator('a').first()
      const type = await label.evaluate((el, rowEl) => {
        const own = getComputedStyle(el)
        const probe = document.body.appendChild(document.createElement('i'))
        probe.style.color = 'var(--color-text)'
        const text = getComputedStyle(probe).color
        probe.remove()
        return { color: own.color, text, weight: own.fontWeight, size: own.fontSize, rowSize: getComputedStyle(rowEl!).fontSize, cursor: own.cursor }
      }, await row.elementHandle())
      expect(type.color).toBe(type.text)
      expect(type.weight).toBe('600')
      expect(type.size).toBe(type.rowSize)
      expect(type.cursor).not.toBe('pointer')
      expect((await box(label)).textStart).toBeCloseTo((await box(row)).textStart, 1)
    })

    test('a label sits --space-1 above its first row, and each later group starts --space-6 below the one before', async ({ page }) => {
      await page.goto(url)
      const [first, second] = [liveGroups(page).nth(0), liveGroups(page).nth(1)]
      const label = await box(first.locator('.group-label'))
      const row = await box(first.locator('a').first())
      expect(row.top - label.bottom).toBeCloseTo(4, 1)
      expect((await box(second)).top - (await box(first)).bottom).toBeCloseTo(24, 1)
    })
  })
}

test('a group label is a visible non-heading label that names a group around a native list', async ({ page }) => {
  await page.goto(url)
  const groups = liveGroups(page)
  expect(await groups.count()).toBeGreaterThanOrEqual(2)
  for (const group of await groups.all()) {
    const label = await group.evaluate((el) => {
      const named = document.getElementById(el.getAttribute('aria-labelledby') ?? '')
      return { tag: named?.tagName, visible: !!named && named.getBoundingClientRect().height > 0, list: el.querySelectorAll(':scope > ul > li > a').length }
    })
    expect(label).toEqual({ tag: 'SPAN', visible: true, list: expect.any(Number) })
    expect(label.list).toBeGreaterThan(0)
  }
})

test('the catalogue rail spaces its groups --space-6 apart', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(url)
  const groups = page.locator('#rail .rail-list > [role="group"]')
  expect((await box(groups.nth(1))).top - (await box(groups.nth(0))).bottom).toBeCloseTo(24, 1)
})

for (const fontSize of ['16px', '24px']) test(`in the application example, a group label over rows with icons is quiet and starts where the icons do, at a ${fontSize} root`, async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(new URL('../../language/reference.html', import.meta.url).href)
  await page.evaluate((size) => { document.documentElement.style.fontSize = size }, fontSize)
  const starts = await page.locator('.sidebar .navlist[role="group"]').evaluate((group) => {
    const textStart = (el: Element) => {
      const node = [...el.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.textContent!.trim())!
      const range = document.createRange()
      range.selectNodeContents(node)
      return range.getBoundingClientRect().left
    }
    const label = group.querySelector('.group-label')!, row = group.querySelector('a')!
    return { label: textStart(label), icon: row.querySelector('.icon')!.getBoundingClientRect().left, smaller: parseFloat(getComputedStyle(label).fontSize) < parseFloat(getComputedStyle(row).fontSize) }
  })
  expect(starts.label).toBeCloseTo(starts.icon, 0)
  expect(starts.smaller).toBe(true)
})

test.describe('account panel', () => {
  const live = (page: Page) => page.locator('#account-panel .state:not([inert]) .account')

  for (const [width, height] of [[1280, 28], [390, 44]]) {
    test(`at ${width}px its rows are ${height}px and it is as wide as its trigger`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(url)
      const account = live(page)
      await account.locator('.account-trigger').click()
      const panel = account.locator('.account-panel')
      await expect(panel).toBeVisible()
      for (const control of [panel.getByRole('button', { name: 'Sign out' }), panel.getByRole('group', { name: 'Theme' })]) {
        expect((await control.boundingBox())!.height).toBeCloseTo(height, 0)
      }
      expect((await panel.boundingBox())!.width).toBeCloseTo((await account.locator('.account-trigger').boundingBox())!.width, 0)
    })
  }

  test('it opens from a disclosure trigger, not a menu, and holds the name, email, theme, and Sign out', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(url)
    const account = live(page)
    const trigger = account.locator('.account-trigger')
    await expect(trigger).not.toHaveAttribute('aria-haspopup')
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.click()
    await expect(trigger).toHaveAttribute('aria-expanded', 'true')
    const panel = account.locator('.account-panel')
    await expect(panel).not.toHaveAttribute('role', 'menu')
    await expect(panel).toContainText('Sam Lee')
    await expect(panel).toContainText('sam@example.com')
    const theme = panel.getByRole('group', { name: 'Theme' })
    for (const [name, icon] of [['System', 'i-system'], ['Light', 'i-light'], ['Dark', 'i-dark']]) {
      const option = theme.getByRole('button', { name, exact: true })
      await expect(option).toHaveAttribute('title', name)
      await expect(option.locator(`use[href="#${icon}"]`)).toHaveCount(1)
    }
    await expect(panel.getByRole('separator')).toHaveCount(1)
    await expect(panel.getByRole('button', { name: 'Sign out' }).locator('use[href="#i-sign-out"]')).toHaveCount(1)
  })

  test('Tab moves through its controls, Escape closes it onto the trigger, and Sign out closes it', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 900 })
    await page.goto(url)
    const account = live(page)
    const trigger = account.locator('.account-trigger')
    const panel = account.locator('.account-panel')
    await trigger.focus()
    await page.keyboard.press('Enter')
    await expect(panel).toBeVisible()
    for (const name of ['System', 'Light', 'Dark', 'Sign out']) {
      await page.keyboard.press('Tab')
      await expect(panel.getByRole('button', { name, exact: true })).toBeFocused()
    }
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Escape')
    await expect(panel).toBeHidden()
    await expect(trigger).toBeFocused()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
    await trigger.click()
    await panel.getByRole('button', { name: 'Sign out' }).click()
    await expect(panel).toBeHidden()
    await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  })
})

test('the drawer holds the moved sidebar: identity and Close first, then the groups, then the account; Escape closes the panel, then the drawer', { tag: '@webkit' }, async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(url)
  const menu = page.locator('#app-bar .appbar [aria-label="Menu"]').first()
  await menu.click()
  const drawer = page.locator('#app-drawer')
  await expect(drawer).toHaveAttribute('open', '')
  const order = await drawer.evaluate((el) => [...el.querySelectorAll('.app-identity, .close, nav, .account-trigger')].map((node) => node.matches('nav') ? 'nav' : node.className.split(' ').find((c) => ['app-identity', 'close', 'account-trigger'].includes(c))))
  expect(order).toEqual(['app-identity', 'close', 'nav', 'account-trigger'])
  await expect(drawer.locator('nav :is(h1, h2, h3, h4, h5, h6)')).toHaveCount(0)
  const trigger = drawer.locator('.account-trigger')
  const panel = drawer.locator('.account-panel')
  // Safari does not focus a button on click, so focus stays where the drawer put it; a script click does the same here.
  await trigger.evaluate((button: HTMLElement) => button.click())
  await expect(panel).toBeVisible()
  await expect(panel).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Escape')
  await expect(panel).toBeHidden()
  await expect(drawer).toHaveAttribute('open', '')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(drawer).not.toHaveAttribute('open', '')
  await expect(menu).toBeFocused()
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe finds no violations in the open drawer and account panel at 390px, ${colorScheme}`, async ({ browser }) => {
    const context = await browser.newContext({ colorScheme, viewport: { width: 390, height: 844 } })
    const page = await context.newPage()
    await page.goto(url)
    await page.locator('#app-bar .appbar [aria-label="Menu"]').first().click()
    await page.locator('#app-drawer .account-trigger').click()
    await expect(page.locator('#app-drawer .account-panel')).toBeVisible()
    const { violations } = await new AxeBuilder({ page }).include('#app-drawer').analyze()
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    await context.close()
  })
}
