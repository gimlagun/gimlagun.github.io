// Draws the pictures at the top of the sport pages, in public/pictures: the character doing the sport.
// Run it again when the character or its colors change, and commit what it writes.
//   npx vite-node tools/sportPictures.ts
// She stands on a flat floor in a skiing stance, and the whole picture turns to the angle of the slope.
import { mkdirSync, writeFileSync } from 'node:fs'
import { add, lerp, unit, type Gear, type V3 } from '@/lib/character/body'
import { draw, projector, type Shape } from '@/lib/character/draw'
import { perform, type Key } from '@/lib/character/perform'

const camera = { yaw: 38, pitch: 12 }
const SLOPE = 17
/** The camera already shows the skis tilted by this much, since it looks from above and from the side. */
const SEEN =
  (Math.atan(Math.tan((camera.yaw * Math.PI) / 180) * Math.sin((camera.pitch * Math.PI) / 180)) *
    180) /
  Math.PI
const STANCE = 0.17
const ANKLE = 0.13

const key: Key = {
  t: 0,
  hip: [0.17, 0, 0.66],
  pelvis: { pitch: 38 },
  chest: { pitch: 46 },
  face: { pitch: 8 },
  // From the neck along the chest: forward, left, up.
  hands: { L: [0.4, 0.27, -0.06], R: [0.4, -0.27, -0.06] },
  elbows: { L: [0.35, -0.75, -0.7], R: [0.35, 0.75, -0.7] },
  feet: { L: [0.06, -STANCE, ANKLE], R: [-0.04, STANCE, ANKLE] },
  toes: { L: [-1, 0, 0], R: [-1, 0, 0] },
  knees: [-1, 0, 0.2],
}

const gear: (Gear & { paint: 'ski' | 'skiTip' | 'boot' | 'pole' | 'glove' })[] = []
const body = perform({ keys: [key], handsOnChest: true, grips: true }, 0)
for (const side of ['L', 'R'] as const) {
  const { end, mid } = body.legs[side]
  const y = end[1]
  const x = end[0]
  const top = 0.03
  // Seen behind the boot that stands on it.
  const across: V3 = [0, 1, 0]
  const ski = { kind: 'slab', across, wide: 0.1, thick: 0.022, back: 0.16 } as const
  gear.push({ ...ski, a: [x + 0.72, y, top], b: [x - 0.72, y, top], paint: 'ski' })
  // The tip curves up in short pieces.
  const curl = [
    [0.7, 0],
    [0.78, 0.008],
    [0.85, 0.03],
    [0.91, 0.068],
    [0.95, 0.115],
  ] as const
  curl.slice(1).forEach(([far, up], i) => {
    const [near, low] = curl[i] as readonly [number, number]
    gear.push({ ...ski, a: [x - near, y, top + low], b: [x - far, y, top + up], paint: 'skiTip' })
  })
  gear.push({
    kind: 'rod',
    a: lerp(end, mid, 0.02),
    b: lerp(end, mid, 0.42),
    r: 0.06,
    back: -0.12,
    paint: 'boot',
  })
  const arm = body.arms[side]
  const palm = lerp(arm.end, arm.tip, 0.5)
  // The poles trail back, clear of the legs.
  const out = side === 'L' ? -1 : 1
  const way = unit([0.8, 0.16 * out, -0.62] as V3)
  gear.push({
    kind: 'rod',
    a: add(palm, way, -0.09),
    b: add(palm, way, 0.94),
    r: 0.011,
    back: 0.05,
    paint: 'pole',
  })
  gear.push({
    kind: 'rod',
    a: add(palm, way, 0.85),
    b: add(palm, way, 0.87),
    r: 0.026,
    back: 0.05,
    paint: 'pole',
  })
  gear.push({ kind: 'rod', a: arm.end, b: arm.tip, r: 0.05, back: -0.03, paint: 'glove' })
}
body.gear = gear

const light = {
  shirt: '#4f46e5',
  front: '#a5b4fc',
  sleeve: '#3f37c9',
  trousers: '#1e1b4b',
  boot: '#f59e0b',
  helmet: '#f59e0b',
  strap: '#1e1b4b',
  lens: '#1e1b4b',
  shine: '#a5b4fc',
  skin: '#c68658',
  hair: '#2a1a1f',
  far: '#c9cbe0',
  ski: '#6366f1',
  skiEdge: '#312e81',
  skiTip: '#f59e0b',
  pole: '#4b5563',
  glove: '#1e1b4b',
  sky: '#bfd8f6',
  mountain: '#8fadd6',
  peak: '#ffffff',
  hill: '#dbe8f7',
  snow: '#ffffff',
  shade: '#c3d5ec',
  tree: '#35577f',
}
type Colors = typeof light
/** By night: dim snow, and light trousers, as the character wears in the dark theme. */
const dark: Colors = {
  ...light,
  shirt: '#6d6af0',
  front: '#c7d2fe',
  sleeve: '#5a55e0',
  trousers: '#e5e7f5',
  boot: '#fbbf24',
  helmet: '#fbbf24',
  hair: '#5b3a35',
  far: '#2b2c44',
  ski: '#a5b4fc',
  skiEdge: '#4338ca',
  skiTip: '#fbbf24',
  pole: '#cbd5e1',
  glove: '#c7cbe6',
  sky: '#171c33',
  mountain: '#2a3659',
  peak: '#7f92bd',
  hill: '#35446d',
  snow: '#4a5b88',
  shade: '#3a4970',
  tree: '#3a5480',
}

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const blend = (a: string, b: string, k: number) =>
  `#${hex(a)
    .map((v, i) =>
      Math.round(v + ((hex(b)[i] as number) - v) * k)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`

const cam = projector(camera)
/** A strip round the head, `up` from its middle, between two angles from the nose. */
function strip(up: number, from: number, to: number, r: number): string {
  const { f, l, u } = body.face
  const points = Array.from({ length: 25 }, (_, i) => {
    const a = ((from + ((to - from) * i) / 24) * Math.PI) / 180
    const way = add(add([0, 0, 0], f, Math.cos(a)), l, Math.sin(a))
    return { at: cam.to(add(add(body.head, way, r), u, up)), seen: cam.facing(way) > 0.18 }
  }).filter((point) => point.seen)
  return `M${points.map(({ at }) => `${at.x.toFixed(4)} ${at.y.toFixed(4)}`).join('L')}`
}
const line = (d: string, color: string, width: number, cap = 'round') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="${cap}" stroke-linejoin="round"/>`
const ground = cam.to([0, 0, 0])
const nape = cam.to(add(add(body.head, body.face.f, -0.115), body.face.u, -0.075))
const shapes = draw(body, camera).map((shape) =>
  // Low, where it comes out of the helmet.
  shape.id === 'bun'
    ? {
        ...shape,
        d: `M${nape.x - 0.045} ${nape.y}a0.045 0.045 0 1 1 0.09 0a0.045 0.045 0 1 1 -0.09 0z`,
      }
    : shape,
)

/** The skier on a slope, going down to the left. */
function skiing(colors: Colors): string {
  const PARTS: [RegExp, string][] = [
    [/^(seat|thigh|short|shin)/, colors.trousers],
    [/^shirt/, colors.shirt],
    [/^front/, colors.front],
    [/^(sleeve|upper|fore)/, colors.sleeve],
    [/^shoe/, colors.boot],
    [/^bun/, colors.hair],
    [/^hair/, colors.helmet],
    [/^(neck|face|nose)/, colors.skin],
  ]
  function paint({ id, d, stroke }: Shape): string {
    let fill: string
    const piece = /^gear(\d+)(.*)$/.exec(id)
    if (piece) {
      const index = Number(piece[1])
      const item = gear[index] as (typeof gear)[number]
      fill = item.paint === 'ski' && !piece[2] ? colors.skiEdge : colors[item.paint]
      if (index >= gear.length / 2 && !item.paint.startsWith('ski'))
        fill = blend(fill, colors.far, 0.3)
    } else {
      fill = PARTS.find(([part]) => part.test(id))?.[1] ?? colors.shirt
      if (/^(thigh|short|shin|shoe|sleeve|upper|fore)R$/.test(id))
        fill = blend(fill, colors.far, 0.3)
    }
    const wide = id === 'hair' ? 0.03 : id === 'face' ? 0.026 : stroke
    return `<path d="${d}" fill="${fill}"${wide ? ` stroke="${fill}" stroke-width="${wide}" stroke-linejoin="round"` : ''}/>`
  }

  const goggles =
    line(strip(0.088, 0, 100, 0.07), colors.helmet, 0.06) +
    line(strip(0.035, 0, 170, 0.125), colors.strap, 0.03, 'butt') +
    line(strip(0.035, -58, 58, 0.113), '#ffffff', 0.088) +
    line(strip(0.035, -56, 56, 0.114), colors.lens, 0.062) +
    line(strip(0.048, 12, 38, 0.116), colors.shine, 0.014)

  // The head is drawn whole, so the goggles go right after it.
  const last = Math.max(...shapes.map(({ id }, i) => (/^(hair|face|nose|neck)$/.test(id) ? i : -1)))
  const figure = shapes.map((shape, i) => paint(shape) + (i === last ? goggles : '')).join('\n')

  // A thin shadow under each ski.
  const shade = (['L', 'R'] as const)
    .map((k) => {
      const { x, y } = cam.to([(body.legs[k].end[0] as number) + 0.02, body.legs[k].end[1], -0.01])
      return `<ellipse transform="translate(${x} ${y}) rotate(${-SEEN})" rx="0.8" ry="0.06" fill="${colors.shade}"/>`
    })
    .join('')
  const person = (x: number, y: number, size: number) =>
    `<g transform="translate(${x} ${y}) rotate(${SEEN - SLOPE}) scale(${size}) translate(${-ground.x} ${-ground.y})">
    ${shade}${figure}</g>`

  const tree = (x: number, y: number, s: number) =>
    `<path transform="translate(${x} ${y}) scale(${s})" d="M0-90 20-55H10L30-25H15L36 8H5V22H-5V8H-36L-15-25H-30L-10-55H-20Z" fill="${colors.tree}"/>`
  const [width, height, x, y, size] = [1250, 530, 660, 400, 270] as const
  // The snow goes through the feet, at the angle of the slope. She goes down to the left.
  const rise = Math.tan((SLOPE * Math.PI) / 180)
  const snow = (px: number, drop = 0) => y - 0.1 * size + (x - px) * rise + drop
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<rect width="${width}" height="${height}" fill="${colors.sky}"/>
<g transform="translate(0 ${height - 530})">
<path d="M0 330 130 210 230 280 400 110 540 250 640 180 800 320 930 190 1060 290 1160 220 1250 300V530H0Z" fill="${colors.mountain}"/>
<path d="M400 110 470 180 430 200 405 175 375 205 335 175ZM130 210 172 239 140 250 122 236 100 252 92 245ZM640 180 690 224 655 232 632 214 604 226 590 215ZM930 190 975 224 945 236 925 220 898 236 890 230Z" fill="${colors.peak}"/>
<path d="M0 400C180 330 330 350 520 395S900 440 1250 340V530H0Z" fill="${colors.hill}"/></g>
${tree(width * 0.9, snow(width * 0.9, 0), 1.1)}${tree(width * 0.97, snow(width * 0.97, 8), 0.85)}
<path d="M0 ${snow(0)} L${width} ${snow(width)} V${height} H0Z" fill="${colors.snow}"/>
${person(x, y + 12, size)}
</svg>
`
}

mkdirSync('public/pictures', { recursive: true })
// Three decimals are less than a pixel, also for the parts that are drawn in metres.
const save = (name: string, svg: string) =>
  writeFileSync(
    `public/pictures/${name}.svg`,
    svg.replace(/\d+\.\d{4,}/g, (n) => String(Number(Number(n).toFixed(3)))),
  )
save('skiing', skiing(light))
save('skiing-dark', skiing(dark))
