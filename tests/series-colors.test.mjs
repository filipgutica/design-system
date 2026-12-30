import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

// Chart series sit side by side in one plot, so each pair must stay apart in every theme, for full colour vision
// and for red-green colour blindness. Series marks also differ in shape, which is why the second floor is lower.
const root = new URL('../', import.meta.url)
const tokens = JSON.parse(readFileSync(new URL('dist/tokens.json', root), 'utf8'))

// Machado, Oliveira and Fernandes (2009), full severity, on linear RGB.
const VISION = {
  full: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
}
const linear = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
const seen = (hex, vision) => VISION[vision].map((row) => Math.min(1, Math.max(0, row.reduce((sum, part, i) => sum + part * linear(hex)[i], 0))))
const oklab = ([r, g, b]) => {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]
}
const distance = (a, b, vision) => 100 * Math.hypot(...oklab(seen(a, vision)).map((part, i) => part - oklab(seen(b, vision))[i]))
const luminance = (hex) => linear(hex).reduce((sum, part, i) => sum + part * [0.2126, 0.7152, 0.0722][i], 0)
const contrast = (a, b) => { const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) }

test('chart series stay apart from each other and from their card in every theme and mode', () => {
  const themes = Object.entries(tokens.themes)
  assert.equal(themes.length, readdirSync(new URL('tokens/themes/', root)).filter((file) => file.endsWith('.tokens.json')).length)
  for (const [theme, modes] of themes) {
    for (const mode of ['light', 'dark']) {
      const [one, two, three] = [1, 2, 3].map((slot) => modes[mode][`color-series-${slot}`])
      for (const [a, b] of [[one, two], [one, three], [two, three]]) {
        const where = `${theme} ${mode} ${a} ${b}`
        assert.ok(distance(a, b, 'full') >= 15, where)
        for (const vision of ['protan', 'deutan']) assert.ok(distance(a, b, vision) >= 6, `${where} ${vision}`)
      }
      for (const colour of [one, two, three]) assert.ok(contrast(colour, modes[mode]['color-surface-raised']) >= 3, `${theme} ${mode} ${colour}`)
    }
  }
})
