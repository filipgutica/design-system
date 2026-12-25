import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

// The task components (tasks.css) and the catalogue's live task list, which shows how an application drives them.
const url = new URL('../../language/components.html', import.meta.url).href
const css = readFileSync(new URL('../../language/tasks.css', import.meta.url), 'utf8')
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }

const open = async (page: Page) => {
  // Friday, 10:00. The page's timers run only when a test moves the clock.
  await page.clock.install({ time: new Date('2026-12-25T10:00:00') })
  await page.goto(url)
  await page.clock.pauseAt(new Date('2026-12-25T10:00:10'))
  const demo = page.locator('[data-live-tasks]')
  return {
    demo,
    field: demo.getByLabel('New task'),
    rows: demo.getByRole('list', { name: 'Tasks', exact: true }).getByRole('listitem'),
    check: (name: string) => demo.getByRole('checkbox', { name, exact: true }),
    edit: (name: string | RegExp) => demo.getByRole('button', { name }),
    preset: (name: string) => demo.locator('.due-presets').getByRole('button', { name }),
    bar: demo.locator('.undo-bar'),
    status: demo.locator(':scope > [role="status"]'),
    sheet: page.locator('#task-sheet'),
  }
}

test.describe('loading tasks.css', () => {
  // The baseline is the same page without the file, so this holds for every later release too.
  for (const width of [1280, 390]) {
    test(`at ${width}px it changes no other component`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      // No transition can be halfway when the styles are read.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.goto(url)
      const changed = (extra: string) => page.evaluate((more) => {
        const link = document.querySelector<HTMLLinkElement>('link[href="tasks.css"]')!
        // The parts that this file draws leave the page, so their height cannot move the rest of it.
        document.querySelectorAll('#task-row, #task-entry, #due-presets, #undo-bar, .row:has(.count-tiles, .edit-sheet), dialog.edit-sheet').forEach((part) => part.remove())
        const nodes = [...document.querySelectorAll('body *')].filter((node) => !node.closest('svg'))
        const styles = () => nodes.map((node) => [null, '::before', '::after'].flatMap((pseudo) => {
          const style = getComputedStyle(node, pseudo)
          if (pseudo && style.content === 'none') return [`${pseudo}: none`]
          return Array.from({ length: style.length }, (_, i) => `${style[i]}: ${style.getPropertyValue(style[i])}`)
        }).join(';'))
        const sheet = document.createElement('style')
        sheet.textContent = more
        document.head.append(sheet)
        const loaded = styles()
        link.sheet!.disabled = true
        sheet.remove()
        const without = styles()
        link.sheet!.disabled = false
        return { compared: nodes.length, different: nodes.flatMap((node, i) => (loaded[i] === without[i] ? [] : [`${node.tagName.toLowerCase()}.${node.className}`])) }
      }, extra)
      const { compared, different } = await changed('')
      expect(compared).toBeGreaterThan(1500)
      expect(different).toEqual([])
      // A rule that reaches a shared part is caught.
      expect((await changed('.chip { gap: 1px }')).different).toContain('a.chip')
    })
  }
})

test.describe('on a phone', { tag: '@webkit' }, () => {
  test.use(phone)

  test('the check completes and the rest of the row edits, each at least 44px and never overlapping', async ({ page }) => {
    const { rows, check, edit, sheet } = await open(page)
    for (const row of await rows.all()) {
      const [tick, body] = [(await row.locator('.task-check').boundingBox())!, (await row.locator('.task-open').boundingBox())!]
      for (const box of [tick, body]) {
        expect(box.width).toBeGreaterThanOrEqual(44)
        expect(box.height).toBeGreaterThanOrEqual(44)
      }
      expect(tick.x + tick.width).toBeLessThanOrEqual(body.x)
    }
    // A tap at the very edge of the check's target, well clear of the round mark, still ticks.
    await rows.nth(0).locator('.task-check').tap({ position: { x: 2, y: 2 } })
    await expect(check('Call the plumber')).toBeChecked()
    await expect(sheet).toBeHidden()
    await edit('Edit Buy oat milk').tap()
    await expect(sheet).toBeVisible()
    await expect(check('Buy oat milk')).not.toBeChecked()
    // A tap leaves the on-screen keyboard closed.
    await expect(sheet).toBeFocused()
  })

  test('adding several tasks keeps focus in the field, by Enter and by Add', async ({ page }) => {
    const { field, rows, demo, status } = await open(page)
    // A blur, even for a moment, closes the on-screen keyboard.
    await field.evaluate((node) => node.addEventListener('blur', () => { node.dataset.blurred = 'true' }))
    await field.tap()
    await page.keyboard.type('Water the plants')
    await page.keyboard.press('Enter')
    await expect(field).toHaveValue('')
    await page.keyboard.type('Feed the cat')
    await demo.getByRole('button', { name: 'Add' }).tap()
    await page.keyboard.type('Post the letter')
    await demo.locator('.due-presets').getByRole('button', { name: /^Tomorrow/ }).tap()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')
    await expect(field).toBeFocused()
    expect(await field.getAttribute('data-blurred')).toBeNull()
    await expect(rows.locator('[data-title]')).toHaveText(['Call the plumber', 'Return the library books', 'Buy oat milk', 'Water the plants', 'Feed the cat', 'Post the letter'])
    await page.clock.runFor(50)
    await expect(status).toHaveText('Added Post the letter')
  })

  test('a tap on the undo bar’s words does not stop its clock', async ({ page }) => {
    const { check, bar } = await open(page)
    await check('Buy oat milk').tap()
    await bar.locator('p').tap()
    await page.clock.runFor(10_500)
    await expect(bar).toBeHidden()
  })

  test('the edit sheet ends above the on-screen keyboard, and pinch zoom does not move it', async ({ page }) => {
    await page.addInitScript(() => {
      const view = Object.assign(new EventTarget(), { height: 844, offsetTop: 0, scale: 1 })
      Object.defineProperty(window, 'visualViewport', { value: view })
    })
    const { edit, sheet } = await open(page)
    const resize = (values: object) => page.evaluate((next) => { Object.assign(window.visualViewport!, next); window.visualViewport!.dispatchEvent(new Event('resize')) }, values)
    const bottom = () => sheet.evaluate((node) => Math.round(node.getBoundingClientRect().bottom))
    await edit('Edit Buy oat milk').tap()
    expect(await bottom()).toBe(844)
    await resize({ height: 500 })
    expect(await bottom()).toBe(500)
    const save = (await sheet.getByRole('button', { name: 'Save' }).boundingBox())!
    expect(save.y + save.height).toBeLessThanOrEqual(500)
    expect((await sheet.boundingBox())!.y).toBeGreaterThanOrEqual(0)
    await resize({ height: 300, scale: 2 })
    expect(await bottom()).toBe(500)
    await resize({ height: 844, scale: 1 })
    expect(await bottom()).toBe(844)
  })

  for (const width of [320, 390]) {
    test(`at ${width}px and double text, nothing runs off the page`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      const { edit, sheet, rows } = await open(page)
      const two = await page.locator('#stat-tile .count-tiles').first().locator('li').evaluateAll((items) => items.slice(0, 2).map((item) => item.getBoundingClientRect().top))
      expect(two[0]).toBe(two[1])
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      for (const part of ['.task-demo', '#stat-tile .count-tiles', '#undo-bar .undo-bar']) {
        expect(await page.locator(part).first().evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
      }
      await rows.nth(2).locator('.task-open').tap()
      expect(await sheet.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true)
      await sheet.getByRole('button', { name: 'Save' }).scrollIntoViewIfNeeded()
      await expect(sheet.getByRole('button', { name: 'Save' })).toBeInViewport({ ratio: 1 })
      expect(await edit('Edit Buy oat milk').count()).toBe(1)
    })
  }
})

test.describe('task entry', { tag: '@webkit' }, () => {
  test('an input method’s Enter accepts its text and adds nothing', async ({ page }) => {
    const { field, rows } = await open(page)
    await field.fill('買い物')
    // Chromium marks the composing key; Safari ends the composition first and sends keyCode 229.
    for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
      expect(await field.evaluate((node, extra) => node.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...extra })), init)).toBe(false)
    }
    await expect(rows).toHaveCount(3)
    await field.press('Enter')
    await expect(rows).toHaveCount(4)
  })

  test('a draft and its due time survive a reload, and sending clears them', async ({ page }) => {
    const { field, preset, edit } = await open(page)
    await field.fill('Book the dentist')
    await preset('Tomorrow').click()
    await page.reload()
    await expect(field).toHaveValue('Book the dentist')
    await expect(preset('Tomorrow')).toHaveAttribute('aria-pressed', 'true')
    await field.press('Enter')
    await expect(edit(/^Edit Book the dentist\s*Tomorrow, 9:00\sAM$/)).toBeVisible()
    await page.reload()
    await expect(field).toHaveValue('')
    await expect(preset('No date')).toHaveAttribute('aria-pressed', 'true')
  })

  test('a failed save stays in the list with Retry outside the edit target, and leaves the newer draft alone', async ({ page }) => {
    const { demo, field, rows } = await open(page)
    await demo.getByLabel('Lose the connection').check()
    await field.fill('Water the plants')
    await field.press('Enter')
    await field.pressSequentially('Feed the')
    await page.clock.runFor(400)
    const row = rows.filter({ has: page.getByRole('checkbox', { name: 'Water the plants' }) })
    await expect(row.locator('.task-note')).toContainText('Not saved. Check your connection.')
    await expect(row.locator('.task-open').getByText('Not saved')).toHaveCount(0)
    await expect(field).toHaveValue('Feed the')
    await expect(field).toBeFocused()
    await demo.getByLabel('Lose the connection').uncheck()
    await row.getByRole('button', { name: 'Retry Water the plants' }).click()
    await page.clock.runFor(400)
    await expect(row.locator('.task-note')).toHaveCount(0)
    await expect(row.locator('.task-open')).toBeFocused()
  })
})

test.describe('a task that was never saved', { tag: '@webkit' }, () => {
  test('keeps its note when completing it fails too, and loses it when an edit saves it', async ({ page }) => {
    const { demo, field, rows, check, sheet } = await open(page)
    const lost = demo.getByLabel('Lose the connection')
    await lost.check()
    await field.fill('Water the plants')
    await field.press('Enter')
    await page.clock.runFor(400)
    await check('Water the plants').click()
    await page.clock.runFor(400)
    await expect(check('Water the plants')).not.toBeChecked()
    await expect(rows.last().locator('.task-note')).toContainText('Not saved.')
    await lost.uncheck()
    await rows.last().locator('.task-open').click()
    await sheet.getByLabel('Title').fill('Water the ferns')
    await sheet.getByRole('button', { name: 'Save' }).click()
    await page.clock.runFor(400)
    await expect(rows.last().locator('[data-title]')).toHaveText('Water the ferns')
    await expect(demo.locator('.task-note')).toHaveCount(0)
  })
})

test.describe('due presets', () => {
  test('each shows its exact time, one is pressed, and No date is the reset', async ({ page }) => {
    const { field, preset, demo } = await open(page)
    const buttons = demo.locator('.due-presets button')
    await expect(buttons).toHaveText([/^No date$/, /^Later today6:00\sPM$/, /^TomorrowSat, Dec 26, 9:00\sAM$/, /^In a weekFri, Jan 1, 9:00\sAM$/])
    const pressed = () => buttons.evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-pressed')))
    expect(await pressed()).toEqual(['true', 'false', 'false', 'false'])
    await preset('Tomorrow').click()
    expect(await pressed()).toEqual(['false', 'false', 'true', 'false'])
    // A second press changes nothing: clearing is never hidden behind it.
    await preset('Tomorrow').click()
    expect(await pressed()).toEqual(['false', 'false', 'true', 'false'])
    await preset('No date').click()
    expect(await pressed()).toEqual(['true', 'false', 'false', 'false'])
    await preset('In a week').click()
    await field.fill('Pay the invoice')
    await field.press('Enter')
    expect(await pressed()).toEqual(['true', 'false', 'false', 'false'])
  })

  test('a time that has passed is left out, and the field and the presets agree in the sheet', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-12-25T19:00:00') })
    await page.goto(url)
    const demo = page.locator('[data-live-tasks]')
    await expect(demo.locator('.due-presets').getByRole('button', { name: 'Later today' })).toBeHidden()
    await demo.getByRole('button', { name: /^Edit Call the plumber/ }).click()
    const sheet = page.locator('#task-sheet')
    const at = sheet.getByLabel('Date and time')
    await expect(at).toHaveValue('2026-12-26T09:00')
    await expect(sheet.getByRole('button', { name: 'Tomorrow' })).toHaveAttribute('aria-pressed', 'true')
    await at.fill('2026-12-28T15:30')
    await expect(sheet.locator('.due-presets [aria-pressed="true"]')).toHaveCount(0)
    await sheet.getByRole('button', { name: 'No date' }).click()
    await expect(at).toHaveValue('')
  })
})

test.describe('completing and undo', { tag: '@webkit' }, () => {
  test('a ticked row holds its place, further ticks restart the hold, and the rows leave together', async ({ page }) => {
    const { rows, check, bar, status } = await open(page)
    await check('Call the plumber').click()
    await page.clock.runFor(1400)
    await check('Return the library books').click()
    await page.clock.runFor(1400)
    await expect(rows).toHaveCount(3)
    await expect(bar).toContainText('Completed 2 tasks')
    await expect(status).toHaveText('Completed Return the library books. Undo follows the list.')
    await page.clock.runFor(200)
    await expect(rows).toHaveCount(1)
    // Focus was in a row that left, so it moves to the one that stayed.
    await expect(check('Buy oat milk')).toBeFocused()
    await bar.getByRole('button', { name: 'Undo' }).click()
    await expect(rows.locator('[data-title]')).toHaveText(['Call the plumber', 'Return the library books', 'Buy oat milk'])
    await expect(check('Call the plumber')).toBeFocused()
    await expect(check('Call the plumber')).not.toBeChecked()
    await expect(bar).toBeHidden()
  })

  test('unticking in the hold restores the row, and focus elsewhere stays put when a row leaves', async ({ page }) => {
    const { rows, check, bar, field } = await open(page)
    await check('Buy oat milk').click()
    await check('Buy oat milk').click()
    await expect(bar).toBeHidden()
    await page.clock.runFor(2000)
    await expect(rows).toHaveCount(3)
    await check('Buy oat milk').click()
    await field.focus()
    await page.clock.runFor(2000)
    await expect(rows).toHaveCount(2)
    await expect(field).toBeFocused()
  })

  test('the bar lasts 10 seconds, waits while it has focus or the pointer, and the completed list still restores', async ({ page }) => {
    const { demo, rows, check, bar } = await open(page)
    await check('Buy oat milk').click()
    await page.clock.runFor(9000)
    await bar.getByRole('button', { name: 'Undo' }).focus()
    await page.clock.runFor(60_000)
    await expect(bar).toBeVisible()
    await check('Call the plumber').focus()
    await page.clock.runFor(500)
    await bar.hover()
    await page.clock.runFor(60_000)
    await expect(bar).toBeVisible()
    await page.mouse.move(0, 0)
    await page.clock.runFor(1500)
    await expect(bar).toBeHidden()
    await demo.getByRole('button', { name: 'Show completed (1)' }).click()
    await check('Buy oat milk').click()
    await expect(rows.locator('[data-title]')).toHaveText(['Call the plumber', 'Return the library books', 'Buy oat milk'])
    await expect(check('Buy oat milk')).toBeFocused()
  })

  // At 320px a long title wraps the bar to several lines, so its height is not one number.
  for (const width of [1000, 320]) {
    test(`at ${width}px the bar covers neither the row just ticked nor the check that has focus`, async ({ page }) => {
      await page.setViewportSize({ width, height: 500 })
      // Focus scrolls at once, so each position is settled when it is read.
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const { field, rows, bar } = await open(page)
      const long = 'Ask the landlord about the broken window in the back room before the end of the week'
      for (let i = 1; i <= 12; i += 1) { await field.fill(`${i} ${long}`); await field.press('Enter') }
      const row = rows.nth(8)
      const bottom = () => row.evaluate((node) => node.getBoundingClientRect().bottom)
      await row.getByRole('checkbox').evaluate((node) => { node.focus({ preventScroll: true }); window.scrollBy(0, node.closest('li')!.getBoundingClientRect().bottom - innerHeight) })
      // Within a pixel: WebKit scrolls by whole pixels, and a row's height need not be one.
      expect(Math.abs((await bottom()) - 500)).toBeLessThanOrEqual(1)
      await page.keyboard.press('Space')
      await expect(bar).toBeVisible()
      const top = async () => (await bar.boundingBox())!.y
      // The page scrolls by whole pixels.
      expect(await bottom()).toBeLessThanOrEqual(await top() + 1)
      for (const key of [...Array(6).fill('Tab'), ...Array(14).fill('Shift+Tab')]) {
        await page.keyboard.press(key)
        // WebKit scrolls to the focused check just after the key, so this waits for the page to settle.
        await expect.poll(() => page.evaluate(() => document.activeElement!.matches('.task-check input')
          && document.activeElement!.getBoundingClientRect().bottom > document.querySelector('[data-live-tasks] .undo-bar')!.getBoundingClientRect().top + 1)).toBe(false)
      }
    })
  }

  test('Undo takes back the last group only, and a failed save puts the task back unticked with Retry', async ({ page }) => {
    const { demo, rows, check, bar } = await open(page)
    await check('Call the plumber').click()
    await page.clock.runFor(2000)
    await check('Buy oat milk').click()
    await bar.getByRole('button', { name: 'Undo' }).click()
    await expect(rows.locator('[data-title]')).toHaveText(['Return the library books', 'Buy oat milk'])
    await demo.getByLabel('Lose the connection').check()
    await check('Buy oat milk').click()
    await page.clock.runFor(400)
    await expect(check('Buy oat milk')).not.toBeChecked()
    await expect(rows.last().locator('.task-note')).toContainText('Not completed.')
    await expect(bar).toBeHidden()
    await page.clock.runFor(5000)
    await expect(rows).toHaveCount(2)
  })
})

test.describe('edit sheet', { tag: '@webkit' }, () => {
  test('from the keyboard it focuses the title, asks before it drops a change, and returns focus to the row', async ({ page }) => {
    const { edit, sheet } = await open(page)
    await edit('Edit Buy oat milk').focus()
    await page.keyboard.press('Enter')
    const title = sheet.getByLabel('Title')
    await expect(title).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(edit('Edit Buy oat milk')).toBeFocused()

    await page.keyboard.press('Enter')
    await title.fill('Buy soy milk')
    await page.keyboard.press('Escape')
    await expect(sheet.getByText('Discard your changes?')).toBeFocused()
    // Escape on the question goes back, twice in a row, without losing the text.
    await page.keyboard.press('Escape')
    await expect(title).toBeFocused()
    await page.keyboard.press('Escape')
    await sheet.getByRole('button', { name: 'Keep editing' }).click()
    await expect(title).toHaveValue('Buy soy milk')
    await page.mouse.click(5, 5)
    await sheet.getByRole('button', { name: 'Discard' }).click()
    await expect(sheet).toBeHidden()
    await expect(edit('Edit Buy oat milk')).toBeFocused()
  })

  test('closing it after its row has left the list moves focus to Show completed', async ({ page }) => {
    const { demo, check, edit, sheet } = await open(page)
    await check('Buy oat milk').click()
    await edit('Edit Buy oat milk').click()
    await page.clock.runFor(2000)
    await page.keyboard.press('Escape')
    await expect(sheet).toBeHidden()
    await expect(demo.getByRole('button', { name: 'Show completed (1)' })).toBeFocused()
  })

  test('while it saves, the fields take no text that the save would leave behind', async ({ page }) => {
    const { edit, sheet, rows } = await open(page)
    await edit('Edit Buy oat milk').click()
    const title = sheet.getByLabel('Title')
    await title.fill('Buy soy milk')
    await title.press('Enter')
    await page.keyboard.type(' and bread')
    await expect(title).toHaveValue('Buy soy milk')
    await expect(title).toBeFocused()
    await expect(sheet.locator('.due-presets button').first()).toBeDisabled()
    await page.clock.runFor(400)
    await expect(rows.last().locator('[data-title]')).toHaveText('Buy soy milk')
    await edit('Edit Buy soy milk').click()
    await expect(title).toBeEditable()
  })

  test('Escape on a conflict leaves it open, so the next save asks again, and theirs needs no save', async ({ page }) => {
    const { demo, edit, sheet, rows } = await open(page)
    await demo.getByLabel('Someone else edits the open task').check()
    await demo.getByLabel('Lose the connection').check()
    await edit('Edit Buy oat milk').click()
    await sheet.getByLabel('Title').fill('Buy soy milk')
    const save = sheet.getByRole('button', { name: 'Save' })
    await save.click()
    await page.keyboard.press('Escape')
    await expect(save).toBeVisible()
    await save.click()
    await sheet.getByRole('button', { name: 'Use theirs' }).click()
    await expect(sheet).toBeHidden()
    await expect(rows.last().locator('[data-title]')).toHaveText('Buy oat milk today')
  })

  test('taking their change keeps the note of a save that still has to happen', async ({ page }) => {
    const { demo, field, rows, sheet } = await open(page)
    await demo.getByLabel('Lose the connection').check()
    await field.fill('Water the plants')
    await field.press('Enter')
    await page.clock.runFor(400)
    await demo.getByLabel('Someone else edits the open task').check()
    await rows.last().locator('.task-open').click()
    await sheet.getByRole('button', { name: 'Save' }).click()
    await sheet.getByRole('button', { name: 'Use theirs' }).click()
    await expect(rows.last().locator('.task-note')).toContainText('Not saved.')
    await expect(rows.last().getByRole('button', { name: 'Retry Water the plants today' })).toBeVisible()
  })

  for (const [choice, result] of [['Keep mine', 'Buy soy milk'], ['Use theirs', 'Buy oat milk today']] as const) {
    test(`a change made elsewhere is shown, and ${choice} decides`, async ({ page }) => {
      const { demo, edit, sheet } = await open(page)
      await demo.getByLabel('Someone else edits the open task').check()
      await edit('Edit Buy oat milk').click()
      await sheet.getByLabel('Title').fill('Buy soy milk')
      await sheet.getByRole('button', { name: 'Save' }).click()
      await expect(sheet.locator('#task-sheet-question')).toHaveText(/^Someone else changed this to “Buy oat milk today”, due Tomorrow, 9:00\sAM\.$/)
      await expect(sheet.getByLabel('Title')).toHaveValue('Buy soy milk')
      await sheet.getByRole('button', { name: choice }).click()
      await page.clock.runFor(400)
      await expect(sheet).toBeHidden()
      await expect(demo.locator('[data-title]').filter({ hasText: result })).toHaveCount(1)
    })
  }

  test('a failed save keeps the sheet and its text, and an empty title says how to fix it', async ({ page }) => {
    const { demo, edit, sheet } = await open(page)
    await demo.getByLabel('Lose the connection').check()
    await edit('Edit Buy oat milk').click()
    const title = sheet.getByLabel('Title')
    await title.fill(' ')
    await title.press('Enter')
    await expect(sheet.getByText('Enter a title.')).toBeVisible()
    await expect(title).toBeFocused()
    // A date with one part missing is an error, not a cleared due time.
    await sheet.getByRole('button', { name: 'Tomorrow' }).click()
    await sheet.getByLabel('Date and time').press('Backspace')
    await title.fill('Buy soy milk')
    await title.press('Enter')
    await expect(sheet.getByText('Enter a full date and time, or choose No date.')).toBeVisible()
    await expect(sheet.locator('.due-presets [aria-pressed="true"]')).toHaveCount(0)
    await sheet.getByRole('button', { name: 'No date' }).click()
    await title.press('Enter')
    await page.clock.runFor(400)
    await expect(sheet.getByRole('alert')).toHaveText('Not saved. Check your connection, then save again.')
    await expect(title).toHaveValue('Buy soy milk')
    await expect(title).toBeFocused()
  })
})

for (const colorScheme of ['light', 'dark'] as const) {
  test(`axe finds no violations in the live list and the open sheet in ${colorScheme}`, async ({ browser }) => {
    const context = await browser.newContext({ ...phone, colorScheme, reducedMotion: 'reduce' })
    const page = await context.newPage()
    await page.goto(url)
    await page.locator('[data-live-tasks] .task-check').first().tap()
    expect((await new AxeBuilder({ page }).include('[data-live-tasks]').analyze()).violations).toEqual([])
    await page.locator('[data-live-tasks] .task-open').nth(1).tap()
    expect((await new AxeBuilder({ page }).include('#task-sheet').analyze()).violations).toEqual([])
    await context.close()
  })
}

// An app loads only the package's stylesheets, so the parts must draw without the catalogue's own rules.
const row = (attributes = '') => `<li class="task-row"><label class="task-check"><input type="checkbox" aria-label="Water the plants"${attributes}></label><button class="task-open" type="button"><span class="task-title">Water the plants</span><span class="task-due overdue"><svg viewBox="0 0 16 16"></svg>Overdue</span></button></li>`
const bare = async (page: Page) => {
  await page.setContent(`<!doctype html><html lang="en"><body>
    <ul class="task-rows">${row()}${row(' checked')}</ul>
    <div class="due-presets" role="group" aria-label="Due"><button type="button" aria-pressed="true"><span>No date</span></button><button type="button" aria-pressed="false"><span>Tomorrow</span><time>Sat, 9:00 AM</time></button></div>
    <div class="count-tiles"><button class="count-tile" type="button" aria-pressed="true"><span class="count-label">Today</span><span class="count-value">3</span></button></div>
    <div class="undo-bar" hidden><p>Completed</p></div>
    </body></html>`)
  await page.addStyleTag({ path: new URL('../../language/tokens.css', import.meta.url).pathname })
  await page.addStyleTag({ content: css })
}

test('with only the package stylesheets, the parts draw as specified', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await bare(page)
  const got = await page.evaluate(() => {
    const style = (selector: string, pseudo?: string) => getComputedStyle(document.querySelector(selector)!, pseudo)
    const mark = document.querySelector('.task-check input')!.getBoundingClientRect()
    return {
      mark: [mark.width, mark.height, style('.task-check input').borderTopLeftRadius],
      done: style('.task-row:last-child .task-title').textDecorationLine,
      open: style('.task-row .task-title').textDecorationLine,
      tick: style('.due-presets [aria-pressed="true"]', '::after').content,
      noTick: style('.due-presets [aria-pressed="false"]', '::after').content,
      preset: document.querySelector('.due-presets button')!.getBoundingClientRect().height,
      bar: style('.undo-bar').display,
      icon: style('.task-due svg').width,
    }
  })
  expect(got).toEqual({ mark: [22, 22, '50%'], done: 'line-through', open: 'none', tick: '""', noTick: 'none', preset: expect.any(Number), bar: 'none', icon: '14px' })
  expect(got.preset).toBeGreaterThanOrEqual(44)
})

test('in forced colors the checked mark, the pressed preset, and the current tile take system colours', async ({ browser }) => {
  const context = await browser.newContext({ forcedColors: 'active', reducedMotion: 'reduce' })
  const page = await context.newPage()
  await bare(page)
  const got = await page.evaluate(() => {
    const probe = document.body.appendChild(document.createElement('i'))
    probe.style.cssText = 'forced-color-adjust: none; color: HighlightText; background: Highlight; outline: 1px solid CanvasText'
    const system = getComputedStyle(probe)
    const style = (selector: string) => getComputedStyle(document.querySelector(selector)!)
    return [
      style('.task-check input:checked').backgroundColor === system.backgroundColor,
      style('.due-presets [aria-pressed="true"]').backgroundColor === system.backgroundColor,
      style('.due-presets [aria-pressed="true"]').color === system.color,
      style('.count-tile').borderTopColor === system.backgroundColor && style('.count-tile').borderTopWidth === '2px',
      style('.task-due svg').color === system.outlineColor,
    ]
  })
  expect(got).toEqual([true, true, true, true, true])
  await context.close()
})
