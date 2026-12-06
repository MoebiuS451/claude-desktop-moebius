// The band's lettering: a bold geometric face in strokes (cap height 1, x-height
// 0.62, every stroke 0.074 from its centre line), the glyphs of MoebiuS kept as
// drawn. Writes the tables between the FONT markers of hooks/moebius-shader.ts.
// Run: node tools/gen-font.mjs
import { readFileSync, writeFileSync } from 'node:fs'

const P = Math.PI
const L = (x0, y0, x1, y1) => ['L', x0, y0, x1, y1]
const A = (cx, cy, r, a0, span) => ['A', cx, cy, r, a0, span]
const O = (cx, cy, r) => A(cx, cy, r, 0, 2 * P)
const GAP = 0.18

// Each glyph: its strokes, its width from the origin; the advance is width + GAP
// unless given (MoebiuS keeps its own spacing).
const G = {
  ' ': { s: [], w: 0.17 },
  // capitals
  A: { s: [L(0, 0, 0.38, 1), L(0.38, 1, 0.76, 0), L(0.16, 0.36, 0.6, 0.36)], w: 0.76 },
  B: { s: [L(0, 0, 0, 1), L(0, 1, 0.36, 1), A(0.36, 0.75, 0.25, -P / 2, P), L(0, 0.5, 0.4, 0.5), L(0, 0, 0.4, 0), A(0.4, 0.25, 0.25, -P / 2, P)], w: 0.65 },
  C: { s: [A(0.5, 0.5, 0.5, 0.75, 2 * P - 1.5)], w: 0.87 },
  D: { s: [L(0, 0, 0, 1), L(0, 1, 0.25, 1), L(0, 0, 0.25, 0), A(0.25, 0.5, 0.5, -P / 2, P)], w: 0.75 },
  E: { s: [L(0, 0, 0, 1), L(0, 1, 0.56, 1), L(0, 0.5, 0.48, 0.5), L(0, 0, 0.56, 0)], w: 0.56 },
  F: { s: [L(0, 0, 0, 1), L(0, 1, 0.56, 1), L(0, 0.5, 0.48, 0.5)], w: 0.56 },
  G: { s: [A(0.5, 0.5, 0.5, 0.75, 2 * P - 0.75), L(0.56, 0.5, 1, 0.5)], w: 1 },
  H: { s: [L(0, 0, 0, 1), L(0.7, 0, 0.7, 1), L(0, 0.5, 0.7, 0.5)], w: 0.7 },
  I: { s: [L(0, 0, 0, 1)], w: 0 },
  J: { s: [L(0.5, 1, 0.5, 0.25), A(0.25, 0.25, 0.25, P, P)], w: 0.5 },
  K: { s: [L(0, 0, 0, 1), L(0.62, 1, 0, 0.36), L(0.2, 0.56, 0.66, 0)], w: 0.66 },
  L: { s: [L(0, 1, 0, 0), L(0, 0, 0.52, 0)], w: 0.52 },
  M: { s: [L(0.02, 0, 0.13, 1), L(0.13, 1, 0.44, 0.04), L(0.44, 0.04, 0.75, 1), L(0.75, 1, 0.86, 0)], w: 0.86, adv: 1 },
  N: { s: [L(0, 0, 0, 1), L(0, 1, 0.7, 0), L(0.7, 0, 0.7, 1)], w: 0.7 },
  O: { s: [O(0.5, 0.5, 0.5)], w: 1 },
  P: { s: [L(0, 0, 0, 1), L(0, 1, 0.36, 1), L(0, 0.45, 0.36, 0.45), A(0.36, 0.725, 0.275, -P / 2, P)], w: 0.64 },
  Q: { s: [O(0.5, 0.5, 0.5), L(0.62, 0.3, 0.98, -0.06)], w: 1 },
  R: { s: [L(0, 0, 0, 1), L(0, 1, 0.36, 1), L(0, 0.45, 0.36, 0.45), A(0.36, 0.725, 0.275, -P / 2, P), L(0.3, 0.45, 0.66, 0)], w: 0.66 },
  S: { s: [A(0.255, 0.745, 0.24, 0.4, 4.3), A(0.255, 0.255, 0.255, -2.75, 4.32)], w: 0.51 },
  T: { s: [L(0, 1, 0.72, 1), L(0.36, 1, 0.36, 0)], w: 0.72 },
  U: { s: [L(0, 1, 0, 0.35), A(0.35, 0.35, 0.35, P, P), L(0.7, 0.35, 0.7, 1)], w: 0.7 },
  V: { s: [L(0, 1, 0.38, 0), L(0.38, 0, 0.76, 1)], w: 0.76 },
  W: { s: [L(0, 1, 0.26, 0), L(0.26, 0, 0.55, 0.82), L(0.55, 0.82, 0.84, 0), L(0.84, 0, 1.1, 1)], w: 1.1 },
  X: { s: [L(0, 1, 0.7, 0), L(0, 0, 0.7, 1)], w: 0.7 },
  Y: { s: [L(0, 1, 0.36, 0.5), L(0.72, 1, 0.36, 0.5), L(0.36, 0.5, 0.36, 0)], w: 0.72 },
  Z: { s: [L(0, 1, 0.68, 1), L(0.68, 1, 0, 0), L(0, 0, 0.68, 0)], w: 0.68 },
  // lower case
  a: { s: [O(0.31, 0.31, 0.31), L(0.62, 0, 0.62, 0.62)], w: 0.62 },
  b: { s: [L(0, 0, 0, 1), O(0.31, 0.31, 0.31)], w: 0.62, adv: 0.8 },
  c: { s: [A(0.31, 0.31, 0.31, 0.7, 2 * P - 1.4)], w: 0.55 },
  d: { s: [O(0.31, 0.31, 0.31), L(0.62, 0, 0.62, 1)], w: 0.62 },
  e: { s: [A(0.31, 0.31, 0.31, 0, 5.65), L(0, 0.31, 0.62, 0.31)], w: 0.62, adv: 0.76 },
  f: { s: [L(0.16, 0, 0.16, 0.78), A(0.4, 0.78, 0.24, 0.35, P - 0.35), L(0, 0.62, 0.42, 0.62)], w: 0.62 },
  g: { s: [O(0.31, 0.31, 0.31), L(0.62, 0.62, 0.62, 0), A(0.36, 0, 0.26, P, P)], w: 0.62 },
  h: { s: [L(0, 0, 0, 1), A(0.31, 0.31, 0.31, 0, P), L(0.62, 0.31, 0.62, 0)], w: 0.62 },
  i: { s: [L(0, 0, 0, 0.62), L(0, 0.84, 0, 0.84)], w: 0, adv: 0.18 },
  j: { s: [L(0.36, 0.62, 0.36, 0), A(0.14, 0, 0.22, P, P), L(0.36, 0.84, 0.36, 0.84)], w: 0.36 },
  k: { s: [L(0, 0, 0, 1), L(0.52, 0.62, 0, 0.24), L(0.18, 0.38, 0.56, 0)], w: 0.56 },
  l: { s: [L(0, 0, 0, 1)], w: 0 },
  m: { s: [L(0, 0, 0, 0.62), A(0.21, 0.41, 0.21, 0, P), L(0.42, 0.41, 0.42, 0), A(0.63, 0.41, 0.21, 0, P), L(0.84, 0.41, 0.84, 0)], w: 0.84 },
  n: { s: [L(0, 0, 0, 0.62), A(0.31, 0.31, 0.31, 0, P), L(0.62, 0.31, 0.62, 0)], w: 0.62 },
  o: { s: [O(0.31, 0.31, 0.31)], w: 0.62, adv: 0.68 },
  p: { s: [L(0, 0.62, 0, -0.28), O(0.31, 0.31, 0.31)], w: 0.62 },
  q: { s: [O(0.31, 0.31, 0.31), L(0.62, 0.62, 0.62, -0.28)], w: 0.62 },
  r: { s: [L(0, 0, 0, 0.62), A(0.31, 0.31, 0.31, P / 2 - 0.35, P / 2 + 0.35)], w: 0.44 },
  s: { s: [A(0.16, 0.462, 0.149, 0.4, 4.3), A(0.16, 0.158, 0.158, -2.75, 4.32)], w: 0.32 },
  t: { s: [L(0.16, 0.86, 0.16, 0.2), A(0.36, 0.2, 0.2, P, P / 2), L(0, 0.62, 0.42, 0.62)], w: 0.42 },
  u: { s: [L(0, 0.62, 0, 0.31), A(0.31, 0.31, 0.31, P, P), L(0.62, 0.62, 0.62, 0)], w: 0.62, adv: 0.795 },
  v: { s: [L(0, 0.62, 0.29, 0), L(0.29, 0, 0.58, 0.62)], w: 0.58 },
  w: { s: [L(0, 0.62, 0.2, 0), L(0.2, 0, 0.42, 0.5), L(0.42, 0.5, 0.64, 0), L(0.64, 0, 0.84, 0.62)], w: 0.84 },
  x: { s: [L(0, 0.62, 0.56, 0), L(0, 0, 0.56, 0.62)], w: 0.56 },
  y: { s: [L(0, 0.62, 0.31, 0), L(0.62, 0.62, 0.16, -0.28)], w: 0.62 },
  z: { s: [L(0, 0.62, 0.56, 0.62), L(0.56, 0.62, 0, 0), L(0, 0, 0.56, 0)], w: 0.56 },
  // figures
  0: { s: [L(0, 0.3, 0, 0.7), L(0.6, 0.3, 0.6, 0.7), A(0.3, 0.7, 0.3, 0, P), A(0.3, 0.3, 0.3, P, P)], w: 0.6 },
  1: { s: [L(0.24, 0, 0.24, 1), L(0.24, 1, 0, 0.8)], w: 0.24 },
  2: { s: [A(0.3, 0.7, 0.3, -0.55, P + 0.55), L(0.556, 0.543, 0, 0), L(0, 0, 0.62, 0)], w: 0.62 },
  3: { s: [A(0.29, 0.75, 0.25, -P / 2, 4.17), A(0.29, 0.26, 0.26, -2.6, 4.17)], w: 0.55 },
  4: { s: [L(0.48, 0, 0.48, 1), L(0.48, 1, 0, 0.32), L(0, 0.32, 0.66, 0.32)], w: 0.66 },
  5: { s: [L(0.56, 1, 0.08, 1), L(0.08, 1, 0.04, 0.58), A(0.28, 0.33, 0.33, -2.6, 5)], w: 0.61 },
  6: { s: [O(0.3, 0.3, 0.3), A(0.66, 0.36, 0.66, 1.9, P - 1.9)], w: 0.6 },
  7: { s: [L(0, 1, 0.6, 1), L(0.6, 1, 0.18, 0)], w: 0.6 },
  8: { s: [O(0.29, 0.76, 0.24), O(0.29, 0.27, 0.27)], w: 0.56 },
  9: { s: [O(0.3, 0.7, 0.3), A(-0.06, 0.64, 0.66, -1.24, 1.24)], w: 0.6 },
  '-': { s: [L(0, 0.4, 0.34, 0.4)], w: 0.34 },
}

// Codes: 0 space, 1-26 A-Z, 27-52 a-z, 53-62 0-9, 63 hyphen (register.tsx encodes the same)
export const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-'

const r5 = x => Math.round(x * 100000) / 100000
const spans = []
const prims = []
const glyphs = []
let most = 0
for (const ch of CHARS) {
  const g = G[ch]
  if (!g) throw new Error(`no glyph for ${ch}`)
  const first = prims.length
  for (const s of g.s) {
    if (s[0] === 'L') {
      prims.push([s[1], s[2], s[3], s[4]])
    } else {
      const key = `${r5(s[4])},${r5(s[5])}`
      let k = spans.indexOf(key)
      if (k < 0) k = spans.push(key) - 1
      prims.push([s[1], s[2], s[3], 100 + k])
    }
  }
  most = Math.max(most, g.s.length)
  glyphs.push([first, g.s.length, r5(g.adv ?? g.w + GAP), g.w])
}
const row = a => `[${a.map(r5).join(', ')}]`
const out = [
  '// FONT BEGIN (tools/gen-font.mjs)',
  `// ${CHARS.length} glyphs: first stroke, strokes (${most} at most), advance, width`,
  `const GLYPH = table([${glyphs.map(row).join(', ')}])`,
  '// strokes: a segment x0, y0, x1, y1, or an arc: centre x, y, radius, 100 + its span',
  `const PRIM = table([${prims.map(row).join(', ')}])`,
  '// each arc span: the start angle and the span, counterclockwise',
  `const ARC_SPAN = table([${spans.map(k => `[${k}]`).join(', ')}])`,
  `const MAXP = ${most}`,
  '// FONT END',
].join('\n')

const path = new URL('../hooks/moebius-shader.ts', import.meta.url)
const src = readFileSync(path, 'utf8')
const a = src.indexOf('// FONT BEGIN')
const b = src.indexOf('// FONT END')
if (a < 0 || b < 0) throw new Error('FONT markers missing')
writeFileSync(path, src.slice(0, a) + out + src.slice(b + '// FONT END'.length))
// the same face for the WebGL preview (tools/moebius-preview.html)
const prev = new URL('./moebius-preview.html', import.meta.url)
const html = readFileSync(prev, 'utf8')
const c = html.indexOf('// FONT BEGIN')
const d = html.indexOf('// FONT END')
if (c < 0 || d < 0) throw new Error('FONT markers missing in the preview')
const data = `// FONT BEGIN (tools/gen-font.mjs)\nconst FONT_DATA = ${JSON.stringify({ chars: CHARS, glyphs, prims, spans: spans.map(k => k.split(',').map(Number)) })}\n// FONT END`
writeFileSync(prev, html.slice(0, c) + data + html.slice(d + '// FONT END'.length))
console.log(`${CHARS.length} glyphs, ${prims.length} strokes, ${spans.length} arc spans, ${most} strokes at most`)
