// The Moebius palettes: the band owns the light and the hue; the thread stays quiet
// above it and spends its colour on actions only. Night grounds lean blue-black like the
// scene, day grounds are papers. One source for register.tsx, tools/mockup.html and
// tools/check-colors.mjs (a plain script, so the mockup can load it from file://).
// ribbon: the band's albedo, accent glow and warm glow, handed to the shader.
globalThis.MOEBIUS_PALETTES = {
  night: {
    // Nacre: blue-black, pearl text, the band's cyan as the action colour
    nacre: {
      label: 'Nacre',
      accent: '#5cc8d6', danger: '#ff6f6f', success: '#79d49c', warning: '#ffc86a', pro: '#b6a3ff',
      surfaces: ['#05070d', '#0a0e17', '#101521', '#161c2a'],
      text: ['#e9edf2', '#adb5c2', '#8a93a3'],
      glass: '#05070d',
      user: { bg: '#0d1a20', border: '#2d6874' },
      assistant: '#070a12', tool: '#0c111b',
      ribbon: { albedo: '#e6ded1', accent: '#5cc8d6', warm: '#ee8c5c', bg0: '#05070d', bg1: '#0f1422' },
    },
    // Copper: graphite with a violet cast, the band's warm side as the action colour
    copper: {
      label: 'Copper',
      accent: '#ec9361', danger: '#ff6b78', success: '#7ed3a0', warning: '#ffcf70', pro: '#b7a0ff',
      surfaces: ['#08070b', '#0f0d14', '#16131c', '#1d1a24'],
      text: ['#efe9e4', '#b6aeab', '#928a89'],
      glass: '#08070b',
      user: { bg: '#1c130f', border: '#7a4527' },
      assistant: '#0a090e', tool: '#110f17',
      ribbon: { albedo: '#eadccd', accent: '#7ac6cf', warm: '#ec9361', bg0: '#08070b', bg1: '#17131d' },
    },
    // Prism: deep indigo, a lilac taken from the film's iridescence
    prism: {
      label: 'Prism',
      accent: '#b49cff', danger: '#ff6f8a', success: '#73d8b0', warning: '#ffc76b', pro: '#ff9ad5',
      surfaces: ['#060610', '#0c0b1a', '#131226', '#1a1832'],
      text: ['#ecebf6', '#b1afc8', '#8f8ca8'],
      glass: '#060610',
      user: { bg: '#16122a', border: '#5b4a9e' },
      assistant: '#080816', tool: '#0e0d1f',
      ribbon: { albedo: '#e4def0', accent: '#b49cff', warm: '#ff9ac0', bg0: '#060610', bg1: '#121130' },
    },
  },
  day: {
    // Porcelain: warm white, petrol-blue ink and action
    porcelain: {
      label: 'Porcelain',
      accent: '#1d5f86', danger: '#b3261e', success: '#2b7646', warning: '#8a5a00', pro: '#6a45b8',
      surfaces: ['#ece8e0', '#f4f1eb', '#fbf9f5', '#fbf9f5'],
      text: ['#18202b', '#45505e', '#5e6875'],
      glass: '#f7f4ee',
      user: { bg: '#e3ebef', border: '#8fb0c4' },
      assistant: '#fcfbf8', tool: '#f1ede6',
      ribbon: { albedo: '#fbf8f2', accent: '#1d5f86', warm: '#b5592f', bg0: '#f3efe7', bg1: '#e3ddd1' },
    },
    // Linen: grey-beige cloth, a terracotta action, sepia ink
    linen: {
      label: 'Linen',
      accent: '#a24a22', danger: '#b8261f', success: '#2f7545', warning: '#855800', pro: '#6b46b0',
      surfaces: ['#e6e1d8', '#efebe4', '#f7f4ef', '#f7f4ef'],
      text: ['#231d18', '#524840', '#695f56'],
      glass: '#f3efe8',
      user: { bg: '#efe0d2', border: '#c48c66' },
      assistant: '#f9f7f3', tool: '#ece6dc',
      ribbon: { albedo: '#f6f0e6', accent: '#2a6f86', warm: '#a24a22', bg0: '#ece6dc', bg1: '#dcd3c4' },
    },
    // Opaline: cool milk glass, violet ink
    opaline: {
      label: 'Opaline',
      accent: '#5a3fb0', danger: '#b4232c', success: '#2a7450', warning: '#865700', pro: '#9b2f86',
      surfaces: ['#e7e8ee', '#f0f1f5', '#f9f9fb', '#f9f9fb'],
      text: ['#1b1c2a', '#474a5f', '#5f6277'],
      glass: '#f4f5f8',
      user: { bg: '#e6e1f4', border: '#a596d6' },
      assistant: '#fbfbfd', tool: '#ecedf3',
      ribbon: { albedo: '#f8f8fc', accent: '#5a3fb0', warm: '#c0607e', bg0: '#eef0f5', bg1: '#dcdfe9' },
    },
  },
}
