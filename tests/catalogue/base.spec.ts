import { expect, test } from '@playwright/test'

// The base rules tokens.css ships on its own, with no component styles: the tablet touch sizes, the pointer cursor,
// and smooth in-page jumps.
const tokens = decodeURIComponent(new URL('../../language/tokens.css', import.meta.url).pathname)

test.describe('tokens.css base', () => {
  for (const { width, sizes } of [{ width: 801, sizes: [28, 32, 36] }, { width: 800, sizes: [44, 44, 44] }]) {
    test(`at ${width}px, controls of every size are ${sizes.join(', ')}px tall`, async ({ page }) => {
      await page.setViewportSize({ width, height: 600 })
      await page.setContent('<i id="sm"></i><i id="md"></i><i id="lg"></i>')
      await page.addStyleTag({ path: tokens })
      await page.addStyleTag({ content: 'i { display: block; } #sm { height: var(--control-sm); } #md { height: var(--control-md); } #lg { height: var(--control-lg); }' })
      const heights = await page.evaluate(() => ['sm', 'md', 'lg'].map((id) => document.getElementById(id)!.getBoundingClientRect().height))
      expect(heights).toEqual(sizes)
    })
  }

  test.describe('on touch', () => {
    test.use({ viewport: { width: 1000, height: 700 }, hasTouch: true, isMobile: true })
    test('on a coarse pointer, small field text is 16px and larger text keeps its size', async ({ page }) => {
      await page.setContent('<meta name="viewport" content="width=device-width"><input class="sm"><input type="search" class="sm"><textarea class="sm"></textarea><select class="sm"><option>One</option></select><input class="xl">')
      await page.addStyleTag({ path: tokens })
      await page.addStyleTag({ content: '.sm { font: var(--text-sm) / 1.35 var(--font-ui); } .xl { font-size: var(--text-xl); }' })
      expect(await page.locator('.sm').evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).fontSize))).toEqual(['16px', '16px', '16px', '16px'])
      expect(await page.locator('.xl').evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThan(16)
    })
  })

  test('a date or time field is as tall and as wide as the text field beside it, also where the browser sizes it as iOS does', { tag: '@webkit' }, async ({ page }) => {
    const types = ['date', 'datetime-local', 'month', 'time', 'week']
    await page.setContent(['text', ...types].map((type) => `<input type="${type}" aria-label="${type}">`).join(''))
    await page.addStyleTag({ path: tokens })
    await page.addStyleTag({ content: 'body { display: grid; grid-template-columns: 10rem; } input { width: 100%; height: 44px; padding: 0 10px; border: 1px solid; }' })
    const sizes = await page.evaluate(() => [...document.querySelectorAll('input')].map((input) => {
      // WebKit on iOS sets these two after the cascade, on a date or time field that keeps its native appearance.
      if (input.type !== 'text' && getComputedStyle(input).appearance !== 'none') {
        input.style.setProperty('box-sizing', 'content-box', 'important')
        input.style.setProperty('min-width', '103px', 'important')
      }
      const { width, height } = input.getBoundingClientRect()
      return [width, height]
    }))
    expect(sizes).toEqual(Array(types.length + 1).fill([160, 44]))
  })

  test('enabled controls and the labels of enabled choices show the pointer; disabled ones and component rules keep their own', async ({ page }) => {
    await page.setContent(`
      <button id="button">Save</button>
      <button id="disabled" disabled>Save</button>
      <button id="aria-disabled" aria-disabled="true">Save</button>
      <button id="data-disabled" data-disabled>Save</button>
      <button id="busy" class="busy">Saving</button>
      <select id="select"><option>One</option></select>
      <details><summary id="summary">More</summary></details>
      <div id="tab" role="tab" tabindex="0">Tab</div>
      <div id="option" role="option" aria-disabled="true">Option</div>
      <input id="editable-combobox" role="combobox">
      <input id="range" type="range">
      <input id="file" type="file">
      <div id="editable-div-combobox" role="combobox" contenteditable="true">Pick</div>
      <div id="not-editable-div-combobox" role="combobox" contenteditable="false" tabindex="0">Pick</div>
      <div contenteditable="true"><span id="inherited-editable-combobox" role="combobox">Pick</span></div>
      <input id="text">
      <label id="wrapping"><input type="checkbox">Notify</label>
      <label id="wrapping-disabled"><input type="checkbox" disabled>Notify</label>
      <button id="switch" role="switch" aria-checked="false"></button><label id="following" for="switch">Wi-Fi</label>
      <button role="switch" aria-checked="false" disabled></button><label id="following-disabled">Wi-Fi</label>
      <label id="plain">Name</label>`)
    await page.addStyleTag({ path: tokens })
    // A component's own cursor, written with any specificity, wins over the weightless base.
    await page.addStyleTag({ content: '@layer components { .busy { cursor: wait; } }' })
    const cursors = await page.evaluate(() => Object.fromEntries([
      ...[...document.querySelectorAll('[id]')].map((node) => [node.id, getComputedStyle(node).cursor]),
      ['file chooser', getComputedStyle(document.getElementById('file')!, '::file-selector-button').cursor],
    ]))
    expect(cursors).toEqual({
      button: 'pointer', disabled: 'default', 'aria-disabled': 'default', 'data-disabled': 'default', busy: 'wait',
      select: 'pointer', summary: 'pointer', tab: 'pointer', option: 'auto', 'editable-combobox': 'text', 'editable-div-combobox': 'auto', 'not-editable-div-combobox': 'pointer', 'inherited-editable-combobox': 'auto', range: 'pointer', file: 'pointer', 'file chooser': 'pointer', text: 'text',
      wrapping: 'pointer', 'wrapping-disabled': 'default', switch: 'pointer', following: 'pointer', 'following-disabled': 'default', plain: 'default',
    })
  })

  for (const { reducedMotion, behavior } of [{ reducedMotion: 'no-preference', behavior: 'smooth' }, { reducedMotion: 'reduce', behavior: 'auto' }] as const) {
    test(`with reduced motion ${reducedMotion}, a jump to a section scrolls the page with ${behavior} behavior`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion })
      await page.setViewportSize({ width: 800, height: 600 })
      await page.setContent('<a href="#end">End</a><div style="height: 4000px"></div><h2 id="end">End</h2><div style="height: 600px"></div>')
      await page.addStyleTag({ path: tokens })
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe(behavior)
      // The glide shows as positions between the start and the target on the frames after the click.
      const path = await page.evaluate(async () => {
        const frame = () => new Promise((done) => requestAnimationFrame(done))
        document.querySelector('a')!.click()
        const ys: number[] = []
        for (let i = 0; i < 6; i++) { await frame(); ys.push(Math.round(scrollY)) }
        return ys
      })
      const target = await page.evaluate(() => Math.round(document.getElementById('end')!.getBoundingClientRect().top + scrollY))
      if (behavior === 'smooth') expect(path.some((y) => y > 0 && y < target)).toBe(true)
      else expect(path.every((y) => y === target)).toBe(true)
    })
  }
})
