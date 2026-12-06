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
  // forced, +16 dark forced, +32 text and cat on the band
  flags: [0, 63],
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

// t - T0 at u = k / 64: the arc length, so the texture keeps its pace (gen-tables.mjs)
const T_OF_U = table([0, 0.11791, 0.23483, 0.34987, 0.46229, 0.57155, 0.67733, 0.77949, 0.87803, 0.9731, 1.06496, 1.15393, 1.24041, 1.32484, 1.40771, 1.48952, 1.5708, 1.65207, 1.73388, 1.81675, 1.90119, 1.98767, 2.07664, 2.16849, 2.26357, 2.36211, 2.46426, 2.57004, 2.67931, 2.79172, 2.90676, 3.02368, 3.14159, 3.2595, 3.37642, 3.49146, 3.60388, 3.71314, 3.81893, 3.92108, 4.01962, 4.11469, 4.20655, 4.29552, 4.382, 4.46643, 4.5493, 4.63111, 4.71239, 4.79367, 4.87548, 4.95834, 5.04278, 5.12926, 5.21823, 5.31009, 5.40516, 5.5037, 5.60585, 5.71163, 5.8209, 5.93332, 6.04835, 6.16528, 6.28319])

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
// the length, then one code per character, 4 levels of red, green and blue each.
// FONT BEGIN (tools/gen-font.mjs)
// 64 glyphs: first stroke, strokes (6 at most), advance, width
const GLYPH = table([[0, 0, 0.35, 0.17], [0, 3, 0.94, 0.76], [3, 6, 0.83, 0.65], [9, 1, 1.05, 0.87], [10, 4, 0.93, 0.75], [14, 4, 0.74, 0.56], [18, 3, 0.74, 0.56], [21, 2, 1.18, 1], [23, 3, 0.88, 0.7], [26, 1, 0.18, 0], [27, 2, 0.68, 0.5], [29, 3, 0.84, 0.66], [32, 2, 0.7, 0.52], [34, 4, 1, 0.86], [38, 3, 0.88, 0.7], [41, 1, 1.18, 1], [42, 4, 0.82, 0.64], [46, 2, 1.18, 1], [48, 5, 0.84, 0.66], [53, 2, 0.69, 0.51], [55, 2, 0.9, 0.72], [57, 3, 0.88, 0.7], [60, 2, 0.94, 0.76], [62, 4, 1.28, 1.1], [66, 2, 0.88, 0.7], [68, 3, 0.9, 0.72], [71, 3, 0.86, 0.68], [74, 2, 0.8, 0.62], [76, 2, 0.8, 0.62], [78, 1, 0.73, 0.55], [79, 2, 0.8, 0.62], [81, 2, 0.76, 0.62], [83, 3, 0.8, 0.62], [86, 3, 0.8, 0.62], [89, 3, 0.8, 0.62], [92, 2, 0.18, 0], [94, 3, 0.54, 0.36], [97, 3, 0.74, 0.56], [100, 1, 0.18, 0], [101, 5, 1.02, 0.84], [106, 3, 0.8, 0.62], [109, 1, 0.68, 0.62], [110, 2, 0.8, 0.62], [112, 2, 0.8, 0.62], [114, 2, 0.62, 0.44], [116, 2, 0.5, 0.32], [118, 3, 0.6, 0.42], [121, 3, 0.795, 0.62], [124, 2, 0.76, 0.58], [126, 4, 1.02, 0.84], [130, 2, 0.74, 0.56], [132, 2, 0.8, 0.62], [134, 3, 0.74, 0.56], [137, 4, 0.78, 0.6], [141, 2, 0.42, 0.24], [143, 3, 0.8, 0.62], [146, 2, 0.73, 0.55], [148, 3, 0.84, 0.66], [151, 3, 0.79, 0.61], [154, 2, 0.78, 0.6], [156, 2, 0.78, 0.6], [158, 2, 0.74, 0.56], [160, 2, 0.78, 0.6], [162, 1, 0.52, 0.34]])
// strokes: a segment x0, y0, x1, y1, or an arc: centre x, y, radius, 100 + its span
const PRIM = table([[0, 0, 0.38, 1], [0.38, 1, 0.76, 0], [0.16, 0.36, 0.6, 0.36], [0, 0, 0, 1], [0, 1, 0.36, 1], [0.36, 0.75, 0.25, 100], [0, 0.5, 0.4, 0.5], [0, 0, 0.4, 0], [0.4, 0.25, 0.25, 100], [0.5, 0.5, 0.5, 101], [0, 0, 0, 1], [0, 1, 0.25, 1], [0, 0, 0.25, 0], [0.25, 0.5, 0.5, 100], [0, 0, 0, 1], [0, 1, 0.56, 1], [0, 0.5, 0.48, 0.5], [0, 0, 0.56, 0], [0, 0, 0, 1], [0, 1, 0.56, 1], [0, 0.5, 0.48, 0.5], [0.5, 0.5, 0.5, 102], [0.56, 0.5, 1, 0.5], [0, 0, 0, 1], [0.7, 0, 0.7, 1], [0, 0.5, 0.7, 0.5], [0, 0, 0, 1], [0.5, 1, 0.5, 0.25], [0.25, 0.25, 0.25, 103], [0, 0, 0, 1], [0.62, 1, 0, 0.36], [0.2, 0.56, 0.66, 0], [0, 1, 0, 0], [0, 0, 0.52, 0], [0.02, 0, 0.13, 1], [0.13, 1, 0.44, 0.04], [0.44, 0.04, 0.75, 1], [0.75, 1, 0.86, 0], [0, 0, 0, 1], [0, 1, 0.7, 0], [0.7, 0, 0.7, 1], [0.5, 0.5, 0.5, 104], [0, 0, 0, 1], [0, 1, 0.36, 1], [0, 0.45, 0.36, 0.45], [0.36, 0.725, 0.275, 100], [0.5, 0.5, 0.5, 104], [0.62, 0.3, 0.98, -0.06], [0, 0, 0, 1], [0, 1, 0.36, 1], [0, 0.45, 0.36, 0.45], [0.36, 0.725, 0.275, 100], [0.3, 0.45, 0.66, 0], [0.255, 0.745, 0.24, 105], [0.255, 0.255, 0.255, 106], [0, 1, 0.72, 1], [0.36, 1, 0.36, 0], [0, 1, 0, 0.35], [0.35, 0.35, 0.35, 103], [0.7, 0.35, 0.7, 1], [0, 1, 0.38, 0], [0.38, 0, 0.76, 1], [0, 1, 0.26, 0], [0.26, 0, 0.55, 0.82], [0.55, 0.82, 0.84, 0], [0.84, 0, 1.1, 1], [0, 1, 0.7, 0], [0, 0, 0.7, 1], [0, 1, 0.36, 0.5], [0.72, 1, 0.36, 0.5], [0.36, 0.5, 0.36, 0], [0, 1, 0.68, 1], [0.68, 1, 0, 0], [0, 0, 0.68, 0], [0.31, 0.31, 0.31, 104], [0.62, 0, 0.62, 0.62], [0, 0, 0, 1], [0.31, 0.31, 0.31, 104], [0.31, 0.31, 0.31, 107], [0.31, 0.31, 0.31, 104], [0.62, 0, 0.62, 1], [0.31, 0.31, 0.31, 108], [0, 0.31, 0.62, 0.31], [0.16, 0, 0.16, 0.78], [0.4, 0.78, 0.24, 109], [0, 0.62, 0.42, 0.62], [0.31, 0.31, 0.31, 104], [0.62, 0.62, 0.62, 0], [0.36, 0, 0.26, 103], [0, 0, 0, 1], [0.31, 0.31, 0.31, 110], [0.62, 0.31, 0.62, 0], [0, 0, 0, 0.62], [0, 0.84, 0, 0.84], [0.36, 0.62, 0.36, 0], [0.14, 0, 0.22, 103], [0.36, 0.84, 0.36, 0.84], [0, 0, 0, 1], [0.52, 0.62, 0, 0.24], [0.18, 0.38, 0.56, 0], [0, 0, 0, 1], [0, 0, 0, 0.62], [0.21, 0.41, 0.21, 110], [0.42, 0.41, 0.42, 0], [0.63, 0.41, 0.21, 110], [0.84, 0.41, 0.84, 0], [0, 0, 0, 0.62], [0.31, 0.31, 0.31, 110], [0.62, 0.31, 0.62, 0], [0.31, 0.31, 0.31, 104], [0, 0.62, 0, -0.28], [0.31, 0.31, 0.31, 104], [0.31, 0.31, 0.31, 104], [0.62, 0.62, 0.62, -0.28], [0, 0, 0, 0.62], [0.31, 0.31, 0.31, 111], [0.16, 0.462, 0.149, 105], [0.16, 0.158, 0.158, 106], [0.16, 0.86, 0.16, 0.2], [0.36, 0.2, 0.2, 112], [0, 0.62, 0.42, 0.62], [0, 0.62, 0, 0.31], [0.31, 0.31, 0.31, 103], [0.62, 0.62, 0.62, 0], [0, 0.62, 0.29, 0], [0.29, 0, 0.58, 0.62], [0, 0.62, 0.2, 0], [0.2, 0, 0.42, 0.5], [0.42, 0.5, 0.64, 0], [0.64, 0, 0.84, 0.62], [0, 0.62, 0.56, 0], [0, 0, 0.56, 0.62], [0, 0.62, 0.31, 0], [0.62, 0.62, 0.16, -0.28], [0, 0.62, 0.56, 0.62], [0.56, 0.62, 0, 0], [0, 0, 0.56, 0], [0, 0.3, 0, 0.7], [0.6, 0.3, 0.6, 0.7], [0.3, 0.7, 0.3, 110], [0.3, 0.3, 0.3, 103], [0.24, 0, 0.24, 1], [0.24, 1, 0, 0.8], [0.3, 0.7, 0.3, 113], [0.556, 0.543, 0, 0], [0, 0, 0.62, 0], [0.29, 0.75, 0.25, 114], [0.29, 0.26, 0.26, 115], [0.48, 0, 0.48, 1], [0.48, 1, 0, 0.32], [0, 0.32, 0.66, 0.32], [0.56, 1, 0.08, 1], [0.08, 1, 0.04, 0.58], [0.28, 0.33, 0.33, 116], [0.3, 0.3, 0.3, 104], [0.66, 0.36, 0.66, 117], [0, 1, 0.6, 1], [0.6, 1, 0.18, 0], [0.29, 0.76, 0.24, 104], [0.29, 0.27, 0.27, 104], [0.3, 0.7, 0.3, 104], [-0.06, 0.64, 0.66, 118], [0, 0.4, 0.34, 0.4]])
// each arc span: the start angle and the span, counterclockwise
const ARC_SPAN = table([[-1.5708,3.14159], [0.75,4.78319], [0.75,5.53319], [3.14159,3.14159], [0,6.28319], [0.4,4.3], [-2.75,4.32], [0.7,4.88319], [0,5.65], [0.35,2.79159], [0,3.14159], [1.2208,1.9208], [3.14159,1.5708], [-0.55,3.69159], [-1.5708,4.17], [-2.6,4.17], [-2.6,5], [1.9,1.24159], [-1.24,1.24]])
const MAXP = 6
// FONT END
const TEXT_W = 0.074
const MAX_CHARS = 16
const TEXT_FIT = 7.4    // past this length (cap heights) the text is set smaller
const STRIP_X0 = 710    // the cells, in the still's viewBox (1600 x 900, sliced)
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
  const f = clamp(u, 0, 1) * 64
  const k = min(floor(f), 63)
  return T0 + mix(T_OF_U.at(k), T_OF_U.at(k + 1), f - k)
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
  const sp = vec2(ARC_SPAN.at(a.w - 100))
  const q = vec2(p - a.xy)
  const ang = atan(q.y, q.x)
  const into = mod(ang - sp.x, 2 * PI)
  const ring = abs(length(q) - a.z)
  const p0 = vec2(a.xy + vec2(cos(sp.x), sin(sp.x)) * a.z)
  const p1 = vec2(a.xy + vec2(cos(sp.x + sp.y), sin(sp.x + sp.y)) * a.z)
  return into <= sp.y ? ring : min(length(vec2(p - p0)), length(vec2(p - p1)))
}
function sdPrim(p: V2, a: V4): number {
  return a.w > 50 ? sdArc(p, a) : sdSeg(p, a.xy, a.zw)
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
function lvl(c: number): number {
  return floor(clamp(c, 0, 1) * 3 + 0.5)
}
function cellCode(k: number, flip: number): number {
  const c = vec4(scene.sample(cellUV(k, flip)))
  return lvl(c.r) + 4 * lvl(c.g) + 16 * lvl(c.b)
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
  const len = ok > 0.5 ? clamp(cellCode(1, flip), 1, MAX_CHARS) : 7
  let x = 0
  let mine = vec2(-1, 0)
  let hash = len * 131
  let width = 0
  for (let k = 0; k < MAX_CHARS; k++) {
    const code = k < len ? (ok > 0.5 ? cellCode(k + 2, flip) : DEFAULT_TEXT.at(min(k, 6))) : -1
    const g = vec4(GLYPH.at(max(code, 0)))
    mine = k === i ? vec2(code, x) : mine
    hash = hash + (code + 2) * (k * 37 + 11)
    width = k < len ? x + g.w : width
    x = k < len ? x + g.z : x
  }
  const prev = vec4(DEC.at(vec2(MAX_CHARS + 1, 0)))
  const fresh = first || abs(prev.y - hash) > 0.5 ? 3 : max(prev.x - 1, 0)
  return i < MAX_CHARS - 0.5
    ? vec4(mine, 0, 1)
    : i < MAX_CHARS + 0.5 ? vec4(hash, width, len, 1) : vec4(fresh, hash, 0, 1)
})
function catDist(p: V2): number {
  let d = 100
  for (let k = 0; k < 15; k++) {
    const sg = vec4(CAT.at(k))
    d = min(d, sdSeg(p, sg.xy, sg.zw))
  }
  return d
}

// The text's distance field over x -0.1 to its width + 0.1 and y -0.38 to 1.2
// (distance x 4, 8 bits), laid again for a few frames when the text changes
const TEXT_ATLAS: Buffer = buffer({ size: [640, 144], filter: 'linear' }, p => {
  const whole = vec4(DEC.at(vec2(MAX_CHARS, 0)))
  const fresh = vec4(DEC.at(vec2(MAX_CHARS + 1, 0))).x
  const q = vec2(-0.1 + p.uv.x * (whole.y + 0.2), -0.38 + p.uv.y * 1.58)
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
  const inT = step(abs(pt.x - th), th + 0.09) * step(abs(pt.y - 0.41), 0.79)
  const inC = step(abs(pc.x - 0.75), 0.84) * step(abs(pc.y - 0.65), 0.94)
  const dT = TEXT_ATLAS.sample(vec2((pt.x + 0.1) / (tw + 0.2), (pt.y + 0.38) / 1.58)).r / 4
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
  const dith = (hash(p.pixel.x, p.pixel.y + fract(time) * 100) - 0.5) / 255
  return vec4(vec3(clamp(col, 0, 1) + dith), 1)
})

export default shader({ fps: 30, passes: [state, geo, DIR, DEC, TEXT_ATLAS, CAT_ATLAS, MIST, band, ground, lower, cast, upper, final] })
