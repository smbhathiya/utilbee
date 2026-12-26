export interface HSL {
  h: number
  s: number
  l: number
}

function toRgb(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function hexToHsl(hex: string): HSL {
  const [r, g, b] = toRgb(hex)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  const l = (max + min) / 2
  if (d === 0) return { h: 0, s: 0, l: l * 100 }
  const h =
    max === r
      ? ((g - b) / d + 6) % 6
      : max === g
        ? (b - r) / d + 2
        : (r - g) / d + 4
  return {
    h: h * 60,
    s: (d / (1 - Math.abs(2 * l - 1))) * 100,
    l: l * 100,
  }
}

export function hslToHex({ h, s, l }: HSL): string {
  const light = l / 100
  const amount = (s / 100) * Math.min(light, 1 - light)
  const channel = (n: number) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12
    const value = light - amount * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, "0")
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`.toUpperCase()
}

function luminance(hex: string) {
  const [r, g, b] = toRgb(hex).map((v) =>
    v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  )
  return r * 0.2126 + g * 0.7152 + b * 0.0722
}

/** WCAG contrast ratio, from 1 to 21. */
export function contrast(a: string, b: string) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y)
  return (light + 0.05) / (dark + 0.05)
}

/** Black or white, whichever is easier to read on `background`. */
export function readableOn(background: string) {
  return contrast(background, "#000000") >= contrast(background, "#FFFFFF")
    ? "#000000"
    : "#FFFFFF"
}
