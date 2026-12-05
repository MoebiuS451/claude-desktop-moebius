# Desktop Moebius

A Claude Code mod for the Claude desktop app: a one-sided band laid out as an infinity sign behind the conversation, its half-twist travelling round the loop as the camera sways. *MoebiuS* on one lobe, a cat on the other, an iridescent film gliding along, Cassini ovals flowing behind.

![Palettes](docs/mockup-palettes.png)

## Features

- **Context gauge**: light runs once round the loop as the context fills; past the relaunch threshold a warmer second run breathes. The cold cache frosts it.
- **Interactions**: the pointer is a second light, a click sends a pulse round the infinity, each tool call sends one too while Claude works.
- **Themes**: dark palettes `nacre`, `copper`, `prism`; light palettes `porcelain`, `linen`, `opaline`; adjustable glass over the scene.
- **Options**: deformation, camera, background, texture, size, speed, quality (shadows on/off for slower GPUs), presence, lettering. All can be changed live with `/desktop-moebius`.

## Install

```
claude plugin marketplace add MoebiuS451/claude-desktop-moebius
claude plugin install desktop-moebius@desktop-moebius
```

Then restart the Claude desktop app. Disable any other background mod first: two background mods compete for the screen.

## Tools

`tools/moebius-preview.html` is a standalone WebGL preview of the scene; `web-version/index.html` a web version.

## Status

First release (0.1.0). Fine-tuning to follow.

## License

MIT