import test from 'node:test'
import assert from 'node:assert/strict'
import past from './fixtures/public-api.json' with { type: 'json' }
import { read } from './css.mjs'
import { publicApi, removed, selectors } from './public-api.mjs'

// Every release is a 1.0.x patch, so a page that works on one release must work on the next: names are added, never
// taken away. A removal that the owner approves updates the fixture in the same change.
test('no export, token, class, data attribute, or component id from the fixture’s release is gone', () => {
  assert.ok(past.tokens.length > 50 && past.components.length > 50 && past.selectors['conversation.css'].length > 50)
  assert.deepEqual(removed(past, publicApi(read)), [])
})

test('the public API check names what a change takes away, and allows an addition', () => {
  const changed = (path, edit) => publicApi((file) => (file === path ? edit(read(file)) : read(file)))
  assert.deepEqual(removed(past, changed('language/conversation.css', (css) => css.replaceAll('.row-text', '.row-title'))), ['conversation.css .row-text'])
  assert.deepEqual(removed(past, changed('language/tokens.css', (css) => css.replaceAll('--control-touch:', '--control-tap:'))), ['token --control-touch'])
  assert.deepEqual(removed(past, changed('package.json', (json) => json.replace('./language/ui-sdk.css"', './language/ui.css"'))), ['export ./ui-sdk.css'])
  assert.deepEqual(removed(past, changed('language/conversation.css', (css) => `${css}\n.new-part { color: inherit; }`)), [])
})

// tasks.css is opt in, and loading it must change nothing else. So each selector names a class that is new with it, in
// every alternative, and no rule sets a property that tokens.css defines.
const own = /\.(?:task-[\w-]+|due-presets|undo-bar|count-tiles?|edit-sheet)(?![\w-])/
// The alternatives of a selector list; a comma inside parentheses or brackets does not split it.
const alternatives = (list) => list.split(/,(?![^(]*\))/).map((part) => part.trim())
const strays = (css) => selectors(css).flatMap(alternatives).filter((selector) => !own.test(selector.replace(/:(?:not|where)\([^)]*\)/g, '')))
const reset = (css) => [...css.matchAll(/(--[\w-]+)\s*:/g)].map(([, name]) => name).filter((name) => past.tokens.includes(name))

test('every tasks.css rule is limited to a class of its own, and sets no shared token', () => {
  const css = read('language/tasks.css')
  assert.ok(selectors(css).length > 40)
  assert.deepEqual(strays(css), [])
  assert.deepEqual(reset(css), [])
  // Those classes were free: no shipped page or stylesheet drew one before.
  assert.deepEqual(Object.values(past.selectors).flat().filter((name) => own.test(name)), [])
})

test('every scrollbar.css rule is limited to .scroll-slim and its children, and sets no token', () => {
  const css = read('language/scrollbar.css')
  assert.deepEqual([...new Set(selectors(css).flatMap(alternatives))].sort(), ['.scroll-slim', '.scroll-slim:focus-within', '.scroll-slim:hover', ':where(.scroll-slim > *)'])
  // Paint only: the class never makes an element scroll, reserves a gutter, or replaces a macOS overlay scrollbar.
  assert.deepEqual([...new Set([...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([\w-]+)\s*:\s*[^;{}]+;/g)].map(([, name]) => name))].sort(), ['scrollbar-color', 'scrollbar-width'])
  assert.deepEqual(Object.values(past.selectors).flat().filter((name) => name === '.scroll-slim'), [])
})

test('the opt-in check catches a bare element, a shared class, one stray alternative, and a token', () => {
  assert.deepEqual(strays('button { color: red }'), ['button'])
  assert.deepEqual(strays('.rows > li { gap: 0 }'), ['.rows > li'])
  assert.deepEqual(strays('.task-row, .btn { gap: 0 }'), ['.btn'])
  assert.deepEqual(strays('.btn:not(.task-row) { gap: 0 }'), ['.btn:not(.task-row)'])
  assert.deepEqual(strays('@media (max-width: 800px) { :root { gap: 0 } }'), [':root'])
  assert.deepEqual(reset('.task-row { --control-touch: 3rem }'), ['--control-touch'])
})
