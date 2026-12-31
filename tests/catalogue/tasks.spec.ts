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
      const changed = (extra = '', scope = 'body *') => page.evaluate(([more, within]) => {
        const link = document.querySelector<HTMLLinkElement>('link[href="tasks.css"]')!
        // The parts that this file draws leave the page, so their height cannot move the rest of it.
        document.querySelectorAll('#task-row, #task-entry, #due-presets, #undo-bar, .row:has(.count-cards, .edit-sheet), dialog.edit-sheet').forEach((part) => part.remove())
        const nodes = [...document.querySelectorAll(within)].filter((node) => !node.closest('svg'))
        const styles = () => nodes.map((node) => [null, '::before', '::after'].flatMap((pseudo) => {
          const style = getComputedStyle(node, pseudo)
          if (pseudo && style.content === 'none') return [`${pseudo}: none`]
          // Each element lists its own names, because custom properties differ. Listing them is slow, so it is done once.
          return Array.from(style, (name) => `${name}: ${style.getPropertyValue(name)}`)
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
      }, [extra, scope])
      const { compared, different } = await changed()
      expect(compared).toBeGreaterThan(1500)
      expect(different).toEqual([])
      // The same comparison catches a rule that reaches a shared part, and a new property on one element or pseudo-element.
      // These read a few elements, because reading the whole page again takes seconds.
      const few = '#chip *, #panel-overview-tab'
      expect((await changed('.chip { gap: 1px }', few)).different).toContain('a.chip')
      expect((await changed('#chip-title { --only-here: 1 }', few)).different).toEqual(['h3.'])
      expect((await changed('#panel-overview-tab::before { --only-here: 1 }', few)).different).toEqual(['button.tab'])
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
      const two = await page.locator('#stat-card .count-cards').first().locator('li').evaluateAll((items) => items.slice(0, 2).map((item) => item.getBoundingClientRect().top))
      expect(two[0]).toBe(two[1])
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      for (const part of ['.task-demo', '#stat-card .count-cards', '#undo-bar .undo-bar']) {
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
      // No smooth scrolling, so a scroll has no positions in between.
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

  test('a half-filled date that was cancelled is gone when the sheet opens again', async ({ page }) => {
    const { edit, sheet } = await open(page)
    await edit('Edit Buy oat milk').click()
    await sheet.getByRole('button', { name: /^Tomorrow/ }).click()
    const when = sheet.locator('#task-sheet-at')
    await when.focus()
    await page.keyboard.press('Backspace')
    expect(await when.evaluate((node: HTMLInputElement) => node.validity.badInput)).toBe(true)
    await sheet.getByRole('button', { name: 'Cancel' }).click()
    await expect(sheet).toBeHidden()
    await edit('Edit Buy oat milk').click()
    expect(await when.evaluate((node: HTMLInputElement) => node.validity.badInput)).toBe(false)
  })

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
    <div class="count-cards"><button class="count-card" type="button" aria-pressed="true"><span class="count-label">Today</span><span class="count-value">3</span></button></div>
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

test('in forced colors the checked mark, the pressed preset, and the current card take system colours', async ({ browser }) => {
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
      style('.count-card').borderTopColor === system.backgroundColor && style('.count-card').borderTopWidth === '2px',
      style('.task-due svg').color === system.outlineColor,
    ]
  })
  expect(got).toEqual([true, true, true, true, true])
  await context.close()
})

// A finger on the page. Chromium takes real touch input, so the browser's own scrolling and clicks take part. WebKit has
// no such input here, so it gets the pointer events that a touch sends.
const finger = async (page: Page, browserName: string) => {
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page)
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', touchPoints: { x: number; y: number; id: number }[]) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    return {
      down: (x: number, y: number) => send('touchStart', [{ x, y, id: 0 }]),
      move: (x: number, y: number) => send('touchMove', [{ x, y, id: 0 }]),
      // Another finger lands at `to` while the first stays at `x`, `y`.
      second: (x: number, y: number, to: { x: number; y: number }) => send('touchStart', [{ x, y, id: 0 }, { ...to, id: 1 }]),
      up: () => send('touchEnd', []),
      cancel: () => send('touchCancel', []),
    }
  }
  let at = { x: 0, y: 0 }
  const send = (type: string, x: number, y: number, isPrimary = true) => {
    at = { x, y }
    return page.evaluate((event) => {
      const target = event.type === 'pointerdown' ? document.elementFromPoint(event.x, event.y)! : document.body
      target.dispatchEvent(new PointerEvent(event.type, { bubbles: true, cancelable: true, pointerType: 'touch', pointerId: event.isPrimary ? 7 : 8, isPrimary: event.isPrimary, clientX: event.x, clientY: event.y }))
    }, { type, x, y, isPrimary })
  }
  return {
    down: (x: number, y: number) => send('pointerdown', x, y),
    move: (x: number, y: number) => send('pointermove', x, y),
    second: (_x: number, _y: number, to: { x: number; y: number }) => send('pointerdown', to.x, to.y, false),
    up: () => send('pointerup', at.x, at.y),
    cancel: () => send('pointercancel', at.x, at.y),
  }
}

test.describe('row actions on a phone', { tag: '@webkit' }, () => {
  test.use(phone)

  const start = async (page: Page, browserName: string) => {
    const list = await open(page)
    const touch = await finger(page, browserName)
    const row = (name: string) => list.demo.getByRole('listitem').filter({ hasText: name })
    // From a point on the row, sideways by `by`, in steps as a finger moves. It stays down unless `lift` is set.
    const swipe = async (name: string, by: number, { from = 100, lift = true } = {}) => {
      await row(name).scrollIntoViewIfNeeded()
      const box = (await row(name).boundingBox())!
      const y = box.y + 20
      const x = from < 0 ? box.x + box.width + from : box.x + from
      await touch.down(x, y)
      for (let step = 1; step <= 6; step += 1) await touch.move(x + (by * step) / 6, y)
      if (lift) await touch.up()
      return { x: x + by, y }
    }
    const archive = (name: string) => row(name).locator('.task-archive')
    return { ...list, touch, row, swipe, archive, menu: (name: string) => row(name).getByRole('menu') }
  }

  test('a swipe right completes once, from the check as well, and Undo takes it back', async ({ page, browserName }) => {
    const { swipe, check, bar, sheet, rows } = await start(page, browserName)
    await swipe('Call the plumber', 170, { from: 40 })
    await expect(check('Call the plumber')).toBeChecked()
    await expect(bar).toContainText('Completed Call the plumber')
    await swipe('Buy oat milk', 170)
    await expect(bar).toContainText('Completed 2 tasks')
    await expect(sheet).toBeHidden()
    await page.clock.runFor(1500)
    await expect(rows).toHaveCount(1)
    await bar.getByRole('button', { name: 'Undo' }).tap()
    await expect(rows).toHaveCount(3)
    await expect(check('Call the plumber')).not.toBeChecked()
  })

  test('Complete and Archive centre what they say in the space the swipe uncovers', async ({ page, browserName }) => {
    const { swipe, touch, row, archive } = await start(page, browserName)
    // The space on each side of the content, and above and below its capitals, in the part of the action that shows.
    const offCentre = (action: ReturnType<typeof archive>) => action.evaluate((node) => {
      const clip = node.parentElement!.getBoundingClientRect()
      const box = node.getBoundingClientRect()
      const content = document.createRange()
      content.selectNodeContents(node)
      const { left, right } = content.getBoundingClientRect()
      const label = node.querySelector('span') ?? node.appendChild(document.createElement('span'))
      if (!label.textContent) label.append(node.firstChild!)
      const capital = label.appendChild(document.createElement('i'))
      capital.style.cssText = 'display: inline-block; width: 0; height: 1cap'
      const { top, bottom } = capital.getBoundingClientRect()
      return {
        across: Math.abs((left - Math.max(box.left, clip.left)) - (Math.min(box.right, clip.right) - right)),
        down: Math.abs((top - box.top) - (box.bottom - bottom)),
      }
    })
    for (const by of [150, 220]) {
      await swipe('Buy oat milk', by, { lift: false })
      const { across, down } = await offCentre(row('Buy oat milk').locator('.task-swipe-hint'))
      expect(across, `Complete across, moved ${by}px`).toBeLessThan(1)
      expect(down, `Complete down, moved ${by}px`).toBeLessThan(0.75)
      await touch.cancel()
      await expect(row('Buy oat milk')).not.toHaveAttribute('data-swipe')
    }
    await swipe('Call the plumber', -200, { from: -70 })
    await expect(archive('Call the plumber')).toBeInViewport({ ratio: 0.9 })
    const { across, down } = await offCentre(archive('Call the plumber'))
    expect(across, 'Archive across').toBeLessThan(1)
    expect(down, 'Archive down').toBeLessThan(0.75)
  })

  test('a swipe that is short, comes back, is cancelled, or starts at the window’s edge does nothing', async ({ page, browserName }) => {
    const { swipe, touch, row, check, bar, sheet } = await start(page, browserName)
    const rests = async () => {
      await expect(row('Buy oat milk')).not.toHaveAttribute('data-swipe')
      await expect(check('Buy oat milk')).not.toBeChecked()
      await expect(bar).toBeHidden()
      await expect(sheet).toBeHidden()
    }
    await swipe('Buy oat milk', 80)
    await rests()
    const far = await swipe('Buy oat milk', 170, { lift: false })
    await expect(row('Buy oat milk')).toHaveAttribute('data-armed')
    await touch.move(far.x - 130, far.y)
    await touch.up()
    await rests()
    await swipe('Buy oat milk', 170, { lift: false })
    await touch.cancel()
    await rests()
    // The row itself moves under the edge, so the finger starts on it.
    await row('Buy oat milk').evaluate((node) => { node.style.marginInline = `${-node.getBoundingClientRect().left}px` })
    await swipe('Buy oat milk', 170, { from: 10 })
    await rests()
  })

  for (const place of ['the same row', 'the next row', 'a heading outside the list'] as const) {
    test(`a second finger on ${place} cancels a swipe and a long press, and the next tap still works`, async ({ page, browserName }) => {
      const { demo, swipe, touch, row, menu, check, bar, sheet } = await start(page, browserName)
      const name = 'Call the plumber'
      const second = async () => {
        const target = { 'the same row': row(name).locator('.task-title'), 'the next row': row('Return the library books').locator('.task-title'), 'a heading outside the list': page.locator('#task-row').getByRole('heading', { name: 'Live' }) }[place]
        const box = (await target.boundingBox())!
        return { x: box.x + 10, y: box.y + box.height / 2 }
      }
      const rests = async () => {
        await expect(demo.locator('[data-swipe], .is-swiping, [data-armed]')).toHaveCount(0)
        await expect(demo.getByRole('checkbox', { checked: true })).toHaveCount(0)
        await expect(demo.getByRole('menu')).toHaveCount(0)
        await expect(bar).toBeHidden()
        await expect(sheet).toBeHidden()
      }
      // The heading, the rows, and the bar all have to be in view at once.
      await page.locator('#task-row').getByRole('heading', { name: 'Live' }).evaluate((node) => node.scrollIntoView({ block: 'start', behavior: 'instant' }))
      const end = await swipe(name, 170, { lift: false })
      await expect(row(name)).toHaveAttribute('data-armed')
      await touch.second(end.x, end.y, await second())
      // The first finger is still past the threshold when it moves on and lifts.
      await touch.move(end.x + 10, end.y)
      await touch.up()
      await rests()

      const box = (await row(name).boundingBox())!
      await touch.down(box.x + 100, box.y + 20)
      await touch.second(box.x + 100, box.y + 20, await second())
      await page.clock.runFor(600)
      await touch.up()
      await rests()

      await check(name).locator('..').tap()
      await expect(check(name)).toBeChecked()
      await expect(menu(name)).toBeHidden()
    })
  }

  test('a swipe left only uncovers Archive, which takes its own tap, and a tap on the row covers it', async ({ page, browserName }) => {
    const { swipe, row, archive, bar, sheet, rows, edit, demo } = await start(page, browserName)
    await swipe('Return the library books', -260, { from: -70 })
    await expect(archive('Return the library books')).toBeInViewport({ ratio: 0.9 })
    expect((await archive('Return the library books').boundingBox())!.height).toBeGreaterThanOrEqual(44)
    await expect(rows).toHaveCount(3)
    // One row at a time.
    await swipe('Call the plumber', -200, { from: -70 })
    await expect(archive('Return the library books')).toBeHidden()
    await expect(archive('Call the plumber')).toBeVisible()
    await row('Call the plumber').locator('.task-title').tap()
    await expect(archive('Call the plumber')).toBeHidden()
    await expect(sheet).toBeHidden()
    // The next tap is a tap again.
    await swipe('Return the library books', -200, { from: -70 })
    await page.keyboard.press('Escape')
    await expect(archive('Return the library books')).toBeHidden()
    await edit('Edit Return the library books').tap()
    await expect(sheet).toBeVisible()
    await sheet.getByRole('button', { name: 'Cancel' }).tap()

    await swipe('Return the library books', -200, { from: -70 })
    await archive('Return the library books').tap()
    await expect(bar).toContainText('Archived Return the library books')
    await expect(rows).toHaveCount(2)
    await expect(demo.getByRole('button', { name: 'Show archived (1)' })).toBeVisible()
    await bar.getByRole('button', { name: 'Undo' }).tap()
    await expect(rows.nth(1)).toContainText('Return the library books')
    await expect(row('Return the library books')).not.toHaveAttribute('data-swipe')
  })

  test('a long press opens the menu, and letting go neither edits nor completes', async ({ page, browserName }) => {
    const { swipe, touch, row, menu, check, sheet, edit } = await start(page, browserName)
    await row('Buy oat milk').scrollIntoViewIfNeeded()
    const box = (await row('Buy oat milk').boundingBox())!
    // The press starts while the row still slides back from a short swipe, which must not leave it clipped.
    await page.addStyleTag({ content: ':root { --duration-fast: 400ms !important }' })
    await swipe('Buy oat milk', 80)
    await touch.down(box.x + 220, box.y + 20)
    await expect(row('Buy oat milk')).not.toHaveAttribute('data-swipe')
    await page.clock.runFor(500)
    await expect(menu('Buy oat milk')).toBeVisible()
    await touch.up()
    await expect(menu('Buy oat milk')).toBeVisible()
    await expect(sheet).toBeHidden()
    await expect(check('Buy oat milk')).not.toBeChecked()
    await page.keyboard.press('Escape')
    await expect(menu('Buy oat milk')).toBeHidden()
    await expect(edit('Edit Buy oat milk')).toBeFocused()
    // A finger that moves first is a scroll or a swipe, not a press.
    await touch.down(box.x + 100, box.y + 20)
    await touch.move(box.x + 100, box.y + 45)
    await page.clock.runFor(600)
    await touch.up()
    await expect(menu('Buy oat milk')).toBeHidden()
  })

  test('a drag up or down on a row scrolls the page and changes nothing', async ({ page, browserName }) => {
    test.skip(browserName !== 'chromium', 'Only Chromium takes real touch input here.')
    const { touch, row, check, bar, sheet } = await start(page, browserName)
    await row('Buy oat milk').scrollIntoViewIfNeeded()
    const box = (await row('Buy oat milk').boundingBox())!
    const from = await page.evaluate(() => scrollY)
    await touch.down(box.x + 100, box.y + 20)
    for (let step = 1; step <= 10; step += 1) await touch.move(box.x + 100 + step * 3, box.y + 20 - step * 20)
    await touch.up()
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(from + 100)
    await expect(check('Buy oat milk')).not.toBeChecked()
    await expect(row('Buy oat milk')).not.toHaveAttribute('data-swipe')
    await expect(bar).toBeHidden()
    await expect(sheet).toBeHidden()
  })
})

test.describe('row actions without a gesture', { tag: '@webkit' }, () => {
  test('More offers every action from the keyboard, and archiving a completed task is undone as completed', async ({ page }) => {
    const { demo, rows, check, edit, bar, sheet, status } = await open(page)
    const more = demo.getByRole('button', { name: 'More actions for Call the plumber' })
    await more.focus()
    await page.keyboard.press('Enter')
    await expect(demo.getByRole('menuitem')).toHaveText(['Edit', 'Complete', 'Archive'])
    await page.keyboard.press('Enter')
    await expect(sheet.getByLabel('Title')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(more).toBeFocused()
    await page.keyboard.press('Enter')
    await page.keyboard.press('c')
    await page.keyboard.press('Enter')
    await expect(check('Call the plumber')).toBeChecked()
    await page.clock.runFor(1500)
    await expect(check('Return the library books')).toBeFocused()

    await demo.getByRole('button', { name: 'Show completed (1)' }).click()
    await more.click()
    await expect(demo.getByRole('menuitem')).toHaveText(['Edit', 'Reopen', 'Archive'])
    await demo.getByRole('menuitem', { name: 'Archive' }).click()
    await expect(bar).toContainText('Archived Call the plumber')
    await page.clock.runFor(20)
    await expect(status).toHaveText('Archived Call the plumber. Undo follows the list.')
    await expect(demo.getByRole('button', { name: 'Show archived (1)' })).toBeFocused()
    await bar.getByRole('button', { name: 'Undo' }).click()
    // Completed as it was, and behind its button, which closed when the list emptied.
    await expect(demo.getByRole('button', { name: 'Show completed (1)' })).toBeFocused()
    await expect(rows).toHaveCount(2)

    await demo.getByRole('button', { name: 'Show completed (1)' }).click()
    await more.click()
    await demo.getByRole('menuitem', { name: 'Reopen' }).click()
    await expect(rows).toHaveCount(3)
    await expect(bar).toContainText('Reopened Call the plumber')
    await bar.getByRole('button', { name: 'Undo' }).click()
    await expect(rows).toHaveCount(2)
    await expect(edit('Edit Call the plumber')).toBeHidden()
  })

  test('an archived task can be brought back after the bar has gone, and focus is never lost', async ({ page }) => {
    const { demo, rows, bar, field } = await open(page)
    await demo.getByRole('button', { name: 'More actions for Buy oat milk' }).click()
    await demo.getByRole('menuitem', { name: 'Archive' }).click()
    await page.clock.runFor(20_000)
    await expect(bar).toBeHidden()
    await demo.getByRole('button', { name: 'Show archived (1)' }).click()
    await demo.getByRole('button', { name: 'More actions for Buy oat milk' }).click()
    await demo.getByRole('menuitem', { name: 'Unarchive' }).click()
    await expect(rows.nth(2)).toContainText('Buy oat milk')
    await expect(field).toBeFocused()
  })

  test('a failed archive of the last completed or last open task shows its Retry and keeps focus', async ({ page }) => {
    const { demo, check, rows } = await open(page)
    const archive = async (name: string) => {
      await demo.getByRole('button', { name: `More actions for ${name}` }).click()
      await demo.getByRole('menuitem', { name: 'Archive' }).click()
      await expect(demo.getByRole('button', { name: 'Show archived (1)' })).toBeFocused()
      await page.clock.runFor(300)
      await expect(demo.getByRole('button', { name: `Retry ${name}` })).toBeVisible()
      await expect(check(name)).toBeFocused()
    }
    for (const name of ['Call the plumber', 'Return the library books']) await check(name).check()
    await page.clock.runFor(1500)
    await demo.getByLabel('Lose the connection').check()
    await archive('Buy oat milk')
    // Now one completed task alone, whose list closes when it leaves.
    await demo.getByLabel('Lose the connection').uncheck()
    await demo.getByRole('button', { name: 'Show completed (2)' }).click()
    await check('Call the plumber').uncheck()
    await expect(rows).toHaveCount(2)
    await page.clock.runFor(300)
    await demo.getByLabel('Lose the connection').check()
    await archive('Return the library books')
    await expect(demo.getByRole('button', { name: 'Hide completed (1)' })).toHaveAttribute('aria-expanded', 'true')
  })

  test('a ticked row waits to leave while another row’s menu is open', async ({ page }) => {
    const { demo, rows, check } = await open(page)
    await check('Call the plumber').check()
    await demo.getByRole('button', { name: 'More actions for Buy oat milk' }).click()
    await page.clock.runFor(4000)
    await expect(rows).toHaveCount(3)
    await expect(demo.getByRole('menu')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.clock.runFor(1500)
    await expect(rows).toHaveCount(2)
  })

  test('a failed archive puts the task back with Retry', async ({ page }) => {
    const { demo, rows, bar } = await open(page)
    await demo.getByLabel('Lose the connection').check()
    await demo.getByRole('button', { name: 'More actions for Return the library books' }).click()
    await demo.getByRole('menuitem', { name: 'Archive' }).click()
    await expect(rows).toHaveCount(2)
    await page.clock.runFor(300)
    await expect(rows.nth(1)).toContainText('Not archived. Check your connection.')
    await expect(bar).toBeHidden()
    await demo.getByLabel('Lose the connection').uncheck()
    await demo.getByRole('button', { name: 'Retry Return the library books' }).click()
    await page.clock.runFor(300)
    await expect(rows).toHaveCount(2)
    await expect(demo.getByRole('button', { name: 'Show archived (1)' })).toBeVisible()
  })

  test('a right-click opens the menu at the pointer, leaves selected text alone, and a mouse never swipes', async ({ page }) => {
    const { demo, rows, check, edit, sheet } = await open(page)
    const row = rows.filter({ hasText: 'Buy oat milk' })
    const menu = row.getByRole('menu')
    await row.scrollIntoViewIfNeeded()
    const box = (await row.boundingBox())!
    await page.mouse.click(box.x + 60, box.y + 12, { button: 'right' })
    await expect(menu).toBeVisible()
    const place = (await menu.boundingBox())!
    expect(Math.abs(place.x - (box.x + 60))).toBeLessThanOrEqual(1)
    expect(place.y).toBeGreaterThanOrEqual(0)
    expect(place.y + place.height).toBeLessThanOrEqual(page.viewportSize()!.height)
    await page.keyboard.press('Escape')
    await expect(edit('Edit Buy oat milk')).toBeFocused()
    // The menu key sends the same event, with no pointer before it.
    await edit('Edit Buy oat milk').dispatchEvent('contextmenu')
    await expect(menu).toBeVisible()
    await page.keyboard.press('Escape')

    await row.evaluate((node) => getSelection()!.selectAllChildren(node))
    expect(await edit('Edit Buy oat milk').evaluate((node) => node.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })))).toBe(true)
    await expect(menu).toBeHidden()
    await page.evaluate(() => getSelection()!.removeAllRanges())

    await page.mouse.move(box.x + 60, box.y + 12)
    await page.mouse.down()
    await page.mouse.move(box.x + 300, box.y + 12, { steps: 5 })
    await expect(row).not.toHaveAttribute('data-swipe')
    await page.mouse.up()
    await expect(check('Buy oat milk')).not.toBeChecked()
    await sheet.evaluate((node: HTMLDialogElement) => node.close())
  })
})

test('only a row that opts in takes sideways touches, and its uncovered parts pass axe', async ({ page }) => {
  await page.goto(url)
  const plain = page.locator('#task-row .task-row:not(.task-swipe)').first()
  await expect(plain).toHaveCSS('touch-action', 'auto')
  await expect(plain).toHaveCSS('position', 'static')
  const row = page.locator('[data-live-tasks] .task-swipe').first()
  await expect(row).toHaveCSS('touch-action', 'pan-y pinch-zoom')
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    for (const [name, x, armed] of [['archive', '-96px', false], ['complete', '130px', false], ['complete', '130px', true]] as const) {
      await row.evaluate((node, state) => {
        node.setAttribute('data-swipe', state.name)
        node.style.setProperty('--task-swipe-x', state.x)
        node.toggleAttribute('data-armed', state.armed)
      }, { name, x, armed })
      await expect(row.locator(name === 'archive' ? '.task-archive' : '.task-swipe-hint')).toBeVisible()
      expect((await new AxeBuilder({ page }).include('[data-live-tasks]').analyze()).violations).toEqual([])
    }
  }
})
