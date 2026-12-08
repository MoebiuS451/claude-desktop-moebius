# Desktop Moebius
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Open Source](https://img.shields.io/badge/Open%20Source-yes-brightgreen.svg)](https://github.com/MoebiuS451/claude-desktop-moebius)
[![Claude Code mod](https://img.shields.io/badge/Claude%20Code-mod-d97757.svg)](https://code.claude.com/docs/en/plugins)
[![Version](https://img.shields.io/badge/version-0.1.8-blue.svg)](.claude-plugin/plugin.json)
[![Claude desktop](https://img.shields.io/badge/app-Claude%20desktop-555.svg)](#install)
[![Light + dark](https://img.shields.io/badge/theme-light%20%2B%20dark-8a6d3b.svg)](#light-and-dark)

*A one-sided band laid out as an infinity sign behind the Claude desktop app, its half-twist travelling round the loop.* A Claude Code mod.

English | [Français](README.fr.md)

![The mod behind a conversation: on the left in dark mode (Nacre), on the right in light mode (Porcelain); the band crosses itself at the centre, MoebiuS on its left lobe, a cat on its right](docs/preview.png)

![The band in motion: the half-twist travels round the infinity while the camera sways (12 s played at 3x)](docs/moebius.gif)

Higher quality, same view (5.6 MB): [docs/moebius-hq.gif](docs/moebius-hq.gif)

**Try it in a browser**: [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-moebius/main/web-version/index.html) plays the scene live in a page and follows the system's light or dark mode; the pointer is a second light, a click sends a pulse round the loop.

## What it does

- **A true Möbius band.** One side, one edge: a pale band laid out as Bernoulli's lemniscate, with a single half-twist gathered in one place and travelling round the loop (one turn in about 24 s). At the crossing one strand passes over the other and casts its shadow on it.
- **A band that answers the camera.** The camera sways like a pendulum and the band changes with it: the lobe on the camera's side swells (`lobe`), a wave of width runs along it (`swell`), or the lobes fold away (`fold`).
- **Moving textures.** An iridescent film glides along the band (`film`), or soft coloured bands, or a fine engraving. Under the word and under the cat, tinted caustics ripple.
- **A word and a cat.** *MoebiuS* on the left lobe, in a bold geometric lettering, and the cat of [usage-cadence](https://github.com/MoebiuS451/claude-usage-cadence) on the right one, bobbing, flicking an ear, twitching its whiskers. Both are turned so they never read mirrored nor upside down, whichever side of the band faces you. The word can be changed (`text`), or show a live figure: the context, the model, the project, the time or the date (`word`, see [Settings](#settings)).
- **A living background.** Cassini ovals, the infinity's own family of curves, flow outward behind the band; or a slow coloured mist, drifting dust, a plain gradient.
- **The context gauge.** Both edges of the band glow along its whole length, and their colour follows the thread's context against the relaunch threshold (Opus ~250K, Sonnet ~200K tokens, Haiku 70% of the window): the accent colour first, warm from about 70%, red at the threshold, where it breathes. It reads wherever the band shows. `/desktop-moebius` with no argument reports the real context, in thousands of tokens.
- **Cold cache.** After an hour without a request (the prompt cache's lifetime) the band is desaturated and frosted, its edges glazed, almost still; the cat falls asleep and three Zs rise. The next request brings it back.
- **The pointer.** It is a second light on the band, its glint following you. A click sends a pulse round the infinity.
- **Claude at work.** While Claude thinks, writes or calls tools, the twist travels faster, the film flows faster and a pulse like a click's runs round the band, loop after loop, starting again at each tool call. When the work is delivered, a fast ripple runs once round.
- **The app's light or dark mode, followed**: porcelain on warm paper in light mode, with dark ink for the word and the cat.

## The conversation over the band

Each background bare, then under a mock thread with the `transparent` glass (the app's own layout differs in detail): dark (Nacre) in the first two rows, light (Porcelain) in the last two; from left to right Cassini ovals, mist, dust, plain.

![The four backgrounds, cassini, mist, dust and plain, in four rows: bare in dark mode, under a mock conversation in dark mode, bare in light mode, under a mock conversation in light mode](docs/mockup-backgrounds.png)

The six palettes, three dark and three light, each over its own render of the band:

![The palettes: Nacre, Copper and Prism in dark mode, Porcelain, Linen and Opaline in light mode](docs/mockup-palettes.png)

## The band's variants

Deformations, textures and camera, without the app:

![Eight renders of the band: deform none, lobe, swell and fold; texture film, bands and engraving; camera drift](docs/rings.png)

The word on the band, set with `text` (long words are set smaller so they stay on their lobe), or a live figure chosen with `word`:

![The band with, on its left lobe, MoebiuS, Claude Code and Noël à Paris, then the live figures: context 142K, model Opus 5.5, time 14:32](docs/texts.png)

## Install

Requirements: Claude Code 2.1.335 or later (the version it was built and checked with), through the Claude desktop app or the CLI, and a GPU that plays theme shaders. The repository is public: no GitHub account is needed. The plugin is named `desktop-moebius`; it is listed, with the other Desktop themes, in the `moebius451` marketplace, `MoebiuS451/claude-plugins`.

Already installed from this repository's own marketplace (`desktop-moebius@desktop-moebius`)? It keeps working and updating; to move to `moebius451`, uninstall it, then install as below (your settings are kept by the plugin's name).

### In the Claude desktop app (Code tab)

`/plugin` does not run in the desktop app's prompt box: install through the app's menus.

1. Click **+** next to the prompt box, then **Plugins**.
2. Choose **Add marketplace** and enter `MoebiuS451/claude-plugins`.
3. Choose **Add plugin**, then **desktop-moebius**, and accept the user scope.
4. Quit the app completely (including its notification-area icon) and reopen it: each thread keeps the plugin version it started with.

### In a terminal (PowerShell, or a shell on macOS or Linux)

1. Add the marketplace:

```
claude plugin marketplace add MoebiuS451/claude-plugins
```

2. Install the plugin (user scope):

```
claude plugin install desktop-moebius@moebius451
```

3. Check:

```
claude plugin list
```

Expected: `desktop-moebius@moebius451`, `Scope: user`, `Status: enabled`.

4. Quit the Claude app completely and reopen it, or start a new terminal session.

Installed at the user scope from a terminal, the mod also loads in the desktop app's threads.

**Inside a Claude Code terminal session**, the same in one line: `/plugin install desktop-moebius --marketplace MoebiuS451/claude-plugins`. If you use the two `/plugin` commands instead (`/plugin marketplace add …`, then `/plugin install …`), send them **one at a time**: wait for the first to finish (answer `y` to *Add marketplace?*); pasted together, the second line is not run.

Use one background mod at a time: turn off any other background theme.

### Update

```
claude plugin marketplace update moebius451
```

```
claude plugin update desktop-moebius@moebius451
```

Then restart the app. The **Update** button on the plugin's page in the desktop app compares with the local copy of the marketplace, not with GitHub: it stays greyed out until the first command above has run.

### Uninstall

```
claude plugin uninstall desktop-moebius@moebius451
```

## Settings

Two ways to change them:

1. **The settings dialog.** Desktop app: click **+** next to the prompt box, **Plugins**, then **desktop-moebius** and its settings; save, then start a new thread. Terminal session: `/plugin`, **Installed**, **desktop-moebius**, **Configure**. From a shell: `claude plugin configure desktop-moebius@moebius451`. These are kept by Claude Code and apply to every new thread.
2. **The command, live.** In any thread, `/desktop-moebius` lists the settings, their current values and the thread's context; `/desktop-moebius <setting> <value>` changes one at once, for example `/desktop-moebius night copper`, `/desktop-moebius background mist`, `/desktop-moebius text Claude Code`. The change is kept by the mod across threads; the latest change wins: saving another value for that setting in the dialog takes over again, and `/desktop-moebius reset` drops every command change. Previews for the thread only: `/desktop-moebius cold on` (the cold cache), `/desktop-moebius fill 1.2` (the gauge past the threshold), `/desktop-moebius think done` (the delivery ripple), `/desktop-moebius think demo` (a 32 s turn: thinking, tool calls at 6, 10 and 16 s, writing); `auto` goes back to live.

| Setting (command name) | Values (default in bold) | What it does |
| :-- | :-- | :-- |
| Light or dark (`mode`) | **auto**, dark, light | auto follows the app. dark or light forces one, with a glass tinted to its palette. |
| Dark palette (`night`) | **nacre**, copper, prism | nacre: blue-black, pearl text, the band's cyan as the action colour. copper: graphite, a copper action colour. prism: deep indigo, a lilac from the film. |
| Light palette (`day`) | **porcelain**, linen, opaline | porcelain: warm white, petrol-blue ink. linen: grey-beige cloth, terracotta. opaline: cool milk glass, violet ink. |
| Glass (`veil`) | transparent, **clear**, normal, frosted | How much the glass hides the scene behind the conversation: 0.30, 0.45, 0.62, 0.78. |
| Deformation (`deform`) | none, **lobe**, swell, fold | How the band changes with the view (see the renders above). |
| Camera (`camera`) | **pendulum**, drift | pendulum: a slow sway that keeps the infinity in view. drift: a wandering view that comes closer and moves away. |
| Background (`background`) | **cassini**, mist, dust, plain | Cassini ovals flowing outward, a coloured mist, dust at three depths, a gradient. |
| Texture (`texture`) | **film**, bands, engraving | An iridescent film, soft coloured bands, fine lines along the band. |
| Size (`size`) | **large**, medium | large: the lobes reach out past the conversation's column, past the glass of the text. medium: a smaller infinity, mostly behind the column. |
| Speed (`speed`) | slow, **normal**, fast, still | How fast the twist travels and the camera sways; still holds them. |
| Quality (`quality`) | **high**, low | low: no shadows, for a slower GPU. |
| Presence (`presence`) | **100**, 70, 50, 30 | How much of the band shows over its ground, in percent. |
| Context gauge (`gauge`) | **on**, off | The colour glowing on the band's edges. |
| Pointer light (`pointer`) | **on**, off | The pointer as a second light, the pulse on click. |
| Claude at work (`thinking`) | **on**, off | The faster twist and flow while Claude works, the running pulse, the ripple at delivery. |
| Lettering (`lettering`) | **on**, off | The word and the cat on the band. |
| Text (`text`) | **MoebiuS** | The word on the left lobe: 1 to 16 characters among letters, figures, space, `- _ . , ! ? ' : ( ) / +` and the French accents `é è ê ë à â ç î ï ô ù û ü É È Ê À Ç`; case kept, quotes round it taken off. Past about nine letters it is set smaller. `/desktop-moebius text default` goes back to MoebiuS. |
| Text size (`textsize`) | **small**, medium, full | The word on the left lobe: small is 55% of full, medium 75%. |
| Word shown (`word`) | **text**, context, model, project, time, date | What the left lobe shows: the `text` setting, or a live figure: the thread's context in thousands of tokens (`142K`), the model (`Opus 5.5`), the project folder's name, the time (`14:32`), the date (`07/12/2026`). Characters the font lacks are left out, 16 at most. |

In the dialog the four switches are check boxes; in the command they take `on` or `off`.

### Light and dark

With `mode` at **auto** (the default) the mod follows the light or dark mode chosen in the app and never imposes one: dark mode shows a pearl band on blue-black, light mode a porcelain band on warm paper, the word and the cat in dark ink. Switching the app's mode switches the scene at once, with no restart. Each pair of palettes has its dark and its light half; in auto the glass is the app's own. `dark` or `light` forces one mode whatever the app shows, with a glass tinted to the palette.

## How it works

`hooks/moebius-shader.ts` is written in the app's shader language and checked by `claude plugin validate`. Each frame a small buffer lays the band's 257 cross-sections (both edges and the normal), with the half-twist and the deformation of the moment; the band is then rasterised as 256 segments of triangles, the strand that crosses under first, the one that passes over last, with soft shadows on the ground and on the lower strand. The lettering is a stroke font (93 characters, accents drawn by the shader over their base letter) turned into a distance field in a buffer, laid again only when the text changes; the cat is redrawn every frame so it can move. The validator rates it *runs on any GPU*; its worst case is about 9 ms a frame on a fast GPU, and the prototype measured 1.4 ms a frame at 1440p on a real GPU. Weak GPUs show a still vector picture instead (`hooks/scene.ts`), as does Reduce Motion. The shader learns the app's light or dark mode by reading a corner of that picture, whose ground follows the mode.

The app hands a theme shader only eight numbers, all of them already in use; a custom text therefore travels inside the still picture, as a row of small coloured cells under the message box that the shader reads back (five grey cells first, so the shader reads the levels as the app hands the picture over, then one code per character, five levels of red, green and blue). The cells only show where the still picture does, under the glass. The default text sends none. The Claude mobile apps do not install plugins.

`hooks/register.tsx` builds the theme with `makeColors`, measures the context against the relaunch threshold, answers `/desktop-moebius`, and keeps the time of the last request per session, and the command's settings, in the mod's own store (`$.store`). It reads the modification time of the session transcript (never its content), and makes no network call, runs no process, writes no file.

`tools/moebius-preview.html` is a WebGL2 copy of the shader for renders outside the app (`?text=`, `?bg=`, `?def=`, `?tex=`, `?light=1`…): `moebius-shoot.ps1` shoots a frame in headless Edge, `make-docs.ps1` and `mockups.ps1` render the pictures above through `mockup.html` and `tile.py`, `make-gif.ps1` the animation, `make-web.ps1` builds `web-version/index.html`. `gen-font.mjs` writes the lettering's tables into the shader and the preview; `gen-tables.mjs` the band's arc length.

## Credits and licence

- Author: **Olivier BERTHIER Msc** ([MoebiuS451](https://github.com/MoebiuS451)).
- Code: MIT, © Olivier BERTHIER Msc 2026. See [LICENSE](LICENSE).
- Geometry: the Möbius band (August Ferdinand Möbius and Johann Benedict Listing, 1858), Bernoulli's lemniscate (Jacob Bernoulli, 1694) and Cassini's ovals (Giovanni Domenico Cassini, 1680). No third-party data, image, font or code is embedded.
- `hooks/make-colors.js`: colour helper from the Claude Code plugin-authoring skill.

## Links

- Repository: [MoebiuS451/claude-desktop-moebius](https://github.com/MoebiuS451/claude-desktop-moebius)
- Live web version: [web-version/index.html](https://raw.githack.com/MoebiuS451/claude-desktop-moebius/main/web-version/index.html)
- Other Claude desktop themes by the same author: [claude-desktop-event-horizon](https://github.com/MoebiuS451/claude-desktop-event-horizon), [claude-desktop-fourfiveone](https://github.com/MoebiuS451/claude-desktop-fourfiveone), [claude-desktop-blue-marble](https://github.com/MoebiuS451/claude-desktop-blue-marble), [claude-desktop-matrix-rain](https://github.com/MoebiuS451/claude-desktop-matrix-rain)
- Claude Code: [plugins](https://code.claude.com/docs/en/plugins), [plugin marketplaces](https://code.claude.com/docs/en/plugin-marketplaces), [discover plugins](https://code.claude.com/docs/en/discover-plugins)
