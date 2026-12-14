// Build a diagnostic variant of the game into qa-output without editing src.
// The plugin replaces every occurrence of <from> with <to> in the named file.
//
//   node tasks/evidence/QA_09/experiments/variant.mjs noshadow src/lighting.ts "sun.castShadow=true" "sun.castShadow=false"
//   DIST=qa-output/QA_09/variants/noshadow node tasks/evidence/QA_09/experiments/stress.mjs qa-output/QA_09/noshadow 60
import { build } from 'vite'

const [name, file, from, to] = process.argv.slice(2)
if (!name || !/^[a-zA-Z0-9_-]+$/.test(name)) throw Error('usage: variant.mjs <name> [file from to]')
await build({
  logLevel: 'error',
  build: { outDir: 'qa-output/QA_09/variants/' + name, emptyOutDir: true },
  plugins: [{
    name: 'qa09-variant', enforce: 'pre',
    transform(code, id) {
      if (!file || !id.endsWith(file)) return
      const patched = code.split(from).join(to)
      if (patched === code) throw Error('Patch not applied: ' + from)
      return patched
    },
  }],
})
console.log('built qa-output/QA_09/variants/' + name)
