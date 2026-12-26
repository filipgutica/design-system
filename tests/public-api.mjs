// The names a page may already depend on: package exports, tokens, the classes and data attributes that the shipped
// styles draw, and the component ids that links point to. tests/public-api.test.mjs compares them with a past release.
// To write the fixture of a release that ships every stylesheet in STYLES: node tests/public-api.mjs <tag> > tests/fixtures/public-api.json
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

export const STYLES = ['tokens.css', 'ui-sdk.css', 'feedback.css', 'conversation.css', 'scrollbar.css', 'components.html']

const styleText = (file, text) => (file.endsWith('.html') ? [...text.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => css).join('\n') : text)
// Each rule's selector text: what stands before a "{", without comments, and not an at-rule.
export const selectors = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{/g)].map(([, prelude]) => prelude.trim()).filter((prelude) => prelude && !prelude.startsWith('@'))
const unique = (matches) => [...new Set([...matches].map(([, name]) => name))].sort()

export const publicApi = (read) => {
  const catalogue = read('language/components.html')
  return {
    exports: JSON.parse(read('package.json')).exports,
    tokens: unique(read('language/tokens.css').matchAll(/(--[\w-]+)\s*:/g)),
    selectors: Object.fromEntries(STYLES.map((file) => {
      const text = selectors(styleText(file, read(`language/${file}`))).join('\n')
      return [file, unique(text.matchAll(/(\.[a-zA-Z][\w-]*|\[data-[\w-]+(?:="[^"]*")?\])/g))]
    })),
    components: unique(catalogue.matchAll(/<section class="component" id="([\w-]+)"/g)),
  }
}

// Every name in the past release that is gone or, for an export, points somewhere else.
export const removed = (past, now) => [
  ...Object.entries(past.exports).filter(([path, target]) => JSON.stringify(now.exports[path]) !== JSON.stringify(target)).map(([path]) => `export ${path}`),
  ...past.tokens.filter((name) => !now.tokens.includes(name)).map((name) => `token ${name}`),
  ...Object.entries(past.selectors).flatMap(([file, names]) => names.filter((name) => !now.selectors[file].includes(name)).map((name) => `${file} ${name}`)),
  ...past.components.filter((id) => !now.components.includes(id)).map((id) => `component ${id}`),
]

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tag = process.argv[2]
  const at = (path) => execFileSync('git', ['show', `${tag}:${path}`], { encoding: 'utf8', maxBuffer: 1e8 })
  process.stdout.write(`${JSON.stringify({ release: tag, ...publicApi(at) }, null, 2)}\n`)
}
