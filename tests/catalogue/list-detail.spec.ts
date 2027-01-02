import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

// List and detail (DESIGN.md, Space and layout) on the application example: beside each other where both fit,
// one at a time where they do not.
const url = new URL('../../language/reference.html', import.meta.url).href
const option = (page: Page, name: RegExp) => page.getByRole('option', { name })
const heading = (page: Page) => page.locator('#detail h2')
const back = (page: Page) => page.getByRole('button', { name: 'Back to Monitors' })

// On screen, below the sticky toolbar, with no scrolling by the reader.
const expectInReach = async (target: Locator) => {
  await expect(target).toBeInViewport({ ratio: 1 })
  await expect.poll(() => target.evaluate((el) => document.querySelector('.toolbar')!.getBoundingClientRect().bottom - el.getBoundingClientRect().top)).toBeLessThanOrEqual(0)
}

const expectList = async (page: Page) => {
  await expect(page.getByRole('listbox', { name: 'Monitors' })).toBeVisible()
  await expect(page.locator('#detail')).toBeHidden()
  await expect(back(page)).toBeHidden()
}
const expectDetail = async (page: Page, name: string) => {
  await expect(heading(page)).toHaveText(name)
  await expect(page.getByRole('listbox', { name: 'Monitors' })).toBeHidden()
  await expect(heading(page)).toBeFocused()
  await expect(back(page)).toBeInViewport({ ratio: 1 })
  await expectInReach(heading(page))
}

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`one at a time at 390px, ${colorScheme}`, () => {
    test.use({ viewport: { width: 390, height: 844 }, colorScheme })

    test('choosing the last row shows its detail in reach, and Back returns to that row', async ({ page }) => {
      await page.goto(url)
      await expectList(page)
      await option(page, /Cache hit ratio/).click()
      await expectDetail(page, 'Cache hit ratio')
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
      const { violations } = await new AxeBuilder({ page }).include('main > .toolbar').include('#detail').analyze()
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target).join(', ')}`)).toEqual([])
      await back(page).click()
      await expectList(page)
      await expect(option(page, /Cache hit ratio/)).toBeFocused()
      await expectInReach(option(page, /Cache hit ratio/))
    })
  })
}

test.describe('one at a time at 390px', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('from the keyboard, arrows move through the list, Enter opens, and Back is one Shift+Tab away', async ({ page }) => {
    await page.goto(url)
    await option(page, /API p95 latency/).focus()
    await page.keyboard.press('ArrowDown')
    await expect(option(page, /5xx error rate/)).toBeFocused()
    await expectList(page)
    await page.keyboard.press('Enter')
    await expectDetail(page, '5xx error rate')
    await page.keyboard.press('Shift+Tab')
    await expect(back(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expectList(page)
    await expect(option(page, /5xx error rate/)).toBeFocused()
  })

  test('the browser’s Back closes the detail, Forward reopens it, and a reload keeps it @webkit', async ({ page }) => {
    await page.goto(url)
    await option(page, /Request volume/).click()
    await expectDetail(page, 'Request volume')
    await page.reload()
    await expect(heading(page)).toHaveText('Request volume')
    await expect(back(page)).toBeVisible()
    // The reload left focus on the body; Back still puts it on the row.
    await page.goBack()
    await expectList(page)
    await expect(option(page, /Request volume/)).toBeFocused()
    await page.goForward()
    await expectDetail(page, 'Request volume')
  })

  test('in a short window, the browser’s Back leaves the row in reach once the scroll settles @webkit', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 500 })
    await page.goto(url)
    await option(page, /Cache hit ratio/).click()
    await page.goBack()
    await expectList(page)
    await expect(option(page, /Cache hit ratio/)).toBeFocused()
    // A smooth scroll still running, or the browser's scroll restoration, would move the row after its focus.
    await page.waitForTimeout(300)
    await expectInReach(option(page, /Cache hit ratio/))
  })

  test('after a detail, the browser’s Back still returns through in-page links to where the reader was @webkit', async ({ page }) => {
    const scrolled = () => page.evaluate(() => Math.round(scrollY))
    // A link scrolls smoothly, and a busy browser pauses on the way, so two equal readings do not mean that it arrived.
    const follow = async (name: string) => {
      const link = page.getByRole('link', { name, exact: true })
      const id = (await link.getAttribute('href'))!
      await link.click()
      await expect.poll(() => page.locator(id).evaluate((el) => Math.abs(el.getBoundingClientRect().top
        - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) - parseFloat(getComputedStyle(el).scrollMarginTop)))).toBeLessThan(2)
      return scrolled()
    }
    const expectScrolled = (to: number) => expect.poll(async () => Math.abs(await scrolled() - to)).toBeLessThan(50)
    await page.goto(url)
    await option(page, /Request volume/).click()
    await back(page).click()
    await expectList(page)
    // The link sits above the list, so the reader leaves from where the link is in view.
    await page.getByRole('link', { name: 'Foundations', exact: true }).scrollIntoViewIfNeeded()
    const list = await scrolled()
    await follow('Foundations')
    // The reader moves on a little, because a browser that forgets the position goes to the section's start.
    await page.evaluate(() => scrollBy({ top: 120, behavior: 'instant' }))
    const reading = await scrolled()
    expect(await follow('Spacing and size')).toBeGreaterThan(reading + 500)
    await page.goBack()
    await expectScrolled(reading)
    await page.goBack()
    await expectScrolled(list)
  })

  test('Forward stays on the list when the filter hides the monitor it would open, and so does a reload', async ({ page }) => {
    await page.goto(url)
    await option(page, /Request volume/).click()
    await page.goBack()
    await page.locator('#search').fill('cache')
    await page.goForward()
    await expectList(page)
    await expect(page.getByRole('option')).toHaveText([/Cache hit ratio/])
    await page.reload()
    await expectList(page)
  })

  for (const from of ['', '#foundations']) {
    test(`a link to another part of the page lands there from an open detail, starting at "${from}" @webkit`, async ({ page }) => {
      await page.goto(url + from)
      await option(page, /Request volume/).click()
      await expectDetail(page, 'Request volume')
      await page.getByRole('link', { name: 'Foundations', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Foundations', exact: true })).toBeInViewport({ ratio: 1 })
      await expectList(page)
      await expect(option(page, /Request volume/)).not.toBeFocused()
    })
  }
})

// The columns collapse where main is 876px wide: a 1100px window less the 224px sidebar.
for (const [width, beside] of [[1101, true], [1100, false]] as const) {
  test(`at ${width}px the list and the detail show ${beside ? 'beside each other' : 'one at a time'}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto(url)
    if (!beside) await expectList(page)
    const row = option(page, /Request volume/)
    await row.click()
    if (!beside) return expectDetail(page, 'Request volume')
    await expect(heading(page)).toHaveText('Request volume')
    await expect(heading(page)).toBeVisible()
    await expect(row).toBeFocused()
    await expect(back(page)).toBeHidden()
    // Nothing was opened, so the browser's Back still leaves the page.
    expect(await page.evaluate(() => history.state)).toBeNull()
  })
}
