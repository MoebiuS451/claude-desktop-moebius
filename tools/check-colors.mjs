// Checks every palette: makeColors problems (none may say "won't paint") and WCAG
// contrast of the pairs the thread really draws. node tools/check-colors.mjs
import '../hooks/palettes.js'
import { makeColors } from '../hooks/make-colors.js'

const { night, day } = globalThis.MOEBIUS_PALETTES
const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
const lum = h => { const n = parseInt(h.slice(1), 16); return 0.2126 * lin(n >> 16) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255) }
const cr = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) }

const anchors = (h, light) => ({
  'surface-0': h.surfaces[0], 'surface-1': h.surfaces[1], 'surface-2': h.surfaces[2],
  'surface-3': light ? h.surfaces[2] : h.surfaces[3],
  'text-primary': h.text[0], 'text-secondary': h.text[1], 'text-muted': h.text[2],
})
const roles = h => ({ accent: h.accent, danger: h.danger, success: h.success, warning: h.warning, pro: h.pro })

let fail = 0
function contrast(name, h) {
  const pairs = [
    ['text-primary / assistant', h.text[0], h.assistant, 4.5], ['text-secondary / assistant', h.text[1], h.assistant, 4.5],
    ['text-muted / surface-1', h.text[2], h.surfaces[1], 4.5], ['text-primary / user', h.text[0], h.user.bg, 4.5],
    ['link (accent) / assistant', h.accent, h.assistant, 4.5], ['accent / surface-1 (button)', h.accent, h.surfaces[1], 3],
    ['danger / assistant', h.danger, h.assistant, 4.5], ['success / assistant', h.success, h.assistant, 4.5],
  ]
  const out = pairs.map(([k, a, b, min]) => { const v = cr(a, b); if (v < min) fail++; return `${v < min ? 'FAIL' : 'ok  '} ${v.toFixed(2).padStart(5)}  ${k}` })
  console.log(`  ${name}\n    ` + out.join('\n    '))
}
for (const [nk, n] of Object.entries(night)) for (const [dk, d] of Object.entries(day)) {
  const { problems } = makeColors({
    label: `Desktop Moebius · ${n.label} / ${d.label}`,
    dark: { roles: roles(n), gray: { anchors: anchors(n, false) } },
    light: { roles: roles(d), gray: { anchors: anchors(d, true) } },
  })
  const paint = problems.filter(p => /won't paint/i.test(p))
  if (paint.length) fail += paint.length
  console.log(`${nk} / ${dk}: ${problems.length} problem(s), ${paint.length} won't paint`)
  for (const p of problems) console.log('   - ' + p)
}
console.log('\nContrast (WCAG AA)')
for (const [k, h] of Object.entries(night)) contrast(k, h)
for (const [k, h] of Object.entries(day)) contrast(k, h)
console.log(fail ? `\n${fail} failure(s)` : '\nall pass')
process.exit(fail ? 1 : 0)
