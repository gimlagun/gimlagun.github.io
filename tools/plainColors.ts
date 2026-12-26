// The picture renderer knows neither CSS variables, `oklch()` nor `color-mix()`, so the app's colors
// are worked out before it sees them.

/** The variables of the light theme in `index.css`. */
export function lightTheme(css: string): Map<string, string> {
  const root = /\n:root \{([\s\S]*?)\n\}/.exec(css)?.[1]
  if (!root) throw new Error('index.css has no :root colors')
  return new Map(
    [...root.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name = '', value = '']) => [name, value]),
  )
}

type Rgb = [number, number, number]

const toHex = (rgb: Rgb) =>
  `#${rgb.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('')}`

function fromHex(hex: string): Rgb {
  const parts = /^#(..)(..)(..)$/.exec(hex)
  if (!parts) throw new Error(`Not a plain color: ${hex}`)
  return [1, 2, 3].map((i) => parseInt(parts[i] ?? '', 16)) as Rgb
}

function oklchToHex(lightness: number, chroma: number, hue: number): string {
  const angle = (hue * Math.PI) / 180
  const [a, b] = [chroma * Math.cos(angle), chroma * Math.sin(angle)]
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear: Rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  return toHex(
    linear.map((part) => {
      const c = Math.min(1, Math.max(0, part))
      return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)
    }) as Rgb,
  )
}

/** Works out the mixes that hold only plain colors. */
const mixOnce = (svg: string) =>
  svg.replace(
    /color-mix\(in srgb, (#\w{6}) (\d+)%, (#\w{6})\)/g,
    (_, one: string, percent: string, other: string) => {
      const [a, b] = [fromHex(one), fromHex(other)]
      const share = Number(percent) / 100
      return toHex(a.map((part, i) => part * share + (b[i] ?? 0) * (1 - share)) as Rgb)
    },
  )

/** An SVG with every color of the theme written as a plain hex one. */
export function withPlainColors(svg: string, theme: ReadonlyMap<string, string>): string {
  let plain = svg
    .replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
      const value = theme.get(name)
      if (!value) throw new Error(`index.css has no ${name}`)
      return value
    })
    .replace(/oklch\(([\d.]+)% ([\d.]+) ([\d.]+)\)/g, (_, l: string, c: string, h: string) =>
      oklchToHex(Number(l) / 100, Number(c), Number(h)),
    )
    .replace(/\bwhite(?= \d+%)/g, '#ffffff')
  // A mix can hold another one, so they are worked out from the inside.
  for (let next = mixOnce(plain); next !== plain; next = mixOnce(plain)) plain = next

  const left = /(?:var|oklch|color-mix)\([^"]*/.exec(plain)
  if (left) throw new Error(`Cannot draw the color ${left[0]}`)
  return plain
}
