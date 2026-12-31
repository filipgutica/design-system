import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// The stat cards in the catalogue, and the dashboard recipe they link to.
const catalogue = new URL('../../language/components.html#stat-card', import.meta.url).href
const dashboard = new URL('../../language/visualizations/dashboard.html', import.meta.url).href
const view = ['#range', '#totals', '#trend', '#check', '#compare', '#days']
const viewHtml = (page: Page) => Promise.all(view.map((part) => page.locator(part).innerHTML()))
const period = (page: Page, name: string) => page.getByRole('group', { name: 'Period' }).getByRole('button', { name, exact: true })

test('the Stat card links to a dashboard whose period and daily evidence agree', async ({ page }) => {
  await page.goto(catalogue)
  await page.getByRole('link', { name: 'Dashboard example', exact: true }).click()
  await expect(period(page, '7 days')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('status')).toHaveText('Oct 22–28, 2026 (UTC)')
  await expect(page.locator('#totals .stat-context').first()).toHaveText('up 8.6% vs prior 7d')
  await expect(page.getByText('3 of 7d recorded')).toBeVisible()

  await period(page, '14 days').focus()
  await page.keyboard.press('Enter')
  await expect(period(page, '14 days')).toHaveAttribute('aria-pressed', 'true')
  await expect(period(page, '7 days')).toHaveAttribute('aria-pressed', 'false')
  await expect(period(page, '14 days')).toBeFocused()
  await expect(page.getByRole('status')).toHaveText('Oct 15–28, 2026 (UTC)')
  await expect(page.locator('#totals .stat-context').first()).toHaveText('up 5.7% vs prior 14d')
  await expect(page.getByText('10 of 14d recorded')).toBeVisible()

  await page.getByRole('link', { name: 'Oct 24 No completion data' }).press('Enter')
  const missing = page.getByRole('row', { name: 'Oct 24 52 No data' })
  await expect(missing).toBeVisible()
  await expect(missing.getByRole('rowheader')).toBeFocused()
  await expect(page.getByRole('row', { name: 'Oct 25 21 0' })).toBeVisible()
  await expect(page.getByRole('row')).toHaveCount(15)
})

test('each total and comparison matches the daily rows, and a period without complete data on both sides has no comparison', async ({ page }) => {
  await page.goto(dashboard)
  const column = (cell: number) => page.locator('#days tr').evaluateAll((rows, at) => rows.map((row) => row.children[at].textContent!), cell)
  const sum = (values: string[]) => values.reduce((total, value) => total + (value === 'No data' ? 0 : Number(value)), 0)
  const totals = async () => (await page.locator('#totals .stat-value').allTextContents()).map((text) => Number(text.replace(/\D/g, '')))
  const received: Record<number, number> = {}
  for (const days of [7, 14, 28]) {
    await period(page, `${days} days`).click()
    expect(await page.locator('#days tr').count()).toBe(days)
    expect(await totals()).toEqual([sum(await column(1)), sum(await column(2))])
    received[days] = sum(await column(1))
  }
  expect(2 * received[7] - received[14]).toBe(26)
  expect(2 * received[14] - received[28]).toBe(34)
  // 28 days: Received is complete, but nothing comes before it.
  await expect(page.getByText(/vs prior/)).toHaveCount(0)
  await expect(page.getByText('No full prior 28d')).toHaveCount(1)
  await expect(page.getByText('24 of 28d recorded')).toBeVisible()
  // Completed is incomplete in the other two, so only Received compares.
  for (const days of [7, 14]) {
    await period(page, `${days} days`).click()
    await expect(page.getByText(/vs prior/)).toHaveCount(1)
  }
})

test('the trend breaks at missing days, keeps isolated days, and draws a measured zero on the baseline', async ({ page }) => {
  await page.goto(dashboard)
  await expect(page.locator('#trend .dashboard-plot .completed')).toHaveAttribute('d', /^M[^L]+M[^L]+M[^L]+$/)
  await expect(page.locator('#trend .dashboard-plot .received')).toHaveAttribute('d', /^M[^M]+$/)
  // Oct 22, 25, and 27; Oct 25 is the measured zero, at the bottom of the 0 to 100 plot.
  const marks = await page.locator('#trend .dashboard-plot > svg .completed-marker').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')!.match(/^M([\d.]+) ([\d.]+)h0$/)!.slice(1).map(Number)))
  expect(marks.map(([x]) => x)).toEqual([0, 50, 83.3])
  expect(marks.map(([, y]) => y === 100)).toEqual([false, true, false])
  // Shape and a visible name tell the series apart, not colour alone.
  const cap = (selector: string) => page.locator(selector).first().evaluate((path) => getComputedStyle(path).strokeLinecap)
  expect([await cap('.received-marker'), await cap('.completed-marker')]).toEqual(['round', 'square'])
  await expect(page.locator('#trend .dashboard-plot .end')).toHaveText(['Received', 'Completed'])
})

test('the series names stay apart and inside the page column in every period', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto(dashboard)
  for (const days of [7, 14, 28]) {
    await period(page, `${days} days`).click()
    const [a, b] = await page.locator('#trend .dashboard-plot .end').evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect().toJSON()))
    expect(Math.abs(a.top - b.top), `${days} days`).toBeGreaterThanOrEqual(a.height)
    const edge = await page.locator('#totals').evaluate((group) => group.getBoundingClientRect().right)
    expect(Math.max(a.right, b.right), `${days} days`).toBeLessThanOrEqual(edge)
  }
})

test('the page as sent, before scripts run, is the 7-day view', async ({ page, browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const still = await context.newPage()
  await still.goto(dashboard)
  await expect(still.getByRole('group', { name: 'Period' })).toBeHidden()
  await expect(still.getByRole('img', { name: /^Jobs per day/ })).toBeVisible()
  await expect(still.getByRole('table', { name: 'Daily counts' })).toBeVisible()
  await page.goto(dashboard)
  await period(page, '14 days').click()
  expect(await viewHtml(page)).not.toEqual(await viewHtml(still))
  await period(page, '7 days').click()
  expect(await viewHtml(page)).toEqual(await viewHtml(still))
  await context.close()
})

// The recipe is copied, so its script must hold for other counts and dates than the example's.
const withData = async (page: Page, { start = '2026-10-01', received, completed }: { start?: string, received: (number | null)[], completed: (number | null)[] }) => {
  const swap = (html: string, line: RegExp, value: string) => {
    expect(html).toMatch(line)
    return html.replace(line, value)
  }
  let html = readFileSync(new URL(dashboard), 'utf8')
  html = swap(html, /const START = '[^']+';/, `const START = '${start}';`)
  html = swap(html, /const RECEIVED = \[[^\]]+\];/, `const RECEIVED = ${JSON.stringify(received)};`)
  html = swap(html, /const COMPLETED = \[[^\]]+\];/, `const COMPLETED = ${JSON.stringify(completed)};`)
  await page.setContent(html)
}
const days = (value: number | null) => Array<number | null>(28).fill(value)

test('marks only the latest count and a day no line reaches', async ({ page }) => {
  await page.goto(dashboard)
  await period(page, '14 days').click()
  const marks = (series: string) => page.locator(`#trend .dashboard-plot > svg .${series}-marker`).evaluateAll((nodes) => nodes.map((node) => Number(node.getAttribute('d')!.match(/^M([\d.]+)/)![1])))
  expect(await marks('received')).toEqual([100])
  // Oct 25 and 27, days 11 and 13 of 14.
  expect(await marks('completed')).toEqual([76.9, 92.3])
})

test('the axis fits large, small, and all-zero counts', async ({ page }) => {
  for (const [value, ticks] of [[5000, ['0', '2.5K', '5K']], [3, ['0', '2', '4']], [0, ['0', '1', '2']]] as const) {
    await withData(page, { received: days(value), completed: days(0) })
    await period(page, '14 days').click()
    await expect(page.locator('#trend .dashboard-plot .tick'), String(value)).toHaveText([...ticks])
  }
})

test('the range names each month and year that it crosses', async ({ page }) => {
  for (const [start, range] of [['2026-09-14', 'Sep 28–Oct 11, 2026 (UTC)'], ['2026-12-07', 'Dec 21, 2026–Jan 3, 2027 (UTC)']]) {
    await withData(page, { start, received: days(1), completed: days(1) })
    await period(page, '14 days').click()
    await expect(page.getByRole('status')).toHaveText(range)
  }
})

test('a series with no data says so, and a fall and no change are worded', async ({ page }) => {
  await withData(page, { received: [...Array(14).fill(3), ...Array(14).fill(2)], completed: days(null) })
  await period(page, '14 days').click()
  await expect(page.locator('#totals .stat-context')).toHaveText(['down 33% vs prior 14d', '0 of 14d recorded'])
  await expect(page.locator('#totals .stat-value')).toHaveText(['28 jobs', 'No data'])
  await period(page, '7 days').click()
  await expect(page.locator('#totals .stat-context').first()).toHaveText('Same as prior 7d')
})

test('a date opens the daily counts and moves focus itself, without the browser following the link', async ({ page }) => {
  await page.goto(dashboard)
  await page.evaluate(() => addEventListener('click', (event) => { if ((event.target as Element).closest('a')) event.preventDefault() }, true))
  await page.getByRole('link', { name: 'Oct 24 No completion data' }).click()
  await expect(page.locator('#daily')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Daily counts' })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#day-2026-10-24')).toBeFocused()
})

test('the table takes the plot\'s place without moving the page', async ({ page }) => {
  await page.goto(dashboard)
  await period(page, '28 days').click()
  const card = page.locator('.detail > section').first()
  const height = (await card.boundingBox())!.height
  const toggle = page.getByRole('button', { name: 'Daily counts' })
  await expect(page.getByRole('table', { name: 'Daily counts' })).toBeHidden()
  await toggle.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('table', { name: 'Daily counts' })).toBeVisible()
  await expect(page.locator('#trend .dashboard-plot')).toBeHidden()
  expect(Math.abs((await card.boundingBox())!.height - height)).toBeLessThanOrEqual(1)
  await page.keyboard.press('Enter')
  await expect(page.locator('#trend .dashboard-plot')).toBeVisible()
})

test('each day to check is one row, and the whole row opens it', async ({ page }) => {
  await page.goto(dashboard)
  const rows = page.locator('#check a')
  await expect(rows).toHaveText(['Oct 28 No completion data', 'Oct 26 No completion data', 'Oct 25 No jobs completed', 'Oct 24 No completion data', 'Oct 23 No completion data'])
  for (const row of await rows.all()) await expect(row).toHaveCSS('text-decoration-line', 'none')
  const { width, height } = (await rows.nth(2).boundingBox())!
  await rows.nth(2).click({ position: { x: width - 4, y: height - 4 } })
  await expect(page.locator('#day-2026-10-25')).toBeFocused()
})

test('a day opened from the list or the address is in view below the sticky header', async ({ page }) => {
  const clear = async (id: string) => {
    const [row, head] = [(await page.locator(id).boundingBox())!, (await page.locator('.daily thead th').first().boundingBox())!]
    expect(row.y).toBeGreaterThanOrEqual(head.y + head.height - 1)
  }
  // Oct 14 is in the 28-day table only.
  await page.goto(`${dashboard}#day-2026-10-14`)
  await expect(page.locator('#day-2026-10-14')).toBeFocused()
  await expect(period(page, '28 days')).toHaveAttribute('aria-pressed', 'true')
  await clear('#day-2026-10-14')
  await page.goto('about:blank')
  await page.goto(`${dashboard}#day-2026-10-25`)
  await expect(page.locator('#day-2026-10-25')).toBeFocused()
  await expect(period(page, '7 days')).toHaveAttribute('aria-pressed', 'true')
  // From below: a day above the scrolled part must not stop under the header.
  await period(page, '28 days').click()
  await page.locator('.daily').evaluate((table) => { table.scrollTop = table.scrollHeight })
  await page.evaluate(() => { location.hash = '#day-2026-10-10' })
  await expect(page.locator('#day-2026-10-10')).toBeFocused()
  await clear('#day-2026-10-10')
  // A day the chosen period already holds does not change the period, nor does Back.
  await page.evaluate(() => { location.hash = '#day-2026-10-25' })
  await expect(page.locator('#day-2026-10-25')).toBeFocused()
  await expect(period(page, '28 days')).toHaveAttribute('aria-pressed', 'true')
  await page.goBack()
  await expect(page.locator('#day-2026-10-10')).toBeFocused()
  await expect(period(page, '28 days')).toHaveAttribute('aria-pressed', 'true')
})

test('the names stay above the dates, and a shared stretch shows both lines', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.goto(dashboard)
  await withData(page, { received: days(0), completed: days(0) })
  const bottoms = await page.locator('#trend .dashboard-plot .end').evaluateAll((names) => names.map((name) => name.getBoundingClientRect().bottom))
  const dates = await page.locator('#trend .dashboard-plot .day').first().evaluate((day) => day.getBoundingClientRect().top)
  for (const bottom of bottoms) expect(bottom).toBeLessThanOrEqual(dates)
  await page.goto(dashboard)
  await withData(page, { received: Array(7).fill(30), completed: [15, 30, 30, 30, 30, 30, 35] })
  const shared = page.locator('#trend .dashboard-plot .shared')
  await expect(shared).toHaveAttribute('d', /^(?:M[^ML]+L[^ML]+){4}$/)
  const width = (selector: string) => page.locator(selector).first().evaluate((path) => parseFloat(getComputedStyle(path).strokeWidth))
  expect(await width('#trend .dashboard-plot .shared')).toBeGreaterThan(await width('#trend .dashboard-plot .completed'))
  await page.reload()
  await page.goto(dashboard)
  await expect(page.locator('#trend .dashboard-plot .shared')).toHaveCount(0)
})

test('stat cards show a gap, a measured zero, and missing data as three different things', async ({ page }) => {
  await page.goto(catalogue)
  const card = (label: string) => page.locator('#stat-card .state:not([inert]) .stat', { has: page.getByText(label, { exact: true }) })
  await expect(card('Received')).toContainText('up 8.6% vs prior 7d')
  await expect(card('Received').locator('.stat-trend path').first()).toHaveAttribute('d', /^M[^M]+$/)
  // The fill resolves to a gradient on this page, and a lone day has none.
  const fill = (await card('Received').locator('.stat-trend .area').evaluate((path) => getComputedStyle(path).fill)).match(/#([\w-]+)/)![1]
  await expect(page.locator(`linearGradient#${fill}`)).toHaveCount(1)
  await expect(card('Completed').locator('.stat-trend .area')).toHaveCount(0)
  await expect(card('Completed')).toContainText('3 of 7d recorded')
  await expect(card('Completed').locator('.stat-trend .lone')).toHaveAttribute('d', /^(?:M[\d.]+ [\d.]+h0){3}$/)
  await expect(card('Failed').locator('.stat-value')).toHaveText('0 jobs')
  await expect(card('Failed').locator('.stat-trend path').first()).toHaveAttribute('d', /^M0 100(?:L[\d.]+ 100){6}$/)
  await expect(card('Retried').locator('.stat-value')).toHaveText('No data')
  await expect(card('Retried').locator('.stat-trend')).toHaveCount(0)
})

test('one figure has a fill and a dashed earlier period, and no comparison without two complete periods', async ({ page }) => {
  await page.goto(dashboard)
  const chart = page.locator('#compare')
  await expect(chart.locator('.stat-value')).toHaveText('328 up 8.6%')
  await expect(chart.locator('.area')).toHaveCount(1)
  await expect(chart.locator('.dashboard-plot .prior')).toHaveCSS('stroke-dasharray', '5px, 4px')
  await expect(chart.locator('.key')).toHaveText('These 7 daysPrior 7 days')
  await expect(chart.locator('.dashboard-plot')).toHaveAttribute('aria-label', 'Jobs received per day, Oct 22 to Oct 28. These 7 days: 21 to 58 a day, 7 of 7 days recorded. Prior 7 days: 24 to 53 a day, 7 of 7 days recorded. Every value is in Daily counts.')
  await expect(page.locator('#days tr').first().locator('td').last()).toHaveText('46')
  await expect(chart.locator('.prior-shared')).toHaveCount(0)
  await period(page, '28 days').click()
  await expect(chart).toHaveText('Jobs receivedTwo complete periods are needed to compare.')
  await expect(page.locator('#prior-head')).toBeHidden()
})

test('a missing day in the current period removes the comparison from the chart and the table', async ({ page }) => {
  await withData(page, { received: days(20).with(-1, null), completed: days(0) })
  await expect(page.locator('#compare')).toContainText('Two complete periods are needed to compare.')
  await expect(page.locator('#prior-head')).toBeHidden()
  await expect(page.locator('#days tr').first().locator('td')).toHaveCount(2)
})

test('an earlier period with the same counts still shows beside the current line', async ({ page }) => {
  await withData(page, { received: days(20), completed: days(0) })
  await expect(page.locator('#compare .prior-shared')).toHaveAttribute('d', /^(M[^L]+L[^M]+){6}$/)
  await expect(page.locator('#compare .prior-shared')).toHaveCSS('stroke-width', '6px')
})

test('a change is a percentage, or the plain difference when the prior period is zero', async ({ page }) => {
  for (const [before, now, text] of [[0, 3, 'up 21'], [4, 0, 'down 100%'], [1, 3, 'up 200%'], [9999, 10000, 'up <0.1%'], [0, 0, 'Same as']] as const) {
    await withData(page, { received: [...days(before).slice(7), ...Array(7).fill(now)], completed: days(0) })
    await expect(page.locator('#totals .stat-context').first(), text).toHaveText(`${text}${text === 'Same as' ? '' : ' vs'} prior 7d`)
    await expect(page.locator('#compare .stat-value')).toHaveText(text === 'Same as' ? '0' : `${(now * 7).toLocaleString('en-US')} ${text}`)
  }
})

/** The place of a day, as a share of a sparkline's width. */
const over = async (page: Page, card: number, share: number) => {
  const box = (await page.locator('#totals .stat-plot').nth(card).boundingBox())!
  return [box.x + box.width * share, box.y + box.height / 2] as const
}
const readouts = (page: Page) => page.locator('#totals .stat-readout')

test('a pointer reads one day on every stat card, and Escape, leaving, and another period end it', async ({ page }) => {
  await page.goto(dashboard)
  const before = await page.locator('#totals').innerHTML()
  await page.mouse.move(...await over(page, 0, 5 / 6))
  await expect(readouts(page)).toHaveText(['58 Oct 27', '36 Oct 27'])
  await expect(page.locator('#totals .stat-dot')).toHaveCount(2)
  await expect(readouts(page).first()).toHaveAttribute('aria-hidden', 'true')
  // A gap says so, and has no dot.
  await page.mouse.move(...await over(page, 1, 1 / 6))
  await expect(readouts(page)).toHaveText(['55 Oct 23', 'No data Oct 23'])
  await expect(page.locator('#totals .stat-dot')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(readouts(page)).toHaveCount(0)
  await page.mouse.move(...await over(page, 1, 0.5))
  await expect(readouts(page)).toHaveText(['21 Oct 25', '0 Oct 25'])
  await page.mouse.move(1, 1)
  // Nothing of it stays behind.
  expect(await page.locator('#totals').innerHTML()).toBe(before)
  // From the keyboard, so the pointer stays on the trend.
  await period(page, '14 days').focus()
  const [x, y] = await over(page, 0, 1 / 2)
  await page.mouse.move(x, y)
  await expect(readouts(page)).toHaveCount(2)
  await page.keyboard.press('Enter')
  await expect(period(page, '14 days')).toHaveAttribute('aria-pressed', 'true')
  await expect(readouts(page)).toHaveCount(0)
  // The 14 days start on Oct 15, so 4 of the 13 steps along is Oct 19.
  await page.mouse.move(...await over(page, 0, 4 / 13))
  await expect(readouts(page).first()).toHaveText('41 Oct 19')
})

test('the readout stays inside a 170px stat card, off the dot and the context line', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 })
  await page.goto(dashboard)
  await page.locator('#totals').evaluate((group) => { group.style.gridTemplateColumns = '170px 170px' })
  for (const count of [7, 14, 28]) {
    await period(page, `${count} days`).click()
    // One line, whatever it says.
    for (const context of await page.locator('#totals .stat-context').all()) expect((await context.boundingBox())!.height, `${count} days`).toBeLessThan(24)
    for (const index of [0, 1]) for (const share of [0, 0.25, 0.5, 0.75, 0.999]) {
      await page.mouse.move(...await over(page, index, share))
      const card = page.locator('#totals .stat').nth(index)
      const box = async (selector: string) => (await card.locator(selector).boundingBox())!
      const [pill, area, context] = [await box('.stat-readout'), await box('.stat-plot'), await box('.stat-context')]
      expect(pill.x).toBeGreaterThanOrEqual(area.x - 0.5)
      expect(pill.x + pill.width).toBeLessThanOrEqual(area.x + area.width + 0.5)
      expect(pill.y).toBeGreaterThanOrEqual(context.y + context.height - 0.5)
      if (await card.locator('.stat-dot').count()) {
        const dot = await box('.stat-dot')
        // 8px and its 2px ring.
        expect([dot.width, dot.height]).toEqual([12, 12])
        expect(pill.y + pill.height <= dot.y + 0.5 || pill.y >= dot.y + dot.height - 0.5, `${count} days, ${share}`).toBe(true)
      }
    }
  }
})

test('a finger reads a day, keeps it until a press elsewhere, and scrolls the page', async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, viewport: { width: 390, height: 600 } })
  const page = await context.newPage()
  await page.goto(dashboard)
  const [x, y] = await over(page, 0, 0.5)
  await page.touchscreen.tap(x, y)
  await expect(readouts(page)).toHaveText(['21 Oct 25', '0 Oct 25'])
  await page.touchscreen.tap(5, 5)
  await expect(readouts(page)).toHaveCount(0)
  const touch = await context.newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', left = 0, top = 0) => touch.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: left, y: top }] })
  await send('touchStart', x, y)
  for (const step of [20, 40, 80, 200]) await send('touchMove', x + step, y)
  await send('touchEnd')
  await expect(readouts(page)).toHaveText(['50 Oct 28', 'No data Oct 28'])
  await send('touchStart', x, y)
  for (const step of [20, 60, 100, 140]) await send('touchMove', x, y - step)
  await send('touchEnd')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(50)
  await expect(readouts(page)).toHaveCount(0)
  await context.close()
})

test('the catalogue shows a readout on a line, on bars, and at a gap', async ({ page }) => {
  await page.goto(catalogue)
  const pinned = page.locator('#stat-card .stat-readout')
  await expect(pinned).toHaveText(['58 Oct 27', '6 Mar 6', 'No data Oct 28'])
  await expect(page.locator('#stat-card .stat-trend .dim')).toHaveCSS('opacity', '0.4')
  await page.emulateMedia({ forcedColors: 'active' })
  await expect(page.locator('#stat-card .stat-trend .dim')).toHaveCSS('opacity', '1')
})

test('Find leads from chart words to the Stat card', async ({ page }) => {
  await page.goto(catalogue)
  for (const [word, found] of [['chart', ['Stat card']], ['analytics', ['Stat card']], ['dashboard', ['Stat card']], ['sparkline', ['Stat card', 'Sparkline']]] as const) {
    await page.locator('#find').fill(word)
    await expect(page.locator('#rail .rail-list a:visible'), word).toHaveText([...found])
  }
})

test('the detail sits beside the trend on a wide page and below it on a narrow one', async ({ page }) => {
  const boxes = async () => [(await page.locator('#trend').boundingBox())!, (await page.locator('#check').boundingBox())!]
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(dashboard)
  const [trend, check] = await boxes()
  expect(check.x).toBeGreaterThanOrEqual(trend.x + trend.width)
  await page.setViewportSize({ width: 800, height: 900 })
  const [above, below] = await boxes()
  expect(below.y).toBeGreaterThanOrEqual(above.y + above.height)
  const targets = await page.locator('#check a, .quiet-action, footer a, .segmented').evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height))
  expect(targets.length).toBeGreaterThan(5)
  for (const height of targets) expect(height).toBeGreaterThanOrEqual(44)
})

test('forced colors keep both series and the stat card edges', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' })
  await page.goto(dashboard)
  const system = (color: string) => page.evaluate((value) => {
    const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: `color:${value}` }))
    const { color: computed } = getComputedStyle(probe)
    probe.remove()
    return computed
  }, color)
  const stroke = (selector: string) => page.locator(selector).first().evaluate((path) => getComputedStyle(path).stroke)
  expect(await stroke('#trend .dashboard-plot .received')).toBe(await system('CanvasText'))
  expect(await stroke('#trend .dashboard-plot .completed')).toBe(await system('Highlight'))
  expect(await stroke('.stat-trend path')).toBe(await system('CanvasText'))
  expect(await page.locator('.stat').first().evaluate((card) => getComputedStyle(card).borderTopColor)).not.toBe('rgba(0, 0, 0, 0)')
  const toggle = page.getByRole('button', { name: 'Daily counts' })
  expect(await toggle.evaluate((button) => getComputedStyle(button).backgroundColor)).not.toBe(await system('Highlight'))
  await toggle.click()
  await expect(toggle).toHaveCSS('background-color', await system('Highlight'))
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`dashboard fits its viewport, passes axe, and draws its marks at 3:1 in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme })
    for (const width of [320, 390, 720, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(dashboard)
      await page.getByRole('button', { name: 'Daily counts' }).click()
      await period(page, '28 days').click()
      expect((await new AxeBuilder({ page }).analyze()).violations, `${width}px, table`).toEqual([])
      await page.getByRole('button', { name: 'Daily counts' }).click()
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBe(width)
      expect((await new AxeBuilder({ page }).analyze()).violations, `${width}px`).toEqual([])
    }
    // axe does not measure SVG strokes.
    const ratios = await page.evaluate(() => {
      const luminance = (color: string) => {
        const [r, g, b] = color.match(/[\d.]+/g)!.slice(0, 3).map((part) => Number(part) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const ratio = (a: string, b: string) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }
      const stroke = (selector: string) => getComputedStyle(document.querySelector(selector)!).stroke
      const card = getComputedStyle(document.querySelector('#trend')!.closest('section')!).backgroundColor
      const stat = getComputedStyle(document.querySelector('.stat')!).backgroundColor
      return [ratio(stroke('#trend .dashboard-plot .received'), card), ratio(stroke('#trend .dashboard-plot .completed'), card), ratio(stroke('.stat-trend path'), stat)]
    })
    for (const ratio of ratios) expect(ratio).toBeGreaterThanOrEqual(3)
  })
}

test('short histories keep the selected calendar, flag missing receipts and distinguish near and equal counts', async ({ page }) => {
  await page.goto(dashboard)
  await withData(page, { received: [5000, null, 5000, null, 5000, null, 5000, null, null], completed: [5000, null, 4997, null, 5003, null, 4980, null, 5000] })
  await period(page, '28 days').click()
  expect.soft(await page.locator('#days tr').count()).toBe(28)
  expect.soft(await page.locator('#trend .dashboard-plot').getAttribute('aria-label')).toContain('4 of 28 days recorded')
  await page.setViewportSize({ width: 320, height: 800 })
  const marks = (series: string) => page.locator(`#trend .dashboard-plot > svg .${series}-marker`).evaluateAll((nodes) =>
    nodes.map((node) => ({ x: node.getBoundingClientRect().x, y: node.getBoundingClientRect().y, size: parseFloat(getComputedStyle(node).strokeWidth) })))
  const received = await marks('received')
  const completed = await marks('completed')
  expect.soft(received[1].x - received[0].x).toBeGreaterThan(received[0].size)
  // Higher counts must stay above lower counts even when their SVG points round to the same pixel.
  for (const index of [0, 1, 2, 3]) {
    const [above, below] = index === 2 ? [completed[index], received[index]] : [received[index], completed[index]]
    expect.soft(below.y - above.y).toBeGreaterThan((above.size + below.size) / 2)
  }
  const link = page.getByRole('link', { name: 'Oct 9 No received data' })
  await expect(link).toBeVisible({ timeout: 1000 })
  await link.press('Enter')
  await expect(page.locator('#day-2026-10-09')).toBeFocused()
})

test('close marks stay on the baseline and ceiling, including ties', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 })
  await page.goto(dashboard)
  await withData(page, { received: [200, null, 5, null, 0, null, 200, null, 0], completed: [199, null, 0, null, 0, null, 200, null, 1] })
  await period(page, '14 days').click()
  const plot = page.locator('#trend .dashboard-plot > svg')
  // elementFromPoint sees only the viewport.
  await plot.scrollIntoViewIfNeeded()
  const marks = await plot.evaluate((svg) => {
    const box = svg.getBoundingClientRect()
    return ['received', 'completed'].map((key) => Array.from(svg.querySelectorAll('.' + key + '-marker'), (mark) => {
      const { x, y } = mark.getBoundingClientRect()
      const hit = document.elementFromPoint(x + (key === 'received' ? -1 : 1), y + (y > box.top + box.height / 2 ? -1 : 1))
      return { height: Math.round(200 * (box.bottom - y) / box.height), visible: hit === mark }
    }))
  })
  expect.soft(marks.map((series) => series.map((mark) => mark.height))).toEqual([[200, 5, 0, 200, 0], [199, 0, 0, 200, 1]])
  for (const series of marks) expect.soft(series.map((mark) => mark.visible)).toEqual(Array(5).fill(true))
})
