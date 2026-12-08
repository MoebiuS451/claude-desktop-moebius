import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import './palettes.js'
import type { Half } from './palettes'
import { CHARS } from './font-chars'
import { MOEBIUS_STILL } from './scene'

// Desktop Moebius: a one-sided band laid out as an infinity sign behind the
// conversation. The band owns the light and the hue; the thread stays quiet above
// it and spends its colour on actions only (palettes in palettes.js).
const { night: NIGHT, day: DAY } = globalThis.MOEBIUS_PALETTES

type Mode = 'auto' | 'dark' | 'light'

// mode auto follows the app's light or dark mode: both halves, message colours by
// name (they follow the mode), and an untinted glass (a tint is one raw colour).
// dark or light forces that mode, with its own tinted glass and raw colours.
function themeOf(n: Half, d: Half, veil: number, mode: Mode): { base: ThemeSetArgs; look: ThemeSetArgs; problems: string[] } {
  const roles = (h: Half) => ({ accent: h.accent, danger: h.danger, success: h.success, warning: h.warning, pro: h.pro })
  const { theme, problems } = makeColors({
    label: `Desktop Moebius · ${n.label} / ${d.label}`,
    ...(mode === 'auto' ? {} : { only: mode }),
    dark: {
      roles: roles(n),
      gray: {
        anchors: {
          'surface-0': n.surfaces[0], 'surface-1': n.surfaces[1], 'surface-2': n.surfaces[2], 'surface-3': n.surfaces[3],
          'text-primary': n.text[0], 'text-secondary': n.text[1], 'text-muted': n.text[2],
        },
      },
    },
    light: {
      roles: roles(d),
      gray: {
        anchors: {
          'surface-0': d.surfaces[0], 'surface-1': d.surfaces[1], 'surface-2': d.surfaces[2], 'surface-3': d.surfaces[2],
          'text-primary': d.text[0], 'text-secondary': d.text[1], 'text-muted': d.text[2],
        },
      },
    },
  })
  if (mode === 'auto') {
    const t = theme as unknown as { inputs: { light?: Record<string, string>; dark?: Record<string, string> } }
    const colors = {
      ...theme,
      inputs: {
        ...t.inputs,
        light: { ...t.inputs.light, 'bg-user-message': d.user.bg, 'bg-assistant-message': d.assistant },
        dark: { ...t.inputs.dark, 'bg-user-message': n.user.bg, 'bg-assistant-message': n.assistant },
      },
    } as unknown as ThemeSetArgs['colors']
    const base: ThemeSetArgs = { colors, backdrop: { scene: 'moebius', glass: { blur: 8, opacity: veil } } }
    const look: ThemeSetArgs = {
      ...base,
      style: {
        UserMessage: { backgroundColor: 'bg-user-message', radius: 8, padding: 12 },
        AssistantMessage: { backgroundColor: 'bg-assistant-message', radius: 8, padding: 12 },
        ToolUse: { backgroundColor: 'surface-1', radius: 6, paddingX: 8 },
      },
    }
    return { base, look, problems }
  }
  const dark = mode === 'dark'
  const h = dark ? n : d
  const base: ThemeSetArgs = {
    colors: theme,
    overrideColorScheme: mode,
    backdrop: { scene: 'moebius', glass: { blur: 8, tint: h.glass, opacity: veil } },
  }
  const look: ThemeSetArgs = {
    ...base,
    style: {
      UserMessage: { backgroundColor: h.user.bg, borderColor: h.user.border, borderWidth: 1, radius: 8, padding: 12 },
      AssistantMessage: { backgroundColor: h.assistant, radius: 8, padding: 12 },
      ToolUse: { color: h.text[1], backgroundColor: h.tool, radius: 6, paddingX: 8 },
    },
  }
  return { base, look, problems }
}

const NIGHT_IDX: Record<string, number> = { nacre: 0, copper: 1, prism: 2 }
const DAY_IDX: Record<string, number> = { porcelain: 0, linen: 1, opaline: 2 }
const DEFORM: Record<string, number> = { none: 0, lobe: 1, swell: 2, fold: 3 }
const CAMERA: Record<string, number> = { pendulum: 0, drift: 1 }
const BACKGROUND: Record<string, number> = { plain: 0, mist: 1, cassini: 2, dust: 3 }
const TEXTURE: Record<string, number> = { bands: 0, film: 1, engraving: 2 }
const SIZE: Record<string, number> = { large: 0, medium: 1 }
const SPEED: Record<string, number> = { slow: 0, normal: 1, fast: 2, still: 3 }
const VEIL: Record<string, number> = { transparent: 0.3, clear: 0.45, normal: 0.62, frosted: 0.78 }
const PRESENCE: Record<string, number> = { '100': 1, '70': 0.7, '50': 0.5, '30': 0.3 }

// The text on the band reaches the shader through the still picture: a row of cells
// under the message box (magenta, five greys the shader reads its levels from, the
// length, one code per character, 5 levels of red, green and blue each), read by
// moebius-shader.ts. The default text sends none.
const DEFAULT_TEXT = 'MoebiuS'
const TEXT_MAX = 16
// What the word shows: the text setting, or a live figure (word: context, model,
// project, time, date), kept to the characters the font has
const WORDS = ['text', 'context', 'model', 'project', 'time', 'date']
const fitText = (t: string) => [...t].filter(ch => CHARS.includes(ch)).slice(0, TEXT_MAX).join('').trim()
// claude-opus-5-5 or claude-opus-5-5[1m] -> Opus 5.5; a name already shown as words stays
function modelLabel(m: string): string {
  const id = /^(?:claude-)?([a-z]+)-(\d+)(?:-(\d+))?/i.exec(m.replace(/\[.*\]$/, ''))
  if (!id) return m
  const name = (id[1] ?? '').charAt(0).toUpperCase() + (id[1] ?? '').slice(1)
  return `${name} ${id[2]}${id[3] ? `.${id[3]}` : ''}`
}
const two = (n: number) => String(n).padStart(2, '0')
const textOk = (t: string) => t.length >= 1 && [...t].length <= TEXT_MAX && [...t].every(ch => CHARS.includes(ch))
const LEVEL = [0, 64, 128, 191, 255]
function cell(k: number, code: number): string {
  const c = (n: number) => LEVEL[Math.floor(code / n) % 5] ?? 0
  return `<rect x="${685 + k * 10}" y="760" width="10" height="10" fill="rgb(${c(1)},${c(5)},${c(25)})"/>`
}
function stillFor(text: string): string {
  if (text === DEFAULT_TEXT) {
    return MOEBIUS_STILL
  }
  const codes = [...text].map(ch => CHARS.indexOf(ch))
  const cells = [
    `<rect x="685" y="760" width="10" height="10" fill="rgb(255,0,255)"/>`,
    ...LEVEL.map((_, i) => cell(1 + i, i * 31)),
    cell(6, codes.length),
    ...codes.map((c, k) => cell(7 + k, c)),
  ]
  return MOEBIUS_STILL.replace('</style>', ' .word { display: none }</style>').replace(/<\/svg>$/, `<g>${cells.join('')}</g></svg>`)
}

// The thread's relaunch threshold (roll-thread doctrine), not the whole window:
// Opus ~250K, Sonnet ~200K, Haiku 70%; any other model 75% of the window.
function relaunchAt(model: string, window: number): number {
  const m = model.toLowerCase()
  const at = m.includes('opus') ? 250_000 : m.includes('sonnet') ? 200_000 : m.includes('haiku') ? window * 0.7 : window * 0.75
  return Math.max(Math.min(at, window), 1)
}

export const register: Register = (on, options) => {
  const pick = (table: Record<string, number>, key: unknown, fallback: number) =>
    typeof key === 'string' ? (table[key] ?? fallback) : fallback

  // The settings, overridden by /desktop-moebius (kept in the store across sessions):
  // a mod loaded for a session has no settings page. The latest change wins: `seen`
  // holds the dialog's value when the command overrode it, and an override whose
  // dialog value has changed since is dropped.
  const CHOICES: Record<string, readonly string[]> = {
    mode: ['auto', 'dark', 'light'],
    night: Object.keys(NIGHT_IDX),
    day: Object.keys(DAY_IDX),
    veil: Object.keys(VEIL),
    deform: Object.keys(DEFORM),
    camera: Object.keys(CAMERA),
    background: Object.keys(BACKGROUND),
    texture: Object.keys(TEXTURE),
    size: Object.keys(SIZE),
    speed: Object.keys(SPEED),
    quality: ['high', 'low'],
    presence: Object.keys(PRESENCE),
    gauge: ['on', 'off'],
    pointer: ['on', 'off'],
    thinking: ['on', 'off'],
    lettering: ['on', 'off'],
    word: WORDS,
    textsize: ['small', 'medium', 'full'],
  }
  let tune: Record<string, string> = {}
  let seen: Record<string, string> = {}
  const dialog = (k: string) => String(options[k] ?? '')
  let coldForce: number | undefined
  let fillForce: number | undefined
  const opt = (k: string): unknown => tune[k] ?? options[k]
  const isOn = (k: string) => opt(k) !== false && opt(k) !== 'off'
  let modelName = ''
  let project = ''
  const wordOf = () => (typeof opt('word') === 'string' && WORDS.includes(opt('word') as string) ? (opt('word') as string) : 'text')
  const live = (): string => {
    const d = new Date()
    switch (wordOf()) {
      case 'context':
        return tokens === undefined ? '0K' : `${Math.round(tokens / 1000)}K`
      case 'model':
        return modelLabel(modelName)
      case 'project':
        return project
      case 'time':
        return `${two(d.getHours())}:${two(d.getMinutes())}`
      case 'date':
        return `${two(d.getDate())}/${two(d.getMonth() + 1)}/${d.getFullYear()}`
      default:
        return ''
    }
  }
  const textOf = (): string => {
    if (wordOf() !== 'text') {
      return fitText(live()) || DEFAULT_TEXT
    }
    const t = opt('text')
    return typeof t === 'string' && textOk(t.trim()) ? t.trim() : DEFAULT_TEXT
  }

  // Context against the relaunch threshold: 0 to 1, then up to 1.3 past it.
  let fill = 0
  let tokens: number | undefined
  let at = 250_000
  const measure = async (model: () => Promise<string>, ctx: { tokens?: number; window: number }): Promise<boolean> => {
    modelName = await model()
    at = relaunchAt(modelName, ctx.window)
    tokens = ctx.tokens
    const next = ctx.tokens === undefined ? 0 : Math.min(ctx.tokens / at, 1.3)
    const moved = Math.abs(next - fill) > 0.004
    fill = next
    return moved
  }
  on('session.measure', async ($, e, next) => {
    const shown = textOf()
    if (e.changed.includes('context') && (((await measure(() => $.session.model(), e.context)) && isOn('gauge')) || textOf() !== shown)) {
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  let problems: string[] = []
  let base: ThemeSetArgs = {}
  let look: ThemeSetArgs = {}
  let tuning = { flags: 39, look: 41, pal: 0, presence: 1, speed: 1 }
  const rebuild = () => {
    const nk = typeof opt('night') === 'string' && NIGHT[opt('night') as string] ? (opt('night') as string) : 'nacre'
    const dk = typeof opt('day') === 'string' && DAY[opt('day') as string] ? (opt('day') as string) : 'porcelain'
    const mode: Mode = opt('mode') === 'dark' || opt('mode') === 'light' ? (opt('mode') as Mode) : 'auto'
    const t = themeOf(NIGHT[nk] as Half, DAY[dk] as Half, pick(VEIL, opt('veil'), 0.45), mode)
    base = t.base
    look = t.look
    problems = t.problems
    tuning = {
      // Switches: +1 gauge, +2 pointer light, +4 shadows, +8 light forced, +16 dark
      // forced, +32 lettering (+ the cold cache, sent apart)
      flags:
        (isOn('gauge') ? 1 : 0) +
        (isOn('pointer') ? 2 : 0) +
        (opt('quality') === 'low' ? 0 : 4) +
        (mode === 'light' ? 8 : 0) +
        (mode === 'dark' ? 16 : 0) +
        (isOn('lettering') ? 32 : 0) +
        64 * (opt('textsize') === 'full' ? 0 : opt('textsize') === 'medium' ? 1 : 2),
      // Fixed choices in one value: deform + 4 x camera + 8 x background + 32 x texture + 96 x size
      look:
        pick(DEFORM, opt('deform'), 1) +
        4 * pick(CAMERA, opt('camera'), 0) +
        8 * pick(BACKGROUND, opt('background'), 2) +
        32 * pick(TEXTURE, opt('texture'), 1) +
        96 * pick(SIZE, opt('size'), 0),
      pal: (NIGHT_IDX[nk] ?? 0) + 3 * (DAY_IDX[dk] ?? 0),
      presence: pick(PRESENCE, opt('presence'), 1),
      speed: pick(SPEED, opt('speed'), 1),
    }
  }
  rebuild()

  // Cold cache: no main-thread request for the cache's lifetime (1 h). The last
  // request's time is kept per session in $.store, so a thread reopened after a
  // long pause shows cold at once.
  const CACHE_TTL = 3_600_000
  const KEEP = 3 * 86_400_000
  let lastAt: number | undefined
  let cold = 0
  const flip = (next: number): boolean => {
    const moved = next !== cold
    cold = next
    return moved
  }

  // Claude at work: 0 idle, 1 thinking or calling tools, 2 writing text, and a flag
  // raised for 300 ms at each tool call, at most one every 350 ms. Only a state is
  // sent; the shader speeds the twist and runs the pulse from it.
  let phase = 0
  let knocking = false
  let toolAt = 0
  let landed = false
  let landing = 0
  let phaseForce: number | undefined
  let demo = 0
  const toPhase = (p: number): boolean => {
    const moved = p !== phase
    phase = p
    return moved
  }
  const knockAt = (now: number): boolean => {
    if (now - toolAt < 350) {
      return false
    }
    toolAt = now
    knocking = true
    return true
  }
  // the work delivered: raised for 2.5 s, one ripple in the shader
  const land = (after: (ms: number, fn: () => void) => void, redraw: () => void) => {
    const run = ++landing
    landed = true
    after(2500, () => {
      if (run === landing) {
        landed = false
        redraw()
      }
    })
  }
  const mind = () => (landed ? 3 : isOn('thinking') || phaseForce !== undefined ? (knocking ? 2 : ([0, 1, 0.55][phaseForce ?? phase] ?? 0)) : 0)

  on('turn.start', async ($, e, next) => {
    if (e.agentId === undefined) {
      landed = false
    }
    if (e.agentId === undefined && isOn('thinking') && toPhase(1)) {
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })
  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined && toPhase(0)) {
      if (isOn('thinking')) {
        land((ms, fn) => $.clock.after(ms, fn), () => $.ui.invalidate('ui.render'))
      }
      $.ui.invalidate('ui.render')
    }
    return next(e)
  })

  on('turn.step', async function* ($, e, next) {
    const main = e.agentId === undefined
    if (main) {
      lastAt = await $.clock.now()
      if (flip(0)) {
        $.ui.invalidate('ui.render')
      }
      try {
        await $.store.set(`last:${await $.session.id()}`, lastAt)
      } catch (error) {
        $.ui.log(String(error), { to: 'debug' })
      }
    }
    const stream = next(e)
    for (;;) {
      const s = await stream.next()
      if (s.done) {
        return s.value
      }
      if (main && isOn('thinking')) {
        const kind = s.value.kind
        if (kind === 'thinking') {
          if (toPhase(1)) {
            $.ui.invalidate('ui.render')
          }
        } else if (kind === 'text') {
          if (toPhase(2)) {
            $.ui.invalidate('ui.render')
          }
        } else if (kind === 'tool') {
          const knocked = knockAt(await $.clock.now())
          if (toPhase(1) || knocked) {
            $.ui.invalidate('ui.render')
          }
          if (knocked) {
            $.clock.after(300, () => {
              knocking = false
              $.ui.invalidate('ui.render')
            })
          }
        }
      }
      yield s.value
    }
  })

  // A resumed or forked thread: the app says how long since its last reply.
  on('classic.SessionStart', async ($, e, next) => {
    const r = await next(e)
    try {
      if ((e.source === 'resume' || e.source === 'fork') && typeof e.seconds_since_last_response === 'number') {
        const now = await $.clock.now()
        lastAt = now - e.seconds_since_last_response * 1000
        if (flip(now - lastAt > CACHE_TTL ? 1 : 0)) {
          $.ui.invalidate('ui.render')
        }
      }
    } catch (error) {
      $.ui.log(String(error), { to: 'debug' })
    }
    return r
  }).catch(($, e, next) => next(e))

  on('session.start', async ($, e, next) => {
    try {
      project = (await $.session.root()).split(/[\\/]/).filter(Boolean).pop() ?? ''
      const saved = await $.store.get('tune')
      if (saved && typeof saved === 'object') {
        const known = await $.store.get('seen')
        const was = known && typeof known === 'object' ? (known as Record<string, string>) : {}
        const kept = Object.entries(saved as Record<string, string>).filter(([k]) => was[k] === undefined || was[k] === dialog(k))
        tune = Object.fromEntries(kept)
        seen = Object.fromEntries(kept.map(([k]) => [k, dialog(k)]))
        await $.store.set('tune', tune)
        await $.store.set('seen', seen)
        rebuild()
      }
      await $.command.register({ name: 'desktop-moebius', description: 'Desktop Moebius: change the band and palettes now. /desktop-moebius <setting> <value>, /desktop-moebius reset; with nothing, lists them.' })
    } catch (error) {
      $.ui.log(String(error))
    }
    try {
      await measure(() => $.session.model(), (await $.session.usage()).context)
    } catch (error) {
      $.ui.log(String(error))
    }
    try {
      const now = await $.clock.now()
      const stored = await $.store.get(`last:${await $.session.id()}`)
      if (lastAt === undefined && typeof stored === 'number') {
        lastAt = stored
      }
      // A thread the mod never saw a request in: its transcript's last write is its
      // last activity. Only the file's time is read, never its content.
      if (lastAt === undefined) {
        try {
          const { transcriptPath } = await $.session.info()
          if (typeof transcriptPath === 'string' && transcriptPath !== '') {
            lastAt = (await $.fs.stat(transcriptPath)).mtimeMs
          }
        } catch (error) {
          $.ui.log(String(error), { to: 'debug' })
        }
      }
      for (const key of await $.store.keys()) {
        const when = key.startsWith('last:') ? await $.store.get(key) : undefined
        if (typeof when === 'number' && now - when > KEEP) {
          await $.store.delete(key)
        }
      }
      const check = async () => {
        if (lastAt !== undefined && flip((await $.clock.now()) - lastAt > CACHE_TTL ? 1 : 0)) {
          $.ui.invalidate('ui.render')
        }
      }
      await check()
      $.clock.every(30_000, () => void check())
      // the time and the date move on their own
      let was = textOf()
      $.clock.every(15_000, () => {
        if (textOf() !== was) {
          was = textOf()
          $.ui.invalidate('ui.render')
        }
      })
    } catch (error) {
      $.ui.log(String(error))
    }

    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    let set
    try {
      set = await $.theme.set(look)
    } catch (error) {
      $.ui.log(String(error))
      set = await $.theme.set(base)
    }
    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }
    return next(e)
  })

  // /desktop-moebius: lists the settings, sets one (kept), resets them; `cold`,
  // `fill` and `think` preview the cold cache, the gauge and Claude at work.
  on('command.run', { command: 'desktop-moebius' }, async ($, e) => {
    const [key = '', value = ''] = e.args.trim().toLowerCase().split(/\s+/)
    const kilo = (t: number) => `${Math.round(t / 1000)}K`
    // the text keeps its case and its spaces
    if (key === 'text') {
      // quotes round the text are taken off: /desktop-moebius text "_-MoebiuS-_"
      const raw = e.args.trim().slice(4).trim().replace(/^(["'“«])\s*(.*?)\s*(["'”»])$/u, '$2')
      if (raw === '' || raw.toLowerCase() === 'default') {
        const { text: _, ...rest } = tune
        tune = rest
      } else if (textOk(raw)) {
        tune = { ...tune, text: raw }
        seen = { ...seen, text: dialog('text') }
      } else {
        const bad = [...new Set([...raw].filter(ch => !CHARS.includes(ch)))].join(' ')
        return { text: `The text takes 1 to ${TEXT_MAX} characters among letters, figures, space and ${CHARS.slice(63)}; got "${raw}"${bad ? ` (not available: ${bad})` : ` (${[...raw].length} characters)`}. /desktop-moebius text default goes back to ${DEFAULT_TEXT}.` }
      }
      try {
        await $.store.set('tune', tune)
        await $.store.set('seen', seen)
      } catch (error) {
        $.ui.log(String(error))
      }
      $.ui.invalidate('ui.render')
      return { text: `text: ${textOf()}.` }
    }
    const show = () =>
      Object.entries(CHOICES)
        .map(([k, vs]) => `${k}: ${opt(k) === true ? 'on' : opt(k) === false ? 'off' : String(opt(k) ?? '(default)')}  [${vs.join(', ')}]`)
        .concat([
          `text: ${textOf()}  [1 to ${TEXT_MAX} of letters, figures, space, ${CHARS.slice(63)}; default: ${DEFAULT_TEXT}]`,
          `cold: ${coldForce === undefined ? 'auto' : coldForce ? 'on' : 'off'}  [auto, on, off]`,
          `fill: ${fillForce ?? 'auto'}  [auto, 0 to 1.3; 1 = the relaunch threshold, red edges]`,
          `think: ${phaseForce === undefined ? 'auto' : ['off', 'on', 'writing'][phaseForce]}  [auto, demo, on, tool, done, off]`,
          `context: ${tokens === undefined ? 'no figure yet' : `${kilo(tokens)} tokens`} of a ${kilo(at)} relaunch threshold`,
        ])
        .join('\n')
    let text: string
    if (key === '') {
      text = `Desktop Moebius settings (/desktop-moebius <setting> <value>, /desktop-moebius reset):\n${show()}`
    } else if (key === 'reset') {
      tune = {}
      seen = {}
      coldForce = undefined
      fillForce = undefined
      phaseForce = undefined
      demo++
      text = 'Back to the plugin settings.'
    } else if (key === 'cold') {
      coldForce = value === 'on' ? 1 : value === 'off' ? 0 : undefined
      $.ui.invalidate('ui.render')
      return { text: `Cold cache: ${value === 'on' || value === 'off' ? value : 'auto'}.` }
    } else if (key === 'fill') {
      const n = Number(value)
      fillForce = value === 'auto' || value === '' || !Number.isFinite(n) ? undefined : Math.min(Math.max(n, 0), 1.3)
      $.ui.invalidate('ui.render')
      return { text: fillForce === undefined ? 'Context gauge: live.' : `Context gauge previewed at ${Math.round(fillForce * 100)}% of the ${kilo(at)} relaunch threshold (as if the context were ${kilo(fillForce * at)}).` }
    } else if (key === 'think') {
      // Only the shader's values change: the theme is not set again (that would
      // restart the scene and empty its buffers).
      if (value === 'demo') {
        const run = ++demo
        const later = (sec: number, fn: () => void) =>
          $.clock.after(sec * 1000, () => {
            if (run === demo) {
              fn()
              $.ui.invalidate('ui.render')
            }
          })
        phaseForce = 1
        for (const sec of [6, 10, 16]) {
          later(sec, () => {
            toolAt = 0
            knockAt(350)
          })
          later(sec + 0.3, () => (knocking = false))
        }
        later(21, () => (phaseForce = 2))
        later(27, () => (phaseForce = 0))
        later(32, () => (phaseForce = undefined))
      } else if (value === 'done') {
        phaseForce = undefined
        land((ms, fn) => $.clock.after(ms, fn), () => $.ui.invalidate('ui.render'))
      } else if (value === 'tool') {
        phaseForce = 1
        if (knockAt(await $.clock.now())) {
          $.clock.after(300, () => {
            knocking = false
            $.ui.invalidate('ui.render')
          })
        }
      } else {
        demo++
        phaseForce = value === 'on' ? 1 : value === 'off' ? 0 : undefined
      }
      $.ui.invalidate('ui.render')
      return {
        text: value === 'demo'
          ? 'Claude at work, 32 s demo: thinking from 0 s, tool calls at 6, 10 and 16 s, writing from 21 s, idle at 27 s, live again at 32 s.'
          : value === 'done'
            ? 'Work delivered: one ripple round the band.'
            : `Claude at work: ${phaseForce === undefined ? 'live' : ['off', 'thinking'][phaseForce]}${value === 'tool' ? ', a tool call' : ''}.`,
      }
    } else if (CHOICES[key]?.includes(value)) {
      tune = { ...tune, [key]: value }
      seen = { ...seen, [key]: dialog(key) }
      text = `${key}: ${value}.`
    } else {
      return { text: `Unknown: ${key} ${value}. ${key in CHOICES ? `Values: ${CHOICES[key]?.join(', ')}.` : `Settings: ${Object.keys(CHOICES).join(', ')}, text, cold, fill, think, reset.`}` }
    }
    rebuild()
    try {
      await $.store.set('tune', tune)
      await $.store.set('seen', seen)
      await $.theme.set(look)
    } catch (error) {
      $.ui.log(String(error))
    }
    $.ui.invalidate('ui.render')
    return { text }
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Shader, Svg } = $.ui.resolve(e)
    // The shader draws the whole scene; the still picture shows alone under Reduce
    // Motion, on an app without shaders, or when the shader is refused.
    return (
      <Shader module="./moebius-shader.ts" values={{ ...tuning, fill: isOn('gauge') ? (fillForce ?? fill) : 0, cold: coldForce ?? cold, mind: mind() }}>
        <Svg source={stillFor(textOf())} alt={`A pale band twisted once and laid out as an infinity sign, the word ${textOf()} on its left lobe and a cat's head on its right`} />
      </Shader>
    )
  })
}
