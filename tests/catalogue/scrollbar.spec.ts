import { expect, test, type Page } from '@playwright/test'

// scrollbar.css paints the scrollbar of an element with .scroll-slim, and nothing else. Headless Chromium hides
// scrollbars, so this file launches with them on: a classic scrollbar then takes room, and its width can be measured.
test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } })

const root = new URL('../../', import.meta.url)
const origin = 'http://design-system.test/'
const scroller = (id: string, attributes = '', inside = '') => `<div id="${id}" class="box" tabindex="0" ${attributes}>${inside}<p class="tall">Text</p></div>`
const slim = 'data-slim'
const body = `
  ${scroller('plain')}
  ${scroller('slim', slim, '<pre id="own-colour">Text</pre>' + scroller('nested') + scroller('nested-slim', slim))}
  <div data-theme="dark">${scroller('in-dark', slim)}</div>
  <div data-theme="light">${scroller('in-light', slim)}</div>
  ${scroller('is-dark', `${slim} data-theme="dark"`)}
  <div id="short" class="box" data-slim>Text</div>`

// data-slim marks where the class goes, so one page can be read with the sheet and without the class.
const open = async (page: Page, { theme = '', optIn = true } = {}) => {
  await page.route(`${origin}**`, (route) => {
    const path = new URL(route.request().url()).pathname.slice(1)
    if (path !== 'page.html') return route.fulfill({ path: new URL(path, root).pathname })
    return route.fulfill({ contentType: 'text/html', body: `<!doctype html><html lang="en"${theme && ` data-theme="${theme}"`}><head>
      <link rel="stylesheet" href="language/tokens.css"><link rel="stylesheet" href="language/scrollbar.css">
      <style>.box { width: 160px; height: 120px; overflow: auto } .tall { height: 600px } pre { scrollbar-color: red blue }</style></head><body>${body}</body></html>` })
  })
  await page.goto(`${origin}page.html`)
  if (optIn) await page.evaluate(() => document.querySelectorAll('[data-slim]').forEach((element) => element.classList.add('scroll-slim')))
}

const barWidth = (page: Page, id: string) => page.locator(`#${id}`).evaluate((element) => (element as HTMLElement).offsetWidth - element.clientWidth)
const colour = (page: Page, id: string) => page.locator(`#${id}`).evaluate((element) => getComputedStyle(element).scrollbarColor)
// What the thumb and track should compute to in a mode: --color-border there, at a strength, over a clear track.
const expected = (page: Page, mode: 'light' | 'dark', strength = 85) => page.evaluate(({ mode, strength }) => {
  const probe = document.createElement('div')
  probe.dataset.theme = mode
  probe.style.scrollbarColor = `${strength === 100 ? 'var(--color-border)' : `color-mix(in srgb, var(--color-border) ${strength}%, transparent)`} transparent`
  document.body.append(probe)
  const value = getComputedStyle(probe).scrollbarColor
  probe.remove()
  return value
}, { mode, strength })

test('the class keeps a classic scrollbar slim, and adds none where nothing overflows', async ({ page }) => {
  await open(page)
  const width = await barWidth(page, 'slim')
  expect(width).toBeGreaterThan(0)
  expect(width).toBeLessThan(await barWidth(page, 'plain'))
  expect(await barWidth(page, 'short')).toBe(0)
})

test('opting in changes the scrollbar of that element only', async ({ page }) => {
  // The page's <pre>, inside the slim scroller, sets its own scrollbar colour, and must keep it.
  // Every computed property of every element that differs once the class is on. Sizes inside a slim scroller may
  // differ, because a slimmer bar leaves its content more room.
  const read = () => page.evaluate(() => [...document.querySelectorAll('html, body, body *')].map((element) => {
    const style = getComputedStyle(element)
    return { id: element.id || element.tagName, values: Object.fromEntries([...style].map((name) => [name, style.getPropertyValue(name)])) }
  }))
  await open(page, { optIn: false })
  const before = await read()
  expect(before.find(({ id }) => id === 'slim')!.values).toMatchObject({ 'scrollbar-width': 'auto', 'scrollbar-color': 'auto' })
  await open(page)
  const after = await read()
  const sizes = /^(?:width|height|inline-size|block-size|perspective-origin|transform-origin)$/
  const changed = after.flatMap(({ id, values }, i) => Object.keys(values).filter((name) => values[name] !== before[i].values[name] && !sizes.test(name)).map((name) => `${id} ${name}`))
  const opted = ['slim', 'nested-slim', 'in-dark', 'in-light', 'is-dark', 'short']
  expect(changed.sort()).toEqual(opted.flatMap((id) => [`${id} scrollbar-color`, `${id} scrollbar-width`]).sort())
})

for (const theme of ['light', 'dark'] as const) {
  test(`on a ${theme} page the thumb follows data-theme, on the page, a subtree, and the element itself`, async ({ page }) => {
    await open(page, { theme })
    const [light, dark] = [await expected(page, 'light'), await expected(page, 'dark')]
    expect(light).not.toBe(dark)
    expect(await colour(page, 'slim')).toBe(theme === 'light' ? light : dark)
    expect(await colour(page, 'in-dark')).toBe(dark)
    expect(await colour(page, 'in-light')).toBe(light)
    expect(await colour(page, 'is-dark')).toBe(dark)
  })
}

test('the thumb takes the full edge colour under the pointer and while focus is inside', async ({ page }) => {
  await open(page, { theme: 'light' })
  const [rest, full] = [await expected(page, 'light'), await expected(page, 'light', 100)]
  expect(rest).not.toBe(full)
  await page.mouse.move(0, 0)
  expect(await colour(page, 'slim')).toBe(rest)
  await page.locator('#slim').hover()
  expect(await colour(page, 'slim')).toBe(full)
  await page.mouse.move(0, 0)
  expect(await colour(page, 'slim')).toBe(rest)
  await page.locator('#nested').focus()
  expect(await colour(page, 'slim')).toBe(full)
})

test('in forced colors the browser’s own scrollbar colours win, and the bar stays slim', async ({ page }) => {
  await open(page)
  expect(await colour(page, 'slim')).not.toBe('auto')
  await page.emulateMedia({ forcedColors: 'active' })
  expect(await colour(page, 'slim')).toBe('auto')
  await page.locator('#slim').hover()
  expect(await colour(page, 'slim')).toBe('auto')
  expect(await barWidth(page, 'slim')).toBeLessThan(await barWidth(page, 'plain'))
})

test('the catalogue’s own rail shows it', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 640 })
  await page.goto(new URL('language/components.html', root).href)
  const rail = await page.locator('#rail .rail-list').evaluate((list) => ({ bar: (list as HTMLElement).offsetWidth - list.clientWidth, width: getComputedStyle(list).scrollbarWidth, colour: getComputedStyle(list).scrollbarColor }))
  expect(rail.bar).toBeGreaterThan(0)
  expect(rail.width).toBe('thin')
  expect(rail.colour).not.toBe('auto')
})
