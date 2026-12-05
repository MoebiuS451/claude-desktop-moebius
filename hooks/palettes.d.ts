type Hex = `#${string}`
export type Half = {
  label: string
  accent: Hex
  danger: Hex
  success: Hex
  warning: Hex
  pro: Hex
  surfaces: [Hex, Hex, Hex, Hex]
  text: [Hex, Hex, Hex]
  glass: Hex
  user: { bg: Hex; border: Hex }
  assistant: Hex
  tool: Hex
  ribbon: { albedo: Hex; accent: Hex; warm: Hex; bg0: Hex; bg1: Hex }
}
declare global {
  var MOEBIUS_PALETTES: { night: Record<string, Half>; day: Record<string, Half> }
}
