// npm run check:i18n  ->  bn.json and en.json must have exactly the same keys,
// and every key must be a non-empty string with the same {placeholders}.
import fs from 'fs'
const load = (l) => JSON.parse(fs.readFileSync(new URL(`../src/messages/${l}.json`, import.meta.url), 'utf8'))
const flat = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'object' ? flat(v, `${p}${k}.`) : [[`${p}${k}`, v]]))
const bn = Object.fromEntries(flat(load('bn'))), en = Object.fromEntries(flat(load('en')))
const vars = (s) => [...s.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort().join(',')
let bad = 0
for (const k of new Set([...Object.keys(bn), ...Object.keys(en)])) {
  if (!(k in bn)) { console.log(`missing in bn.json: ${k}`); bad++ }
  else if (!(k in en)) { console.log(`missing in en.json: ${k}`); bad++ }
  else if (!bn[k].trim() || !en[k].trim()) { console.log(`empty: ${k}`); bad++ }
  else if (vars(bn[k]) !== vars(en[k])) { console.log(`placeholder mismatch: ${k}  bn{${vars(bn[k])}} en{${vars(en[k])}}`); bad++ }
}
console.log(bad ? `${bad} problem(s)` : `OK: ${Object.keys(en).length} keys, identical in bn and en`)
process.exit(bad ? 1 : 0)
