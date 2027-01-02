import { expect, test, type Locator } from '@playwright/test'

// DESIGN.md "Shared edges": what starts together starts within half a pixel, at every width and zoom.
const url = new URL('../../language/components.html', import.meta.url).href

/** Where the text itself is drawn, without its box's padding. */
const text = (locator: Locator) => locator.evaluate((el) => {
  const range = document.createRange()
  range.selectNodeContents(el)
  const { left, right, top, bottom } = range.getBoundingClientRect()
  return { left, right, middle: (top + bottom) / 2 }
})
const box = (locator: Locator) => locator.evaluate((el) => {
  const { left, right } = el.getBoundingClientRect()
  return { left, right, centre: (left + right) / 2 }
})

for (const [name, width] of [['a wide screen', 1280], ['a phone', 375], ['a 320px viewport', 320]] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('the title, the selected tab, and the text of a table start on one edge, which only the fills pass', async ({ page }) => {
      await page.goto(url)
      const demo = page.locator('.page-demo')
      const { left } = await text(demo.locator('.page-demo-title'))
      expect((await box(demo.getByRole('tab').first())).left).toBeCloseTo(left, 0)
      const row = demo.locator('tbody tr').first()
      expect((await text(row.locator('th'))).left).toBeCloseTo(left, 0)
      expect(left - (await box(row)).left).toBeCloseTo(8, 0)
      // Every table as wide as the page ends its rows 8px past the page's right edge too.
      const { right } = await box(demo)
      for (const table of await page.locator('#table .state.wide tbody').all()) expect((await box(table)).right - right).toBeCloseTo(8, 0)
      if (width > 640) {
        expect((await text(demo.locator('thead th').first())).left).toBeCloseTo(left, 0)
        const lines = await row.locator('> *').evaluateAll((cells) => [cells[0]!, cells.at(-1)!].map((cell) => getComputedStyle(cell).backgroundSize))
        expect(lines).toEqual(['calc(100% - 8px) 1px', 'calc(100% - 8px) 1px'])
      } else {
        const [name, owner] = [await row.locator('th').boundingBox(), await row.locator('td[data-label="Owner"]').boundingBox()]
        expect(owner!.y).toBeGreaterThanOrEqual(name!.y + name!.height)
        expect(await row.evaluate((el) => getComputedStyle(el).backgroundSize)).toBe('calc(100% - 16px) 1px')
        // An empty State is out of view, and still a cell, so Owner stays the third.
        await row.locator('td[data-label="State"]').evaluate((cell) => cell.replaceChildren())
        expect((await row.locator('td[data-label="State"]').boundingBox())!.height).toBe(1)
        await expect(page.getByRole('table', { name: 'Monitors', exact: true }).getByRole('row', { name: /API latency/ }).getByRole('cell').nth(1)).toHaveText('Robin')
        // One line under the row, and none under its values.
        const shades = await row.evaluate((el) => [el, ...el.children].map((each) => getComputedStyle(each).backgroundImage.includes('rgba(0, 0, 0, 0)') || getComputedStyle(each).backgroundImage === 'none'))
        expect(shades).toEqual([false, true, true, true, true])
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
    })

    test('a click anywhere on a row follows its link', async ({ page }) => {
      await page.goto(url)
      const row = page.getByRole('table', { name: 'Monitors', exact: true }).getByRole('row').filter({ hasText: 'Robin' })
      await row.getByText('Robin').click({ force: true })
      expect(new URL(page.url()).hash).toBe('#table')
    })

    test('names share one column in a navigation list with child rows, and so do the counts', async ({ page }) => {
      await page.goto(url)
      const list = page.getByRole('navigation', { name: 'Sample app' })
      const names = await list.locator('a > span:not(.nav-count)').all()
      const counts = await list.locator('.nav-count').all()
      expect([names.length, counts.length]).toEqual([5, 3])
      const starts = await Promise.all(names.map(async (each) => (await text(each)).left))
      const ends = await Promise.all(counts.map(async (each) => (await box(each)).right))
      for (const start of starts) expect(start).toBeCloseTo(starts[0]!, 0)
      for (const end of ends) expect(end).toBeCloseTo(ends[0]!, 0)
      const line = await list.locator('li > ul').evaluate((el) => el.getBoundingClientRect().left)
      expect(Math.abs(line - (await box(list.locator('.icon').nth(1))).centre)).toBeLessThanOrEqual(0.5)
    })
  })
}

test('the sidebar has one icon column and one name column, which stay put when it folds', async ({ page }) => {
  await page.goto(url)
  const sidebar = page.locator('[data-app-sidebar]')
  await sidebar.scrollIntoViewIfNeeded()
  const marks = sidebar.locator('[data-fold] .icon, nav .icon, .face')
  const centres = () => marks.evaluateAll((els) => els.map((el) => el.getBoundingClientRect()).map(({ left, right }) => (left + right) / 2))
  const open = await centres()
  expect(open).toHaveLength(7)
  expect(Math.max(...open) - Math.min(...open)).toBeLessThanOrEqual(0.5)
  const start = (await text(sidebar.getByText('Reports'))).left
  expect((await text(sidebar.locator('.face + span'))).left).toBeCloseTo(start, 0)
  expect((await text(sidebar.locator('.app-identity'))).left).toBeCloseTo(start, 0)
  expect(start - (await box(sidebar.locator('.face'))).right).toBeCloseTo(8, 0)
  expect((await text(sidebar.locator('.group-label'))).left).toBeCloseTo((await box(sidebar.locator('nav .icon').first())).left, 0)
  await sidebar.locator('[data-fold]').click()
  await expect.poll(() => sidebar.evaluate((el) => el.getBoundingClientRect().width)).toBe(56)
  for (const [index, centre] of (await centres()).entries()) expect(centre).toBeCloseTo(open[index]!, 0)
  // The stacked actions keep the rows' rhythm, and the rows start a group's gap below them.
  const gap = async (above: Locator, below: Locator) => (await below.boundingBox())!.y - (await above.boundingBox())!.y - (await above.boundingBox())!.height
  const links = sidebar.locator('nav a')
  expect(await gap(sidebar.locator('.app-sidebar-head .quiet-action').last(), links.first())).toBeCloseTo(await gap(links.nth(2), links.nth(3)), 0)
  const steps = (locator: Locator) => locator.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top)).then(([first, second]) => second! - first!)
  expect(await steps(sidebar.locator('.app-sidebar-head .icon'))).toBeCloseTo(await steps(sidebar.locator('nav .icon')), 0)
})

test('column names are quieter than the row’s name, and forced colors keep the lines and the selected row', async ({ page }) => {
  await page.goto(url)
  const table = page.getByRole('table', { name: 'Monitors', exact: true })
  const look = (locator: Locator) => locator.evaluate((el) => { const { color, fontSize, fontWeight } = getComputedStyle(el); return { color, size: parseFloat(fontSize), fontWeight } })
  const [column, name, value] = await Promise.all([look(table.locator('thead th').first()), look(table.locator('tbody th').first()), look(table.locator('tbody td').nth(1))])
  expect(column.size).toBeLessThan(name.size)
  expect(column.color).not.toBe(name.color)
  expect([name.fontWeight, value.fontWeight]).toEqual(['500', '400'])
  await page.emulateMedia({ forcedColors: 'active' })
  const selected = page.locator('#table tr[aria-selected="true"] th')
  expect(await selected.evaluate((el) => getComputedStyle(el).borderInlineStartWidth)).toBe('2px')
  const lines = await table.locator('tr').evaluateAll((rows) => rows.map((row) => getComputedStyle(row.firstElementChild!).borderBottomWidth))
  expect(lines).toEqual(['1px', '1px', '1px', '0px'])
})

test('a row’s name has no underline, and the line above a hovered or selected row is hidden, under the column names too', async ({ page }) => {
  await page.goto(url)
  const table = page.getByRole('table', { name: 'Monitors', exact: true })
  const rows = table.locator('tbody tr')
  const line = (row: Locator) => row.locator('th').first().evaluate((el) => getComputedStyle(el).getPropertyValue('--table-line'))
  const header = table.locator('thead tr')
  expect(await rows.locator('th a').evaluateAll((links) => links.map((link) => getComputedStyle(link).textDecorationLine))).toEqual(['none', 'none', 'none'])
  await rows.nth(1).hover()
  expect([await line(header), await line(rows.nth(0))]).toEqual([expect.not.stringMatching(/^(transparent)?$/), 'transparent'])
  await rows.nth(0).hover()
  expect(await line(header)).toBe('transparent')
  await page.mouse.move(0, 0)
  await rows.nth(0).evaluate((row) => row.setAttribute('aria-selected', 'true'))
  expect(await line(header)).toBe('transparent')
})
