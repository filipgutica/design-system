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

for (const [name, width] of [['a wide screen', 1280], ['a phone', 375], ['a page zoomed to 400%', 320]] as const) {
  test.describe(`on ${name}`, () => {
    test.use({ viewport: { width, height: 800 } })

    test('the title, the selected tab, and the text of a table start on one edge, and its lines are no wider', async ({ page }) => {
      await page.goto(url)
      const demo = page.locator('.page-demo')
      const { left } = await text(demo.locator('.page-demo-title'))
      expect((await box(demo.getByRole('tab').first())).left).toBeCloseTo(left, 0)
      const heads = demo.locator('thead th')
      expect((await text(heads.first())).left).toBeCloseTo(left, 0)
      expect((await text(demo.locator('tbody th').first())).left).toBeCloseTo(left, 0)
      const scroller = await demo.locator('.table-scroll').evaluate((el) => ({ over: el.scrollWidth - el.clientWidth, left: el.getBoundingClientRect().left }))
      expect(left - scroller.left).toBeCloseTo(8, 0)
      const lines = await heads.evaluateAll((cells) => [cells[0]!, cells.at(-1)!].map((cell) => getComputedStyle(cell).backgroundSize))
      expect(lines).toEqual(['calc(100% - 8px) 1px', 'calc(100% - 8px) 1px'])
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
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
  expect((await text(sidebar.locator('.group-label'))).left).toBeCloseTo(start, 0)
  await sidebar.locator('[data-fold]').click()
  await expect.poll(() => sidebar.evaluate((el) => el.getBoundingClientRect().width)).toBe(56)
  for (const [index, centre] of (await centres()).entries()) expect(centre).toBeCloseTo(open[index]!, 0)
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
