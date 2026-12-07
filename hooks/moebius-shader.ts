// Moebius: a one-sided band laid out as an infinity sign (Bernoulli's lemniscate),
// with a half-twist that travels round it, behind the Claude desktop app.
// Passes: `state` keeps the clocks, the camera and the click pulse; `geo` lays the
// band's 257 cross-sections (both edges and the normal) for this frame; `band`
// rasterises the 128 segments as triangles into a buffer, bottom strand first and
// the strand that crosses over last, each with its soft shadow; the picture lays a
// background (Cassini ovals, the lemniscate's own family) under the band.
// Copy in WebGL for the renders: tools/moebius-preview.html (keep the look in phase).
import {
  PI, abs, atan, buffer, clamp, cos, dot, dt, dx, dy, exp, first, floor, fract, fwidth, length, log, max, min, mix, mod,
  normalize, picture, pointers, pow, scene, shader, shapes, sin, size, smoothstep, sqrt, step, table, tanh, time, values,
  vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer, Pixel, Spot, vec2 as V2, vec3 as V3, vec4 as V4 } from 'claude-code/shader'

const v = values({
  // Switches: +1 context gauge, +2 pointer light, +4 shadows (quality high), +8 light
  // forced, +16 dark forced, +32 text and cat on the band,
  // +64 text debug panel
  flags: [0, 127],
  // Fixed choices in one value: deform (0 none, 1 lobe, 2 swell, 3 fold) + 4 x camera
  // (0 pendulum, 1 drift) + 8 x background (0 plain, 1 mist, 2 Cassini, 3 dust)
  // + 32 x texture (0 bands, 1 film, 2 engraving) + 96 x size (0 large, 1 medium)
  look: [0, 191],
  // Palettes: night (0 Nacre, 1 Copper, 2 Prism) + 3 x day (0 Porcelain, 1 Linen, 2 Opaline)
  pal: [0, 8],
  presence: [0.3, 1], // how much of the band shows over its ground
  speed: [0, 3],      // 0 slow, 1 normal, 2 fast, 3 held
  fill: [0, 1.3],     // context against the relaunch threshold (1 = one loop)
  cold: [0, 1],       // cold cache
  // Claude at work: 0 idle, 1 thinking or calling tools, 0.55 writing, 2 for a
  // moment at each tool call (a pulse runs round the band)
  mind: [0, 2],
})

const N = 256          // segments round the loop
const TOP = 40         // the segments either side of the crossing that pass over
const T0 = PI / 2      // the seam: the crossing, away from the text and the cat
const LIFT = 0.24      // the strands' height at the crossing
const WID = 0.13       // half the band's width
const RT = 0.72        // twist concentration (0: spread evenly)
const LENGTH = 5.34359 // the spine's length (tools/gen-tables.mjs)
const U_TEXT = 0.36238 // the top of the left lobe
const U_CAT = 0.86238  // the top of the right lobe
const CAP = 1.2 * WID  // the glyphs' cap height on the band
const FOV = 3.732      // 1 / tan(15 deg)

// t - T0 at u: the arc length, so the texture keeps its pace; three harmonics fit
// the undeformed spine to 0.0001 (tools/gen-tables.mjs prints the exact table)

// The palettes' own band colours: albedo, glow, warm glow, ground low, ground high
// (hooks/palettes.js, ribbon), five rows each: Nacre, Copper, Prism, Porcelain, Linen, Opaline
const PAL = table([
  [0.902, 0.871, 0.82], [0.361, 0.784, 0.839], [0.933, 0.549, 0.361], [0.02, 0.027, 0.051], [0.059, 0.078, 0.133],
  [0.918, 0.863, 0.804], [0.478, 0.776, 0.812], [0.925, 0.576, 0.38], [0.031, 0.027, 0.043], [0.09, 0.075, 0.114],
  [0.894, 0.871, 0.941], [0.706, 0.612, 1.0], [1.0, 0.604, 0.753], [0.024, 0.024, 0.063], [0.071, 0.067, 0.188],
  [0.984, 0.973, 0.949], [0.114, 0.373, 0.525], [0.71, 0.349, 0.184], [0.953, 0.937, 0.906], [0.89, 0.867, 0.82],
  [0.965, 0.941, 0.902], [0.165, 0.435, 0.525], [0.635, 0.29, 0.133], [0.925, 0.902, 0.863], [0.863, 0.827, 0.769],
  [0.973, 0.973, 0.988], [0.353, 0.247, 0.69], [0.753, 0.376, 0.494], [0.933, 0.941, 0.961], [0.863, 0.875, 0.914],
])

// The lettering: a bold geometric face (round bowls, a pointed M, an even weight;
// cap height 1, every stroke 0.074 from its centre line). The text, MoebiuS unless
// set, comes in the still picture as a row of coloured cells (register.tsx): magenta,
// five greys (levels 0 to 4, read back as the app hands the picture over: its colour
// curve is not assumed), the length, then one code per character, 5 levels of red,
// green and blue each.
// FONT BEGIN (tools/gen-font.mjs)
// 93 glyphs: first stroke, strokes (6 at most), advance, mark (gen-font.mjs, markOf); the width is the advance - 0.18
const GLYPH = table([[0, 0, 35, 0], [0, 3, 94, 0], [3, 6, 83, 0], [9, 1, 105, 0], [10, 4, 93, 0], [14, 4, 74, 0], [18, 3, 74, 0], [21, 2, 118, 0], [23, 3, 88, 0], [26, 1, 18, 0], [27, 2, 68, 0], [29, 3, 84, 0], [32, 2, 70, 0], [34, 4, 104, 0], [38, 3, 88, 0], [41, 1, 118, 0], [42, 4, 82, 0], [46, 2, 118, 0], [48, 5, 84, 0], [53, 2, 69, 0], [55, 2, 90, 0], [57, 3, 88, 0], [60, 2, 94, 0], [62, 4, 128, 0], [66, 2, 88, 0], [68, 3, 90, 0], [71, 3, 86, 0], [74, 2, 80, 0], [76, 2, 80, 0], [78, 1, 73, 0], [79, 2, 80, 0], [81, 2, 80, 0], [83, 3, 80, 0], [86, 3, 80, 0], [89, 3, 80, 0], [92, 2, 18, 0], [94, 3, 54, 0], [97, 3, 74, 0], [100, 1, 18, 0], [101, 5, 102, 0], [106, 3, 80, 0], [109, 1, 80, 0], [110, 2, 80, 0], [112, 2, 80, 0], [114, 2, 62, 0], [116, 2, 50, 0], [118, 3, 60, 0], [121, 3, 80, 0], [124, 2, 76, 0], [126, 4, 102, 0], [130, 2, 74, 0], [132, 2, 80, 0], [134, 3, 74, 0], [137, 4, 78, 0], [141, 2, 42, 0], [143, 3, 80, 0], [146, 2, 73, 0], [148, 3, 84, 0], [151, 3, 79, 0], [154, 2, 78, 0], [156, 2, 78, 0], [158, 2, 74, 0], [160, 2, 78, 0], [162, 1, 52, 0], [163, 1, 78, 0], [164, 1, 18, 0], [165, 1, 22, 0], [166, 2, 18, 0], [168, 3, 72, 0], [171, 1, 18, 0], [172, 2, 18, 0], [174, 1, 48, 0], [175, 1, 48, 0], [176, 1, 68, 0], [177, 2, 68, 0], [81, 2, 80, 321], [81, 2, 80, 322], [81, 2, 80, 323], [81, 2, 80, 324], [74, 2, 80, 322], [74, 2, 80, 323], [78, 1, 73, 293], [179, 1, 38, 99], [180, 1, 38, 100], [109, 1, 80, 323], [121, 3, 80, 322], [121, 3, 80, 323], [121, 3, 80, 324], [14, 4, 74, 297], [14, 4, 74, 298], [14, 4, 74, 299], [0, 3, 94, 394], [9, 1, 105, 461]])
// strokes: a segment x0, y0, x1, y1, or an arc: centre x, y, radius, 100 + its span
const PRIM = table([[0, 0, 38, 100], [38, 100, 76, 0], [16, 36, 60, 36], [0, 0, 0, 100], [0, 100, 36, 100], [36, 75, 25, 100], [0, 50, 40, 50], [0, 0, 40, 0], [40, 25, 25, 100], [50, 50, 50, 101], [0, 0, 0, 100], [0, 100, 25, 100], [0, 0, 25, 0], [25, 50, 50, 100], [0, 0, 0, 100], [0, 100, 56, 100], [0, 50, 48, 50], [0, 0, 56, 0], [0, 0, 0, 100], [0, 100, 56, 100], [0, 50, 48, 50], [50, 50, 50, 102], [56, 50, 100, 50], [0, 0, 0, 100], [70, 0, 70, 100], [0, 50, 70, 50], [0, 0, 0, 100], [50, 100, 50, 25], [25, 25, 25, 103], [0, 0, 0, 100], [62, 100, 0, 36], [20, 56, 66, 0], [0, 100, 0, 0], [0, 0, 52, 0], [2, 0, 13, 100], [13, 100, 44, 4], [44, 4, 75, 100], [75, 100, 86, 0], [0, 0, 0, 100], [0, 100, 70, 0], [70, 0, 70, 100], [50, 50, 50, 104], [0, 0, 0, 100], [0, 100, 36, 100], [0, 45, 36, 45], [36, 73, 28, 100], [50, 50, 50, 104], [62, 30, 98, -6], [0, 0, 0, 100], [0, 100, 36, 100], [0, 45, 36, 45], [36, 73, 28, 100], [30, 45, 66, 0], [26, 75, 24, 105], [26, 26, 26, 106], [0, 100, 72, 100], [36, 100, 36, 0], [0, 100, 0, 35], [35, 35, 35, 103], [70, 35, 70, 100], [0, 100, 38, 0], [38, 0, 76, 100], [0, 100, 26, 0], [26, 0, 55, 82], [55, 82, 84, 0], [84, 0, 110, 100], [0, 100, 70, 0], [0, 0, 70, 100], [0, 100, 36, 50], [72, 100, 36, 50], [36, 50, 36, 0], [0, 100, 68, 100], [68, 100, 0, 0], [0, 0, 68, 0], [31, 31, 31, 104], [62, 0, 62, 62], [0, 0, 0, 100], [31, 31, 31, 104], [31, 31, 31, 107], [31, 31, 31, 104], [62, 0, 62, 100], [31, 31, 31, 108], [0, 31, 62, 31], [16, 0, 16, 78], [40, 78, 24, 109], [0, 62, 42, 62], [31, 31, 31, 104], [62, 62, 62, 0], [36, 0, 26, 103], [0, 0, 0, 100], [31, 31, 31, 110], [62, 31, 62, 0], [0, 0, 0, 62], [0, 84, 0, 84], [36, 62, 36, 0], [14, 0, 22, 103], [36, 84, 36, 84], [0, 0, 0, 100], [52, 62, 0, 24], [18, 38, 56, 0], [0, 0, 0, 100], [0, 0, 0, 62], [21, 41, 21, 110], [42, 41, 42, 0], [63, 41, 21, 110], [84, 41, 84, 0], [0, 0, 0, 62], [31, 31, 31, 110], [62, 31, 62, 0], [31, 31, 31, 104], [0, 62, 0, -28], [31, 31, 31, 104], [31, 31, 31, 104], [62, 62, 62, -28], [0, 0, 0, 62], [31, 31, 31, 111], [16, 46, 15, 105], [16, 16, 16, 106], [16, 86, 16, 20], [36, 20, 20, 112], [0, 62, 42, 62], [0, 62, 0, 31], [31, 31, 31, 103], [62, 62, 62, 0], [0, 62, 29, 0], [29, 0, 58, 62], [0, 62, 20, 0], [20, 0, 42, 50], [42, 50, 64, 0], [64, 0, 84, 62], [0, 62, 56, 0], [0, 0, 56, 62], [0, 62, 31, 0], [62, 62, 16, -28], [0, 62, 56, 62], [56, 62, 0, 0], [0, 0, 56, 0], [0, 30, 0, 70], [60, 30, 60, 70], [30, 70, 30, 110], [30, 30, 30, 103], [24, 0, 24, 100], [24, 100, 0, 80], [30, 70, 30, 113], [56, 54, 0, 0], [0, 0, 62, 0], [29, 75, 25, 114], [29, 26, 26, 115], [48, 0, 48, 100], [48, 100, 0, 32], [0, 32, 66, 32], [56, 100, 8, 100], [8, 100, 4, 58], [28, 33, 33, 116], [30, 30, 30, 104], [66, 36, 66, 117], [0, 100, 60, 100], [60, 100, 18, 0], [29, 76, 24, 104], [29, 27, 27, 104], [30, 70, 30, 104], [-6, 64, 66, 118], [0, 40, 34, 40], [0, -12, 60, -12], [0, 0, 0, 0], [4, 0, -4, -16], [0, 100, 0, 30], [0, 0, 0, 0], [27, 73, 27, 119], [37, 48, 27, 30], [27, 0, 27, 0], [0, 100, 0, 78], [0, 44, 0, 44], [0, 0, 0, 0], [60, 45, 60, 120], [-30, 45, 60, 121], [0, -10, 50, 105], [0, 40, 50, 40], [25, 15, 25, 65], [9, 0, 9, 62], [9, 0, 9, 62]])
// each arc span: the start angle and the span, counterclockwise
const ARC_SPAN = table([[-157, 314], [75, 478], [75, 553], [314, 314], [0, 628], [40, 430], [-275, 432], [70, 488], [0, 565], [35, 279], [0, 314], [122, 192], [314, 157], [-55, 369], [-157, 417], [-260, 417], [-260, 500], [190, 124], [-124, 124], [-120, 400], [210, 208], [-104, 208]])
const MAXP = 6
// kerning: the previous code, this code, the shift x FS
const KERN = table([[13, 41, -4], [41, 31, -12], [31, 28, -4], [47, 19, 0]])
const NKERN = 4
const GAP = 0.18
const FS = 100 // every length and angle above is x FS
// FONT END
const TEXT_W = 0.074
const MAX_CHARS = 16
const TEXT_FIT = 7.4    // past this length (cap heights) the text is set smaller
const STRIP_X0 = 685    // the cells, in the still's viewBox (1600 x 900, sliced)
const CAL = 1           // the first grey cell; the length follows the last
const FIRST_CODE = 7
const STRIP_Y = 765
const CELL = 10
const DEFAULT_TEXT = table([13, 41, 31, 28, 35, 47, 19]) // MoebiuS
// The cat (usage-cadence's logo), 15 strokes, height 1 and 1.23 wide
const CAT = table([
  [0.212, 0.385, 0.308, 0.931], [0.308, 0.931, 0.418, 0.734], [1.018, 0.385, 0.923, 0.931], [0.923, 0.931, 0.812, 0.734],
  [0.302, 0.485, 0.562, 0.485], [0.669, 0.485, 0.929, 0.485],
  [0.488, 0.343, 0.743, 0.343], [0.743, 0.343, 0.615, 0.065], [0.615, 0.065, 0.488, 0.343],
  [0.034, 0.305, 0.425, 0.305], [0.114, 0.188, 0.472, 0.188], [0.226, 0.077, 0.515, 0.077],
  [0.806, 0.305, 1.197, 0.305], [0.758, 0.188, 1.117, 0.188], [0.715, 0.077, 1.005, 0.077],
])

const pick = (x: number, k: number) => mod(floor(floor(x + 0.5) / k), 2)
const part = (x: number, k: number, n: number) => mod(floor(floor(x + 0.5) / k), n)
const deform = () => part(v.look, 1, 4)
const drift = () => part(v.look, 4, 2)
const bgKind = () => part(v.look, 8, 4)
const texKind = () => part(v.look, 32, 3)
// large: the lobes reach out past the conversation's column; medium: the first size
const zoom = () => (part(v.look, 96, 2) > 0.5 ? 1 : 1.15)
const speedK = () => {
  const s = floor(v.speed + 0.5)
  return s > 2.5 ? 0 : s > 1.5 ? 1.6 : s > 0.5 ? 1 : 0.6
}
// The app's mode, read off a corner of the still picture (it follows the app), or forced
const lightK = () => max(pick(v.flags, 8), step(0.5, scene.sample(vec2(0.004, 0.004)).r)) * (1 - pick(v.flags, 16))
function pal(k: number): V3 {
  const night = part(v.pal, 1, 3)
  const day = part(v.pal, 3, 3)
  const l = lightK()
  return vec3(mix(vec3(PAL.at(night * 5 + k)), vec3(PAL.at((3 + day) * 5 + k)), l))
}
function film(x: number): V3 {
  return vec3(vec3(0.5) + vec3(cos(vec3(vec3(x, x + 0.33, x + 0.67) * (2 * PI)))) * 0.5)
}
function hash(x: number, y: number): number {
  const a = fract(x * 0.1031)
  const b = fract(y * 0.103)
  const c = fract(x * 0.0973 + y * 0.0817)
  const d = (a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33))
  return fract((a + b + d) * (c + d))
}
function vnoise(x: number, y: number, per: number): number {
  const ix = floor(x)
  const iy = floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const x0 = per > 0 ? mod(ix, per) : ix
  const x1 = per > 0 ? mod(ix + 1, per) : ix + 1
  return mix(mix(hash(x0, iy), hash(x1, iy), ux), mix(hash(x0, iy + 1), hash(x1, iy + 1), ux), uy)
}
function fbm(x: number, y: number, per: number): number {
  let f = 0
  let a = 0.5
  let q = per
  for (const o of [0, 1, 2, 3]) {
    f = f + a * vnoise(x * pow(2, o) + o * 7.3, y * pow(2, o) + o * 3.1, q)
    q = q * 2
    a = a * 0.5
  }
  return f
}
function cross(a: V3, b: V3): V3 {
  return vec3(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x)
}

// ---------- state: clocks, camera, click pulse ----------
// texel 0: twist phase, texture flow, camera phase; 1: camera position, yaw;
// 2: right, pitch; 3: up; 4: the pulse's start time
const state: Buffer = buffer({ size: [5, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const o = vec4(state.at(p.cell))
  const c0 = vec4(state.at(vec2(0, 0)))
  const work = clamp(v.mind, 0, 1)
  const sp = speedK()
  const clocks = vec4(c0.x + dt * sp * (0.26 + 0.6 * work), c0.y + dt * sp * (1 + 3 * work), c0.z + dt * sp, 0)
  // camera: a pendulum that keeps the infinity in view, or a slow drift
  const ph = (2 * PI * c0.z) / 24
  const psi = drift() > 0.5 ? 0.45 * sin(ph) + 0.18 * sin(3 * ph + 1) : 0.55 * sin(ph)
  const th = drift() > 0.5 ? 0.1 + 0.2 * sin(2 * ph) : 0.12 + 0.14 * sin(2 * ph + 0.7)
  const dist = drift() > 0.5 ? 3.3 * (1 + 0.12 * sin(2 * ph + 0.3)) : 3.3
  const pos = vec3(vec3(cos(th) * sin(psi), sin(th), cos(th) * cos(psi)) * (dist / zoom()))
  const f = vec3(normalize(vec3(-pos.x, -pos.y, -pos.z)))
  const r = vec3(normalize(vec3(-f.z, 0, f.x)))
  const u = cross(r, f)
  // the pulse: a press on the backdrop or over the app, or a tool call
  let start = o.x
  for (const ptr of pointers) {
    start = ptr.down > 0.5 && ptr.age === 0 ? time : start
  }
  start = v.mind > 1.5 && time - start > 1.2 ? time : start
  const pulse = vec4(first ? -100 : start, 0, 0, 0)
  return first && i < 0.5
    ? vec4(0, 0, 0, 0)
    : i < 0.5 ? clocks : i < 1.5 ? vec4(pos, psi) : i < 2.5 ? vec4(r, th) : i < 3.5 ? vec4(u, 0) : pulse
})

// ---------- geometry: 129 cross-sections ----------
function tOf(u: number): number {
  const w = 2 * PI * clamp(u, 0, 1)
  return T0 + w + 0.0929 * sin(2 * w) + 0.0036 * sin(4 * w) + 0.0003 * sin(6 * w)
}
// The spine, deformed with the camera: the lobe on the camera's side swells (1), the
// band swells and lifts as the view turns (2), or the lobes fold away (3)
function spine(t: number, psi: number, th: number, ph: number): V3 {
  const s = sin(t)
  const c = cos(t)
  const d = 1 + s * s
  const sp = sin(psi)
  const k = deform()
  const f = k > 0.5 && k < 1.5 ? 1 + 0.45 * sp * tanh((3 * c) / d) : 1
  const x = (c / d) * f
  const y = ((s * c) / d) * f
  const lift = k > 1.5 && k < 2.5 ? LIFT * (1 + 0.6 * sin(2 * psi)) : LIFT
  const fold = k > 2.5 ? 0.9 * x * abs(x) * sp : 0
  const sag = k > 2.5 ? 0.12 * x * x * sin(th * 4) : 0
  return vec3(x, y + sag, lift * s - fold)
}
function widthAt(t: number, ph: number): number {
  return deform() > 1.5 && deform() < 2.5 ? WID * (1 + 0.35 * sin(2 * t - ph * 6.28)) : WID
}
// A smooth staircase: the half-twist gathered near x = 0
function stair(x: number): number {
  const xw = x - 2 * PI * floor(x / (2 * PI) + 0.5)
  const h = 2 * atan((1 + RT) * sin(xw / 2), (1 - RT) * cos(xw / 2))
  return h + (x - xw)
}
const geo: Buffer = buffer({ size: [N + 1, 3], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const row = p.cell.y
  const c0 = vec4(state.at(vec2(0, 0)))
  const cam = vec4(state.at(vec2(1, 0)))
  const th = vec4(state.at(vec2(2, 0))).w
  const u = i / N
  const t = tOf(u)
  const e = 0.002
  const c = spine(t, cam.w, th, c0.x)
  const ta = vec3(normalize(vec3(spine(t + e, cam.w, th, c0.x) - spine(t - e, cam.w, th, c0.x))))
  const side = vec3(normalize(vec3(-ta.y, ta.x, 0)))
  const up = cross(ta, side)
  // the twist travels one loop in about 24 s
  const tc = T0 + 0.35 * PI + c0.x * 2 * PI / 6.24 + (deform() > 1.5 && deform() < 2.5 ? 1.5 * cam.w : 0)
  const phi = (PI * stair(t - tc)) / (2 * PI)
  const d = vec3(up * cos(phi) + side * sin(phi))
  const w = widthAt(t, c0.x)
  const n = vec3(normalize(cross(ta, d)))
  return row < 0.5 ? vec4(vec3(c - d * w), u) : row < 1.5 ? vec4(vec3(c + d * w), w) : vec4(n, 0)
})

// The decals' reading direction this frame: x 1 when u runs to the right on screen,
// y 1 when s runs up once x is applied (texel 0 the text, 1 the cat)
function onScreen(q: V3): V2 {
  const pos = vec4(state.at(vec2(1, 0))).xyz
  const r = vec4(state.at(vec2(2, 0))).xyz
  const up = vec4(state.at(vec2(3, 0))).xyz
  const f = vec3(normalize(vec3(-pos.x, -pos.y, -pos.z)))
  const d = vec3(q - pos)
  const depth = max(dot(d, f), 0.1)
  return vec2(dot(d, r) / depth, dot(d, up) / depth)
}
const DIR: Buffer = buffer({ size: [2, 1], float: 16, filter: 'nearest' }, p => {
  const uc = p.cell.x < 0.5 ? U_TEXT : U_CAT
  const i = floor(uc * N + 0.5)
  const a0 = vec4(geo.at(vec2(i - 3, 0))).xyz
  const a1 = vec4(geo.at(vec2(i - 3, 1))).xyz
  const b0 = vec4(geo.at(vec2(i + 3, 0))).xyz
  const b1 = vec4(geo.at(vec2(i + 3, 1))).xyz
  const c0 = vec4(geo.at(vec2(i, 0))).xyz
  const c1 = vec4(geo.at(vec2(i, 1))).xyz
  const t = vec2(onScreen(vec3((b0 + b1) * 0.5)) - onScreen(vec3((a0 + a1) * 0.5)))
  const c = vec2(onScreen(c1) - onScreen(c0))
  const sx = t.x >= 0 ? 1 : -1
  const sy = t.x * sx * c.y - t.y * sx * c.x >= 0 ? 1 : -1
  return vec4(sx, sy, 0, 1)
})

// ---------- the band ----------
// Segment of the j-th draw: from the bottom strand at the crossing (N / 2) outward,
// so the strand that passes over (near 0) comes last
function segOf(j: number): number {
  const m = N / 2
  const k = mod(j, 2) > 0.5 ? m + (j + 1) / 2 : m - j / 2
  return mod(k, N)
}
// two quads across the band (s -1 to 0, 0 to 1), two triangles each
const CORNER = table([[0, -1], [0, 0], [1, 0], [0, -1], [1, 0], [1, -1], [0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]])
const band = buffer({ filter: 'linear' })
// One corner of a segment, projected: the band (kind 0), or a shadow, wider and
// offset down and right (kind 1 on the ground, 2 cast by the top strand)
function place(seg: number, vertex: number, kind: number) {
  const shadow = kind > 0.5 ? 1 : 0
  const cr = vec2(CORNER.at(vertex))
  const idx = seg + cr.x
  const e0 = vec4(geo.at(vec2(idx, 0)))
  const e1 = vec4(geo.at(vec2(idx, 1)))
  const nn = vec4(geo.at(vec2(idx, 2)))
  const mid = vec3((e0.xyz + e1.xyz) * 0.5)
  const side = vec3(cr.y < 0 ? e0.xyz : e1.xyz)
  const edge = vec3(mix(mid, side, abs(cr.y) * (shadow > 0.5 ? 1.5 : 1)))
  const pos = vec4(state.at(vec2(1, 0))).xyz
  const r = vec4(state.at(vec2(2, 0))).xyz
  const up = vec4(state.at(vec2(3, 0))).xyz
  const f = vec3(normalize(vec3(-pos.x, -pos.y, -pos.z)))
  const q = vec3(edge - pos)
  const depth = max(dot(q, f), 0.1)
  const aspect = size.x / max(size.y, 1)
  const off = vec2(shadow > 0.5 ? vec2(0.022, -0.04) : vec2(0))
  const at = vec2(((dot(q, r) / depth) * FOV) / aspect + off.x, (dot(q, up) / depth) * FOV + off.y)
  return {
    at: vec4(at * depth, 0, depth),
    a: vec4(nn.xyz, e0.w + 2 * kind),
    b: vec4(edge, cr.y),
    hide: shadow > 0.5 && pick(v.flags, 4) < 0.5,
  }
}
function shade(s: Spot): V4 {
  const sh = smoothstep(1, 0.15, abs(s.b.w)) * mix(0.34, 0.16, lightK()) * (s.a.w > 3.5 ? 1.25 : 0.7)
  return vec4(0, 0, 0, sh)
}
// Drawn in order: the ground shadows, the band without the strand that crosses over,
// that strand's shadow on what lies under it, then the strand itself
const ground = shapes(
  { count: 12, instances: N, cover: 0.6, draw: 'triangles', into: band, blend: 'over', clear: true },
  (vertex, instance) => place(instance, vertex, 1),
  s => shade(s),
)
const lower = shapes(
  { count: 12, instances: N - TOP, cover: 0.6, draw: 'triangles', into: band, blend: 'over' },
  (vertex, instance) => place(segOf(instance), vertex, 0),
  s => paint(s),
)
const cast = shapes(
  { count: 12, instances: TOP, cover: 0.15, draw: 'triangles', into: band, blend: 'over' },
  (vertex, instance) => place(segOf(instance + N - TOP), vertex, 2),
  s => shade(s),
)
const upper = shapes(
  { count: 12, instances: TOP, cover: 0.15, draw: 'triangles', into: band, blend: 'over' },
  (vertex, instance) => place(segOf(instance + N - TOP), vertex, 0),
  s => paint(s),
)

// Glyph strokes
function sdSeg(p: V2, a: V2, b: V2): number {
  const pa = vec2(p - a)
  const ba = vec2(b - a)
  const h = clamp(dot(pa, ba) / max(dot(ba, ba), 0.000001), 0, 1)
  return length(vec2(pa - ba * h))
}
function sdArc(p: V2, a: V4): number {
  const sp = vec2(vec2(ARC_SPAN.at(a.w - 100)) / FS)
  const q = vec2(p - a.xy)
  const ang = atan(q.y, q.x)
  const into = mod(ang - sp.x, 2 * PI)
  const ring = abs(length(q) - a.z)
  const p0 = vec2(a.xy + vec2(cos(sp.x), sin(sp.x)) * a.z)
  const p1 = vec2(a.xy + vec2(cos(sp.x + sp.y), sin(sp.x + sp.y)) * a.z)
  return into <= sp.y ? ring : min(length(vec2(p - p0)), length(vec2(p - p1)))
}
function sdPrim(p: V2, a: V4): number {
  return a.w > 50 ? sdArc(p, vec4(a.xyz / FS, a.w)) : sdSeg(p, vec2(a.xy / FS), vec2(a.zw / FS))
}

// An accent the glyph does not store: kind 1 acute, 2 grave, 3 circumflex, 4
// diaeresis, 5 cedilla, + 8 over a capital, + 16 x its centre x 64 (gen-font.mjs)
function markDist(p: V2, mk: number): number {
  const kind = mod(mk, 8)
  const t = mod(mk, 16) > 7.5 ? 1 : 0.62
  const c = floor(mk / 16) / 64
  const a1 = vec2(kind < 1.5 ? vec2(c - 0.07, t + 0.14) : kind < 2.5 ? vec2(c - 0.09, t + 0.32) : kind < 3.5 ? vec2(c - 0.14, t + 0.14) : kind < 4.5 ? vec2(c - 0.12, t + 0.22) : vec2(c, 0))
  const b1 = vec2(kind < 1.5 ? vec2(c + 0.09, t + 0.32) : kind < 2.5 ? vec2(c + 0.07, t + 0.14) : kind < 3.5 ? vec2(c, t + 0.3) : kind < 4.5 ? vec2(c - 0.12, t + 0.22) : vec2(c - 0.07, -0.2))
  const a2 = vec2(kind < 3.5 && kind > 2.5 ? vec2(c, t + 0.3) : kind < 4.5 && kind > 3.5 ? vec2(c + 0.12, t + 0.22) : a1)
  const b2 = vec2(kind < 3.5 && kind > 2.5 ? vec2(c + 0.14, t + 0.14) : kind < 4.5 && kind > 3.5 ? vec2(c + 0.12, t + 0.22) : b1)
  return kind > 0.5 ? min(sdSeg(p, a1, b1), sdSeg(p, a2, b2)) : 100
}

// The text, read off the still picture's cells: texels 0-15 one character each
// (its code, its origin), 16 the whole (a hash, the width, the length), 17 the
// frames left to lay the lettering again (it is laid again when the text changes)
function cellUV(k: number, flip: number): V2 {
  const sc = max(size.x / 1600, size.y / 900)
  const ux = 0.5 + ((STRIP_X0 + CELL * (k + 0.5) - 800) * sc) / max(size.x, 1)
  const uy = 0.5 + ((STRIP_Y - 450) * sc) / max(size.y, 1)
  return vec2(ux, flip > 0.5 ? 1 - uy : uy)
}
// a cell's code, each channel set against the thresholds between the greys as read
function cellCode(k: number, flip: number, t0: V3, t1: V3, t2: V3, t3: V3): number {
  const c = vec3(vec4(scene.sample(cellUV(k, flip))).rgb)
  const l = vec3(vec3(step(t0, c)) + vec3(step(t1, c)) + vec3(step(t2, c)) + vec3(step(t3, c)))
  return l.x + 5 * l.y + 25 * l.z
}
function grey(k: number, flip: number): V3 {
  return vec3(vec4(scene.sample(cellUV(CAL + k, flip))).rgb)
}
function magenta(c: V4): number {
  return step(0.7, c.r) * step(c.g, 0.3) * step(0.7, c.b)
}
const DEC: Buffer = buffer({ size: [MAX_CHARS + 2, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const okA = magenta(vec4(scene.sample(cellUV(0, 0))))
  const okB = magenta(vec4(scene.sample(cellUV(0, 1))))
  const ok = max(okA, okB)
  const flip = okA > 0.5 ? 0 : 1
  const g0 = grey(0, flip)
  const g1 = grey(1, flip)
  const g2 = grey(2, flip)
  const g3 = grey(3, flip)
  const g4 = grey(4, flip)
  const t0 = vec3((g0 + g1) * 0.5)
  const t1 = vec3((g1 + g2) * 0.5)
  const t2 = vec3((g2 + g3) * 0.5)
  const t3 = vec3((g3 + g4) * 0.5)
  const len = ok > 0.5 ? clamp(cellCode(CAL + 5, flip, t0, t1, t2, t3), 1, MAX_CHARS) : 7
  let x = 0
  let mine = vec2(-1, 0)
  let hash = len * 131
  let width = 0
  let before = -1
  for (let k = 0; k < MAX_CHARS; k++) {
    const code = k < len ? (ok > 0.5 ? cellCode(k + FIRST_CODE, flip, t0, t1, t2, t3) : DEFAULT_TEXT.at(min(k, 6))) : -1
    const g = vec4(GLYPH.at(max(code, 0)))
    let kern = 0
    for (let j = 0; j < NKERN; j++) {
      const kp = vec3(KERN.at(j))
      kern = abs(kp.x - before) < 0.5 && abs(kp.y - code) < 0.5 ? kp.z / FS : kern
    }
    x = k < len ? x + kern : x
    before = code
    mine = k === i ? vec2(code, x) : mine
    hash = hash + (code + 2) * (k * 37 + 11)
    width = k < len ? x + g.z / FS - GAP : width
    x = k < len ? x + g.z / FS : x
  }
  const prev = vec4(DEC.at(vec2(MAX_CHARS + 1, 0)))
  const fresh = first || abs(prev.y - hash) > 0.5 ? 3 : max(prev.x - 1, 0)
  return i < MAX_CHARS - 0.5
    ? vec4(mine, 0, 1)
    : i < MAX_CHARS + 0.5 ? vec4(hash, width, len, 1) : vec4(fresh, hash, ok + 2 * flip, 1)
})
// Text debug (flags +64): a panel on the left, top to bottom: the still picture as the
// shader gets it, with where it looks for the cells (red; green: the same upside down);
// the cells magnified (viewBox x 680-920, y 750-780) with the points it reads; each
// cell's colour as read, then its red, green and blue as bars ruled in quarters. The
// frame is green when the magenta cell is found, red when not.
// Laid in a small buffer of its own (q: x 0-1, y 0-0.9 in panel widths), so the
// picture only reads it.
function debugPanel(q: V2): V4 {
  const st = vec4(DEC.at(vec2(MAX_CHARS + 1, 0)))
  const flip = step(1.5, st.z)
  const ok = mod(st.z, 2)
  const sc = max(size.x / 1600, size.y / 900)
  const inP = step(-0.01, q.x) * step(q.x, 1.01) * step(-0.01, q.y) * step(q.y, 0.91)
  const frame = inP * (1 - step(0, q.x) * step(q.x, 1) * step(0, q.y) * step(q.y, 0.9))
  // the whole picture, with the two places it may hold the cells
  const inC = step(q.y, 0.5625)
  const tu = vec2(q.x, q.y / 0.5625)
  const vx = 800 + ((tu.x - 0.5) * size.x) / sc
  const vy0 = 450 + ((tu.y - 0.5) * size.y) / sc
  const vy1 = 450 + ((0.5 - tu.y) * size.y) / sc
  const outer = step(675, vx) * step(vx, 925)
  const ring0 = outer * step(abs(vy0 - 765), 20) * (1 - step(680, vx) * step(vx, 920) * step(abs(vy0 - 765), 15))
  const ring1 = outer * step(abs(vy1 - 765), 20) * (1 - step(680, vx) * step(vx, 920) * step(abs(vy1 - 765), 15))
  // the cells magnified
  const inA = step(0.6, q.y) * step(q.y, 0.72)
  const vb = vec2(680 + q.x * 240, 750 + ((q.y - 0.6) / 0.12) * 30)
  const ua = vec2(0.5 + ((vb.x - 800) * sc) / max(size.x, 1), 0.5 + ((vb.y - 450) * sc) / max(size.y, 1))
  const dot0 = vec2(mod(vb.x - 685, 10) - 5, vb.y - 765)
  const mark = step(685, vb.x) * step(vb.x, 915) * step(abs(length(dot0) - 1.5), 0.5)
  // each cell as read
  const k = floor(q.x * 23)
  const sub = fract(q.x * 23)
  const h = (0.9 - q.y) / 0.12
  const suv = vec2(inC > 0.5 ? tu : inA > 0.5 ? vec2(ua.x, flip > 0.5 ? 1 - ua.y : ua.y) : cellUV(k, flip))
  const c = vec3(vec4(scene.sample(suv)).rgb)
  const j = floor(sub * 4)
  const val = j < 1.5 ? c.r : j < 2.5 ? c.g : c.b
  const hue = vec3(j < 1.5 ? vec3(1, 0.2, 0.2) : j < 2.5 ? vec3(0.2, 1, 0.2) : vec3(0.3, 0.4, 1))
  const rule = step(abs(fract(h * 4 + 0.5) - 0.5), 0.03)
  // the swatch: the colour read, and under it the code the decoding gave, painted back
  const dk = vec4(DEC.at(vec2(clamp(k - FIRST_CODE, 0, MAX_CHARS - 1), 0))).x
  const code = k > FIRST_CODE - 0.5 ? dk : k > FIRST_CODE - 1.5 ? vec4(DEC.at(vec2(MAX_CHARS, 0))).z : -1
  const back = vec3(vec3(mod(code, 5), mod(floor(code / 5), 5), floor(code / 25)) / 4)
  const sw = vec3(code > -0.5 && h < 0.5 ? back : c)
  const bars = vec3(j < 0.5 ? sw : vec3(mix(vec3(vec3(0.12) + vec3(rule * 0.25)), hue, step(h, val))))
  const inB = step(0.78, q.y)
  let col = vec3(inC > 0.5 ? vec3(mix(c, vec3(1, 0, 0), ring0)) : inA > 0.5 ? vec3(mix(c, vec3(0.5), mark)) : inB > 0.5 ? bars : vec3(0.06))
  col = vec3(inC > 0.5 ? vec3(mix(col, vec3(0, 1, 0), ring1)) : col)
  // over the top of the picture, the lettering as laid in its atlas (ink on paper)
  const atl = TEXT_ATLAS.sample(vec2(tu.x, tu.y / 0.4)).r / 4
  const inkA = smoothstep(TEXT_W + 0.02, TEXT_W - 0.02, atl)
  col = vec3(inC > 0.5 && tu.y < 0.4 ? vec3(mix(vec3(0.95), vec3(0.1), inkA)) : col)
  col = vec3(frame > 0.5 ? vec3(1 - ok, ok, 0) : col)
  return vec4(col, inP)
}
const DBG: Buffer = buffer({ size: [256, 236], filter: 'linear' }, p =>
  pick(v.flags, 64) > 0.5 ? debugPanel(vec2(p.uv.x * 1.02 - 0.01, p.uv.y * 0.93 - 0.01)) : vec4(0))
function catDist(p: V2): number {
  let d = 100
  for (let k = 0; k < 15; k++) {
    const sg = vec4(CAT.at(k))
    d = min(d, sdSeg(p, sg.xy, sg.zw))
  }
  return d
}

// The text's distance field over x -0.1 to its width + 0.1 and y -0.38 to 1.38
// (distance x 4, 8 bits), laid again for a few frames when the text changes
const TEXT_ATLAS: Buffer = buffer({ size: [640, 160], filter: 'linear' }, p => {
  const whole = vec4(DEC.at(vec2(MAX_CHARS, 0)))
  const fresh = vec4(DEC.at(vec2(MAX_CHARS + 1, 0))).x
  const q = vec2(-0.1 + p.uv.x * (whole.y + 0.2), -0.38 + p.uv.y * 1.76)
  let idx = 0
  for (let k = 0; k < MAX_CHARS; k++) {
    const c = vec4(DEC.at(vec2(k, 0)))
    idx = k < whole.z && c.y <= q.x ? k : idx
  }
  let d = 100
  for (const j of [-1, 0, 1]) {
    const k = idx + j
    const c = vec4(DEC.at(vec2(clamp(k, 0, MAX_CHARS - 1), 0)))
    const g = vec4(GLYPH.at(max(c.x, 0)))
    const live = k >= 0 && k < whole.z && c.x >= 0 && fresh > 0.5 ? 1 : 0
    for (let m = 0; m < MAXP; m++) {
      const pr = vec4(PRIM.at(g.x + min(m, g.y - 1)))
      d = live > 0.5 && m < g.y ? min(d, sdPrim(vec2(q.x - c.y, q.y), pr)) : d
    }
    d = live > 0.5 ? min(d, markDist(vec2(q.x - c.y, q.y), g.w)) : d
  }
  return fresh > 0.5 ? vec4(clamp(d * 4, 0, 1), 0, 0, 1) : vec4(TEXT_ATLAS.at(p.cell))
})
// The cat, every frame, over x -0.1 to 1.6 and y -0.3 to 1.6: r its strokes, g its
// shadow on the band, b the Zs it sleeps under (distances x 4, 8 bits)
function rot(p: V2, c: V2, a: number): V2 {
  const q = vec2(p - c)
  return vec2(c + vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)))
}
// a keyframed pulse: 0 outside [a, d], 1 at b, back to 0 at c
function key(t: number, a: number, b: number, c: number): number {
  return t < b ? clamp((t - a) / max(b - a, 0.0001), 0, 1) : clamp((c - t) / max(c - b, 0.0001), 0, 1)
}
function zee(p: V2, o: V2, z: number): number {
  const a = vec2(o + vec2(0, z))
  const b = vec2(o + vec2(z, z))
  return min(min(sdSeg(p, a, b), sdSeg(p, b, o)), sdSeg(p, o, vec2(o + vec2(z, 0))))
}
const CAT_ATLAS = buffer({ size: [170, 190], filter: 'linear' }, p => {
  const q0 = vec2(-0.1 + p.uv.x * 1.7, -0.3 + p.uv.y * 1.9)
  const asleep = v.cold > 0.5 ? 1 : 0
  // awake: bobbing (1.6 s), the left ear flicks now and then (4.6 s), the whiskers twitch (2.6 s)
  const ph = mod(time, 1.6) / 1.6
  const bob = (0.5 - 0.5 * cos(ph * 2 * PI)) * 0.157 * (1 - asleep)
  const te = mod(time, 4.6) / 4.6
  const flick = (key(te, 0.84, 0.87, 0.9) + 0.6 * key(te, 0.9, 0.93, 1)) * (1 - asleep)
  const tw = key(mod(time, 2.6) / 2.6, 0.45, 0.5, 0.55) * (1 - asleep)
  // asleep: it breathes (3.6 s), standing on its chin
  const br = 1 + 0.05 * (0.5 - 0.5 * cos((mod(time, 3.6) / 3.6) * 2 * PI)) * asleep
  const q = vec2(q0.x, q0.y / br - bob)
  let d = 100
  for (let k = 0; k < 15; k++) {
    const sg = vec4(CAT.at(k))
    const ear = k < 1.5 ? 1 : 0
    const wl = k > 8.5 && k < 11.5 ? 1 : 0
    const wr = k > 11.5 ? 1 : 0
    const pe = rot(q, vec2(0.315, 0.385), -0.157 * flick * ear)
    const pw = rot(pe, vec2(0.462, 0.191), 0.07 * tw * wl)
    const pr = rot(pw, vec2(0.769, 0.191), -0.07 * tw * wr)
    d = min(d, sdSeg(pr, sg.xy, sg.zw))
  }
  // its shadow on the band, squeezed as it rises
  const rx = 0.372 - 0.086 * (bob / 0.157)
  const sh = clamp(1 - length(vec2((q0.x - 0.615) / rx, (q0.y + 0.107) / 0.057)), 0, 1) * 0.4 * (1 - asleep)
  // three Zs rise over its right ear and fade, one after the other
  let zd = 100
  for (const k of [0, 1, 2]) {
    const tz = mod(time - k * 1.2, 3.6) / 3.6
    const fade = clamp(min(tz / 0.2, (1 - tz) / 0.3), 0, 1)
    const z = 0.16 + k * 0.03
    const o = vec2(1.05 + k * 0.13, 0.75 + k * 0.23 + (tz - 0.5) * 0.17)
    zd = min(zd, zee(q0, o, z) + (1 - fade) * 0.2)
  }
  return vec4(clamp(d * 4, 0, 1), sh, clamp((zd + (1 - asleep) * 0.3) * 4, 0, 1), 1)
})

function paint(s: Spot): V4 {
  const code = s.a.w
  const sv = s.b.w
  const lt = lightK()
  const u = code
  const pos = vec4(state.at(vec2(1, 0))).xyz
  const r = vec4(state.at(vec2(2, 0))).xyz
  const up = vec4(state.at(vec2(3, 0))).xyz
  const clocks = vec4(state.at(vec2(0, 0)))
  const fw = vec3(normalize(vec3(-pos.x, -pos.y, -pos.z)))
  let nrm = vec3(normalize(s.a.xyz))
  const V = vec3(normalize(vec3(pos - s.b.xyz)))
  const fs = dot(nrm, V) >= 0 ? 1 : -1
  nrm = vec3(nrm * fs)
  // the one side: front at u, back at u + 1 (one loop flips the band)
  const u2 = fs > 0 ? u : u + 1
  const s2 = sv * fs
  let alb = pal(0)
  const acc = pal(1)
  const warm = pal(2)
  const tk = texKind()
  const flow = clocks.y * 0.035
  const bands = 0.5 + 0.5 * sin(2 * PI * (u2 * 9 - flow * 1.7) + s2 * 0.8)
  const nf = fbm(u2 * 10 - flow * 10, s2 * 1.3 + 4, 20)
  const fl = vec3(mix(film(dot(nrm, V) * 0.7 + nf * 0.8 + u2 * 0.5 - flow * 0.6), vec3(1), 0.4))
  const ne = nf
  const lines = 0.5 + 0.5 * sin(s2 * 64 + nf * 5 + u2 * 30)
  alb = vec3(tk < 0.5
    ? mix(alb, mix(warm, acc, 0.5 + 0.5 * sin(PI * u2)), smoothstep(0.25, 0.85, bands) * 0.55)
    : tk < 1.5
      ? mix(alb, vec3(fl * alb * 1.15), mix(0.5, 0.3, lt))
      : mix(vec3(alb * (0.78 + 0.22 * lines)), warm, 0.25 * smoothstep(0.55, 0.8, ne)))
  // light: a key light from the top left, the ground's reflection, a rim in the glow colour
  const lk = vec3(normalize(vec3(fw * -0.55 + up * 0.75 - r * 0.45)))
  const dif = max(dot(nrm, lk), 0) * 0.8 + 0.22
  const hv = vec3(normalize(vec3(lk + V)))
  const spec = pow(max(dot(nrm, hv), 0), 50) * 1.3
  const fres = pow(1 - abs(dot(nrm, V)), 3)
  const rf = vec3(vec3(nrm * (2 * dot(nrm, V))) - V)
  const env = vec3(mix(vec3(pal(4) * 1.4), mix(vec3(acc * 0.6), vec3(1), lt), smoothstep(-0.3, 0.8, dot(rf, up))))
  let col = vec3(alb * dif * mix(vec3(1, 0.96, 0.9), vec3(1, 0.985, 0.96), lt))
  col = vec3(col + env * 0.18 + vec3(spec * mix(0.9, 0.35, lt)) + acc * (fres * mix(0.7, 0.35, lt)))
  col = vec3(col * (1 - 0.18 * smoothstep(0.75, 1, abs(sv))))
  const think = clamp(v.mind, 0, 1)
  col = vec3(col + mix(vec3(mix(acc, vec3(1), 0.6) * 0.35), vec3(acc * 0.25), lt) * (smoothstep(0.9, 1, abs(sv)) * (1 + 2 * think)))

  // text and cat: glyphs turned so they never read mirrored nor upside down
  const oT = vec4(DIR.at(vec2(0, 0)))
  const oC = vec4(DIR.at(vec2(1, 0)))
  const dt0 = u - U_TEXT - floor(u - U_TEXT + 0.5)
  const dc0 = u - U_CAT - floor(u - U_CAT + 0.5)
  // the text, centred on the lobe's top, set smaller when long
  const tw = max(vec4(DEC.at(vec2(MAX_CHARS, 0))).y, 0.1)
  const tcap = CAP * min(1, TEXT_FIT / tw)
  const th = tw * 0.5
  const pt = vec2((dt0 * LENGTH * oT.x) / tcap + th, (sv * oT.y * WID) / tcap + 0.5)
  const pc = vec2((dc0 * LENGTH * oC.x) / CAP + 0.615, (sv * oC.y * WID) / CAP + 0.5)
  const aaT = min(max(fwidth(pt.x), fwidth(pt.y)), 0.2) * 0.8 + 0.004
  const aaC = min(max(fwidth(pc.x), fwidth(pc.y)), 0.2) * 0.8 + 0.004
  const inT = step(abs(pt.x - th), th + 0.09) * step(abs(pt.y - 0.5), 0.88)
  const inC = step(abs(pc.x - 0.75), 0.84) * step(abs(pc.y - 0.65), 0.94)
  const dT = TEXT_ATLAS.sample(vec2((pt.x + 0.1) / (tw + 0.2), (pt.y + 0.38) / 1.76)).r / 4
  const ca = vec4(CAT_ATLAS.sample(vec2((pc.x + 0.1) / 1.7, (pc.y + 0.3) / 1.9)))
  const dC = min(ca.r, ca.b) / 4
  const glyphT = smoothstep(TEXT_W + aaT, TEXT_W - aaT, dT) * inT
  const glyphC = smoothstep(0.04 + aaC, 0.04 - aaC, dC) * inC
  const boxT = smoothstep(th + 0.5, th + 0.1, abs(pt.x - th)) * smoothstep(1.0, 0.7, abs(pt.y - 0.5))
  const boxC = smoothstep(1.0, 0.75, abs(pc.x - 0.615)) * smoothstep(1.0, 0.7, abs(pc.y - 0.5))
  const decals = pick(v.flags, 32)
  const under = max(boxT, boxC) * decals
  const qx = u2 * 60 - clocks.y * 0.5
  const qy = s2 * 5
  const caus = pow(0.5 + 0.25 * (sin(qx + 2 * sin(qy + time)) + sin(qy * 1.7 - qx * 0.6 + time * 1.3)), 4)
  const tint = vec3(boxT > boxC ? acc : warm)
  col = vec3(mix(col, vec3(col * mix(0.7, 0.92, lt) + tint * (0.18 + 0.55 * caus)), under * 0.75))
  col = vec3(col * (1 - ca.g * inC * decals))
  const glyph = max(glyphT, glyphC) * decals
  const ink0 = vec3(mix(vec3(vec3(1, 0.99, 0.96) + vec3(glyphT > glyphC ? acc : warm) * 0.25), vec3(0.08, 0.1, 0.16), lt))
  const ink = vec3(mix(ink0, vec3(mix(vec3(0.62, 0.86, 1), vec3(0.16, 0.36, 0.58), lt)), (glyphC > glyphT ? 1 : 0) * step(0.5, v.cold)))
  col = vec3(mix(col, ink, glyph * 0.95))

  // context gauge: light runs once round the loop from the crossing; past the
  // threshold a second, warmer run starts over it and breathes
  const gauge = pick(v.flags, 1)
  const f1 = min(v.fill, 1)
  const lit = smoothstep(f1 + 0.004, f1 - 0.004, u)
  const head = exp(-pow((f1 - u) * 30, 2)) * step(u, f1 + 0.04) * step(v.fill, 1)
  const over = v.fill > 1 ? smoothstep(v.fill - 1 + 0.004, v.fill - 1 - 0.004, u) : 0
  const breathe = 0.7 + 0.3 * sin(time * 2.1)
  const alert = vec3(mix(warm, vec3(1, 0.3, 0.22), 0.55))
  const gk = mix(1, 0.6, lt) * (0.65 + 0.35 * (1 - abs(sv))) * gauge
  col = vec3(col * mix(1, mix(mix(0.58, 0.86, lt), 1, lit), gauge))
  col = vec3(col + acc * ((lit * 0.22 + head * 1.3) * gk * (1 - over)) + alert * (over * (0.35 + 0.45 * breathe) * gk))

  // the pointer is a second light
  let ptrAt = vec2(-1, -1)
  for (const ptr of pointers) {
    ptrAt = vec2(ptr.gone > 0 ? ptrAt : ptr.at)
  }
  const hasPtr = (ptrAt.x >= 0 ? 1 : 0) * pick(v.flags, 2)
  const m = vec2(vec2(ptrAt - size * 0.5) / max(size.y * 0.5, 1))
  const lp = vec3(normalize(vec3(r * (m.x * 1.3) + up * (m.y * 1.3) - fw)))
  const sp2 = pow(max(dot(nrm, vec3(normalize(vec3(lp + V)))), 0), 50)
  const dp = vec2(s.point - ptrAt)
  const near = exp(-dot(dp, dp) / (0.012 * size.y * size.y))
  col = vec3(col + vec3(mix(vec3(1, 0.86, 0.7), vec3(warm * 0.6), lt)) * ((sp2 * 1.2 + near * 0.55) * hasPtr))

  // the pulse: once round the band after a press or a tool call
  const age = time - vec4(state.at(vec2(4, 0))).x
  const ppos = age * 0.4
  const pd = u2 - ppos - 2 * floor((u2 - ppos) / 2 + 0.5)
  const pb = exp(-pow(pd * 22, 2)) * exp(-age * 0.25) * step(age, 5)
  col = vec3(col + vec3(mix(vec3(mix(acc, vec3(1), 0.5) * 1.4), vec3(acc * 0.7), lt)) * pb)

  // cold cache: the band stills and frosts
  const cold = v.cold
  const lum = dot(col, vec3(0.3, 0.55, 0.15))
  col = vec3(mix(col, vec3(mix(vec3(0.72, 0.86, 1.05), vec3(0.86, 0.92, 1), lt) * lum), cold * 0.8))
  const cq = vec2(u2 * 90, s2 * 9)
  const crys = pow(vnoise(cq.x, cq.y, 180), 9) + 0.5 * pow(vnoise(cq.x * 2.3 + 3, cq.y * 2.3, 0), 14)
  col = vec3(col + vec3(mix(vec3(0.75, 0.9, 1) * 0.6, vec3(0.55, 0.7, 0.95) * 0.5, lt)) * (cold * (crys * 0.9 + smoothstep(0.55, 1, abs(sv)) * 0.3)))

  // the band's edge, antialiased inside it
  const al = clamp((1 - abs(sv)) / max(fwidth(sv), 0.0001), 0, 1)
  return vec4(vec3(clamp(col, 0, 1.5) * al), al)
}

// ---------- the ground, then the band over it ----------
// The mist is soft: a sixth of the sharpness, and only when chosen
const MIST = buffer({ scale: 0.16, filter: 'linear' }, p => {
  const cam = vec4(state.at(vec2(1, 0)))
  const th = vec4(state.at(vec2(2, 0))).w
  const q = vec2(vec2(p.point - size * 0.5) / max(size.y, 1) + vec2(-sin(cam.w) * 0.08, -th * 0.08))
  const tt = vec4(state.at(vec2(0, 0))).z
  const mq = vec2(q * 2.2)
  const mw = fbm(mq.x + tt * 0.03, mq.y - tt * 0.02, 0)
  const mn = fbm(mq.x + mw * 1.6, mq.y + mw * 1.2 - tt * 0.025, 0)
  const on = bgKind() > 0.5 && bgKind() < 1.5 ? 1 : 0
  return vec4(vec3(mix(pal(1), pal(2), 0.5 + 0.5 * sin(mw * 6 + tt * 0.05)) * (0.16 * smoothstep(0.35, 0.85, mn) * on)), 1)
})
const final = picture(p => {
  const lt = lightK()
  const cam = vec4(state.at(vec2(1, 0)))
  const th = vec4(state.at(vec2(2, 0))).w
  const par = vec2(-sin(cam.w) * 0.08, -th * 0.08)
  const uv = p.uv
  const q = vec2(vec2(p.point - size * 0.5) / max(size.y, 1) + par)
  const g0 = pal(3)
  const g1 = pal(4)
  const acc = pal(1)
  const warm = pal(2)
  const clocks = vec4(state.at(vec2(0, 0)))
  const tt = clocks.z
  let col = vec3(mix(g0, g1, smoothstep(-0.2, 1.1, uv.y)))
  const ink = 1 - 2 * lt
  const bk = bgKind()
  // mist, from its own soft buffer
  const mist = vec3(MIST.sample(uv).rgb)
  // Cassini ovals, flowing outward
  const z = vec2(q * 2.4)
  const cv = length(vec2(z - vec2(0.62, 0))) * length(vec2(z + vec2(0.62, 0)))
  const L = log(max(cv, 0.0001)) * 3.2 - tt * 0.12
  const line = pow(smoothstep(0, 1, 1 - abs(fract(L) - 0.5) * 2), 14) * smoothstep(0.08, 0.6, cv)
  const fade = exp(-0.5 * length(z)) * (0.7 + 0.3 * vnoise(z.x * 1.5 + tt * 0.05, z.y * 1.5, 0))
  const cass = vec3(vec3(mix(acc, warm, 0.5 + 0.5 * sin(L * 0.7)) * (line * fade * 0.3)) + acc * (0.05 * exp(-cv * 2)))
  // dust, three depths with parallax
  let dust = 0
  for (const k of [0, 1, 2]) {
    const sc = 9 + k * 9
    const dq = vec2(vec2(q + par * ((k + 1) * 1.5) + vec2(tt * 0.004 * (k + 1), 0)) * sc)
    const id = vec2(floor(dq))
    const h = hash(id.x + k * 17, id.y)
    const o = vec2(hash(id.x + 3, id.y), hash(id.x + 5, id.y)) - 0.5
    const dd = length(vec2(vec2(fract(dq) - 0.5) - vec2(o * 0.7)))
    const tw = 0.55 + 0.45 * sin(tt * (0.6 + h * 1.4) + h * 40)
    dust = dust + step(0.72, h) * smoothstep(0.06 - k * 0.012, 0, dd) * tw * (0.5 - k * 0.12)
  }
  const extra = vec3(bk < 0.5 ? vec3(0) : bk < 1.5 ? mist : bk < 2.5 ? cass : vec3(mix(vec3(1), acc, 0.4) * dust))
  col = vec3(col + extra * ink)
  const vig = smoothstep(1.25, 0.35, length(vec2(vec2(uv - 0.5) * vec2(size.x / max(size.y, 1), 1))))
  col = vec3(col * mix(mix(0.55, 0.94, lt), 1, vig))
  // cold: the ground cools too
  const gl = dot(col, vec3(0.3, 0.55, 0.15))
  col = vec3(mix(col, vec3(vec3(0.85, 0.93, 1.05) * gl), v.cold * 0.6))
  // the band, premultiplied, at its presence
  const b = vec4(band.sample(uv))
  col = vec3(col * (1 - b.a * v.presence) + b.rgb * v.presence)
  if (pick(v.flags, 64) > 0.5) {
    const dq = vec2(vec2(vec2(uv * size) - vec2(size.x * 0.02, size.y * 0.08)) / (size.x * 0.28))
    const dbg = vec4(DBG.sample(vec2((dq.x + 0.01) / 1.02, (dq.y + 0.01) / 0.93)))
    const inDbg = step(0, dq.x + 0.01) * step(dq.x, 1.01) * step(0, dq.y + 0.01) * step(dq.y, 0.92)
    col = vec3(mix(col, dbg.rgb, dbg.a * inDbg))
  }
  const dith = (hash(p.pixel.x, p.pixel.y + fract(time) * 100) - 0.5) / 255
  return vec4(vec3(clamp(col, 0, 1) + dith), 1)
})

export default shader({ fps: 30, passes: [state, geo, DIR, DEC, TEXT_ATLAS, DBG, CAT_ATLAS, MIST, band, ground, lower, cast, upper, final] })
