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

// t - T0 at u = k / 255: the arc length, so the texture keeps its pace (gen-tables.mjs)
const T_OF_U = table([0, 0.02963, 0.05925, 0.08883, 0.11837, 0.14785, 0.17724, 0.20654, 0.23574, 0.26482, 0.29376, 0.32256, 0.35121, 0.37968, 0.40799, 0.4361, 0.46403, 0.49175, 0.51927, 0.54657, 0.57366, 0.60053, 0.62717, 0.65359, 0.67978, 0.70574, 0.73147, 0.75697, 0.78224, 0.80728, 0.8321, 0.85669, 0.88106, 0.90521, 0.92915, 0.95288, 0.97639, 0.99971, 1.02283, 1.04576, 1.0685, 1.09106, 1.11344, 1.13565, 1.15771, 1.1796, 1.20135, 1.22295, 1.24442, 1.26576, 1.28699, 1.30809, 1.3291, 1.35001, 1.37082, 1.39156, 1.41222, 1.43282, 1.45336, 1.47386, 1.49431, 1.51473, 1.53513, 1.55551, 1.57589, 1.59627, 1.61666, 1.63707, 1.65751, 1.67798, 1.69849, 1.71906, 1.73969, 1.76039, 1.78117, 1.80203, 1.82298, 1.84404, 1.8652, 1.88648, 1.90789, 1.92942, 1.9511, 1.97292, 1.99489, 2.01703, 2.03932, 2.06179, 2.08444, 2.10727, 2.1303, 2.15351, 2.17693, 2.20055, 2.22438, 2.24843, 2.27269, 2.29717, 2.32187, 2.3468, 2.37196, 2.39735, 2.42296, 2.44881, 2.47488, 2.50118, 2.52771, 2.55447, 2.58145, 2.60865, 2.63606, 2.66368, 2.6915, 2.71952, 2.74773, 2.77613, 2.80469, 2.83341, 2.86228, 2.8913, 2.92044, 2.94969, 2.97904, 3.00848, 3.03798, 3.06755, 3.09715, 3.12678, 3.15641, 3.18604, 3.21564, 3.2452, 3.27471, 3.30415, 3.3335, 3.36275, 3.39189, 3.4209, 3.44977, 3.4785, 3.50706, 3.53545, 3.56366, 3.59168, 3.61951, 3.64713, 3.67454, 3.70174, 3.72871, 3.75547, 3.782, 3.80831, 3.83438, 3.86022, 3.88584, 3.91122, 3.93638, 3.96131, 3.98601, 4.0105, 4.03476, 4.0588, 4.08263, 4.10625, 4.12967, 4.15289, 4.17591, 4.19874, 4.22139, 4.24386, 4.26616, 4.28829, 4.31027, 4.33209, 4.35376, 4.3753, 4.3967, 4.41798, 4.43915, 4.4602, 4.48116, 4.50202, 4.52279, 4.54349, 4.56412, 4.58469, 4.60521, 4.62568, 4.64612, 4.66653, 4.68692, 4.70729, 4.72767, 4.74806, 4.76845, 4.78888, 4.80933, 4.82982, 4.85036, 4.87096, 4.89163, 4.91236, 4.93318, 4.95409, 4.97509, 4.9962, 5.01742, 5.03876, 5.06023, 5.08184, 5.10358, 5.12548, 5.14753, 5.16975, 5.19213, 5.21469, 5.23743, 5.26035, 5.28347, 5.30679, 5.33031, 5.35404, 5.37797, 5.40212, 5.4265, 5.45109, 5.4759, 5.50095, 5.52622, 5.55172, 5.57745, 5.60341, 5.6296, 5.65601, 5.68266, 5.70952, 5.73661, 5.76392, 5.79144, 5.81916, 5.84708, 5.8752, 5.9035, 5.93198, 5.96062, 5.98942, 6.01837, 6.04744, 6.07664, 6.10594, 6.13534, 6.16481, 6.19435, 6.22394, 6.25355, 6.28319])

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

// MoebiuS in a bold geometric lettering: round bowls, a pointed M, an even weight
// (cap height 1, 4.8 long from x 0; every stroke 0.074 from its centre line)
const SEG = table([
  [0.02, 0, 0.13, 1], [0.13, 1, 0.44, 0.04], [0.44, 0.04, 0.75, 1], [0.75, 1, 0.86, 0], // M
  [1.68, 0.31, 2.3, 0.31],                                                    // e, its bar
  [2.44, 0, 2.44, 1],                                                         // b, its stem
  [3.24, 0, 3.24, 0.62], [3.24, 0.84, 3.24, 0.84],                            // i and its dot
  [3.42, 0.62, 3.42, 0.31], [4.04, 0.62, 4.04, 0],                            // u, its stems
])
// arcs: centre x, y, radius, kind (0 whole, 1 e, 2 lower half, 3 S top, 4 S foot)
const ARC = table([[1.31, 0.31, 0.31, 0], [1.99, 0.31, 0.31, 1], [2.75, 0.31, 0.31, 0], [3.73, 0.31, 0.31, 2], [4.47, 0.745, 0.24, 3], [4.47, 0.255, 0.255, 4]])
// each kind: the start angle and the span, counterclockwise
const ARC_SPAN = table([[0, 6.2832], [0, 5.65], [3.1416, 3.1416], [0.4, 4.3], [-2.75, 4.32]])
const TEXT_W = 0.074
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
  const f = clamp(u, 0, 1) * 255
  const k = min(floor(f), 254)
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
function sdArc(p: V2, k: number): number {
  const a = vec4(ARC.at(k))
  const sp = vec2(ARC_SPAN.at(a.w))
  const q = vec2(p - a.xy)
  const ang = atan(q.y, q.x)
  const into = mod(ang - sp.x, 2 * PI)
  const ring = abs(length(q) - a.z)
  const p0 = vec2(a.xy + vec2(cos(sp.x), sin(sp.x)) * a.z)
  const p1 = vec2(a.xy + vec2(cos(sp.x + sp.y), sin(sp.x + sp.y)) * a.z)
  return into <= sp.y ? ring : min(length(vec2(p - p0)), length(vec2(p - p1)))
}
function textDist(p: V2): number {
  let d = 100
  for (let k = 0; k < 10; k++) {
    const sg = vec4(SEG.at(k))
    d = min(d, sdSeg(p, sg.xy, sg.zw))
  }
  for (let k = 0; k < 6; k++) {
    d = min(d, sdArc(p, k))
  }
  return d
}
function catDist(p: V2): number {
  let d = 100
  for (let k = 0; k < 15; k++) {
    const sg = vec4(CAT.at(k))
    d = min(d, sdSeg(p, sg.xy, sg.zw))
  }
  return d
}

// The glyphs' distance fields, laid once: text over x -0.1 to 4.9, the cat over
// -0.05 to 1.28, both over y -0.15 to 1.15 (distance x 4, 8 bits)
const TEXT_ATLAS = buffer({ size: [500, 130], once: true, filter: 'linear' }, p =>
  vec4(clamp(textDist(vec2(-0.1 + p.uv.x * 5, -0.15 + p.uv.y * 1.3)) * 4, 0, 1), 0, 0, 1),
)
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
  const pt = vec2((dt0 * LENGTH * oT.x) / CAP + 2.4, (sv * oT.y * WID) / CAP + 0.5)
  const pc = vec2((dc0 * LENGTH * oC.x) / CAP + 0.615, (sv * oC.y * WID) / CAP + 0.5)
  const aaT = min(max(fwidth(pt.x), fwidth(pt.y)), 0.2) * 0.8 + 0.004
  const aaC = min(max(fwidth(pc.x), fwidth(pc.y)), 0.2) * 0.8 + 0.004
  const inT = step(abs(pt.x - 2.4), 2.45) * step(abs(pt.y - 0.5), 0.64)
  const inC = step(abs(pc.x - 0.75), 0.84) * step(abs(pc.y - 0.65), 0.94)
  const dT = TEXT_ATLAS.sample(vec2((pt.x + 0.1) / 5, (pt.y + 0.15) / 1.3)).r / 4
  const ca = vec4(CAT_ATLAS.sample(vec2((pc.x + 0.1) / 1.7, (pc.y + 0.3) / 1.9)))
  const dC = min(ca.r, ca.b) / 4
  const glyphT = smoothstep(TEXT_W + aaT, TEXT_W - aaT, dT) * inT
  const glyphC = smoothstep(0.04 + aaC, 0.04 - aaC, dC) * inC
  const boxT = smoothstep(2.9, 2.5, abs(pt.x - 2.4)) * smoothstep(1.0, 0.7, abs(pt.y - 0.5))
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

export default shader({ fps: 30, passes: [state, geo, DIR, TEXT_ATLAS, CAT_ATLAS, MIST, band, ground, lower, cast, upper, final] })
