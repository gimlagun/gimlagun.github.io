// The picture of the padel and tennis page: a forehand volley at the net.
// She is posed facing left with the racket in her left hand, which is the one near the viewer, and the
// whole picture is then mirrored: she ends up right-handed and facing right.
import { add, cross, lerp, unit, type Gear, type V3 } from '@/lib/character/body'
import { draw, projector, type Shape } from '@/lib/character/draw'
import { perform, type Key } from '@/lib/character/perform'
import { blend, line, stripOf } from './shared'

const camera = { yaw: 20, pitch: 12 }
const cam = projector(camera)
const [WIDTH, HEIGHT] = [1250, 530]
/** Pixels for a metre, and where the floor under her is, from the right before the mirror. */
const SIZE = 262
const AT = { x: 710, y: 466 }

const key: Key = {
  t: 0,
  hip: [0.02, 0, 0.74],
  pelvis: { yaw: 25, pitch: 10 },
  chest: { yaw: 38, pitch: 16 },
  face: { yaw: 8, pitch: 8 },
  hands: { L: [-0.62, -0.3, 1.12], R: [-0.46, 0.4, 0.92] },
  elbows: { L: [0.5, -0.3, -0.8], R: [0.6, 0.2, -0.8] },
  feet: { L: [0.42, -0.16, 0], R: [-0.42, 0.12, 0.085] },
  toes: { L: [-0.85, -0.5, 0], R: [-1, -0.1, 0] },
  knees: { L: [-1, -0.45, 0], R: [-1, -0.1, 0.1] },
  heels: { L: 38 },
}

const gear: (Gear & { paint: 'frame' | 'strings' | 'grip' | 'band' })[] = []
const body = perform({ keys: [key], onBall: ['L'], grips: true }, 0)

// The racket goes on from the hand, up and forward. Its strings face the net and a little the viewer.
const palm = lerp(body.arms.L.end, body.arms.L.tip, 0.5)
const way = unit([-0.5, -0.05, 0.8] as V3)
const wide = unit(cross(way, unit([-0.6, -0.8, -0.2] as V3)))
const on = (far: number, side: number) => add(add(palm, way, far), wide, side)
const HEAD = { far: 0.45, long: 0.17, wide: 0.128 }
const rim = (angle: number, share = 1) =>
  on(HEAD.far + HEAD.long * share * Math.cos(angle), HEAD.wide * share * Math.sin(angle))
// Every string ends at the rim.
for (const k of [-3, -2, -1, 0, 1, 2, 3]) {
  const [side, far] = [(k / 4) * HEAD.wide, (k / 4) * HEAD.long]
  const reach = Math.sqrt(1 - (k / 4) ** 2)
  const string = { kind: 'rod', r: 0.0028, back: -0.3, paint: 'strings' } as const
  gear.push({
    ...string,
    a: on(HEAD.far - HEAD.long * reach, side),
    b: on(HEAD.far + HEAD.long * reach, side),
  })
  gear.push({
    ...string,
    a: on(HEAD.far + far, -HEAD.wide * reach),
    b: on(HEAD.far + far, HEAD.wide * reach),
  })
}
const hoop = Array.from({ length: 33 }, (_, i) => rim((i / 32) * 2 * Math.PI))
gear.push({ kind: 'band', points: hoop, r: 0.012, back: -0.35, paint: 'frame' })
for (const side of [-1, 1]) {
  const a = on(0.15, 0)
  gear.push({ kind: 'rod', a, b: rim(side * 2.45), r: 0.011, back: -0.35, paint: 'frame' })
}
gear.push({ kind: 'rod', a: on(-0.07, 0), b: on(0.16, 0), r: 0.017, back: 0.03, paint: 'grip' })
for (const side of ['L', 'R'] as const) {
  const { mid, end } = body.arms[side]
  const [a, b] = [lerp(mid, end, 0.78), lerp(mid, end, 0.94)]
  gear.push({ kind: 'rod', a, b, r: 0.037, back: -0.08, paint: 'band' })
}
body.gear = gear

export const light = {
  shirt: '#4f46e5',
  front: '#a5b4fc',
  sleeve: '#3f37c9',
  shorts: '#1e1b4b',
  shoe: '#f59e0b',
  band: '#f59e0b',
  skin: '#c68658',
  hair: '#2a1a1f',
  far: '#c9cbe0',
  frame: '#1e1b4b',
  strings: '#ffffff',
  grip: '#f59e0b',
  ball: '#d9f045',
  seam: '#ffffff',
  trail: '#ffffff',
  sky: '#bfd8f6',
  trees: '#8fadd6',
  fence: '#35577f',
  around: '#7fb0a0',
  court: '#6f97d3',
  lines: '#ffffff',
  shade: '#5a80ba',
  net: '#35577f',
  post: '#1e1b4b',
}
type Colors = typeof light
/** By night: a dim court, and light shorts, as the character wears in the dark theme. */
export const dark: Colors = {
  ...light,
  shirt: '#6d6af0',
  front: '#c7d2fe',
  sleeve: '#5a55e0',
  shorts: '#e5e7f5',
  shoe: '#fbbf24',
  band: '#fbbf24',
  hair: '#5b3a35',
  far: '#2b2c44',
  frame: '#e5e7f5',
  strings: '#a9b6d8',
  grip: '#fbbf24',
  seam: '#7c8a2a',
  trail: '#8fa3d0',
  sky: '#171c33',
  trees: '#2a3659',
  fence: '#4a5f8f',
  around: '#2b4a52',
  court: '#35446d',
  lines: '#9fb0d6',
  shade: '#293659',
  net: '#8a9cc6',
  post: '#c7cbe6',
}

const strip = stripOf(body, cam)
const shapes = draw(body, camera)

const PARTS: [RegExp, keyof Colors][] = [
  [/^(seat|short)/, 'shorts'],
  [/^shirt/, 'shirt'],
  [/^front/, 'front'],
  [/^sleeve/, 'sleeve'],
  [/^shoe/, 'shoe'],
  [/^(bun|hair)/, 'hair'],
]

function figure(colors: Colors): string {
  const paint = ({ id, d, stroke }: Shape): string => {
    const piece = gear[Number(/^gear(\d+)/.exec(id)?.[1] ?? -1)]
    let fill = colors[piece?.paint ?? PARTS.find(([part]) => part.test(id))?.[1] ?? 'skin']
    // The limbs on the far side are paler.
    if (/^(thigh|short|shin|shoe|sleeve|upper|fore)R$/.test(id) || id === `gear${gear.length - 1}`)
      fill = blend(fill, colors.far, 0.3)
    const edge = stroke ? ` stroke="${fill}" stroke-width="${stroke}" stroke-linejoin="round"` : ''
    return `<path d="${d}" fill="${fill}"${edge}/>`
  }
  const headband = line(strip(0.045, -60, 200, 0.106), colors.band, 0.034, 'butt')
  const last = Math.max(...shapes.map(({ id }, i) => (/^(hair|face|nose|neck)$/.test(id) ? i : -1)))
  return shapes.map((shape, i) => paint(shape) + (i === last ? headband : '')).join('\n')
}

/** A line through places on the court, in metres. */
const path = (...points: V3[]) =>
  `M${points
    .map(cam.to)
    .map(({ x, y }) => `${x} ${y}`)
    .join('L')}`

/** She hits the ball to the right, over the net. */
export function tennis(colors: Colors): string {
  const NET = { x: -1.95, near: -0.95, far: 4, high: 0.91 }
  const mesh: string[] = []
  for (let y = NET.near; y < NET.far; y += 0.13)
    mesh.push(path([NET.x, y, 0.06], [NET.x, y, NET.high]))
  for (let z = 0.1; z < NET.high; z += 0.11)
    mesh.push(path([NET.x, NET.near, z], [NET.x, NET.far, z]))
  const net =
    line(mesh.join(''), colors.net, 0.007) +
    line(
      path([NET.x, NET.near, NET.high], [NET.x, NET.far, NET.high]),
      colors.lines,
      0.055,
      'butt',
    ) +
    line(path([NET.x, NET.near, 0], [NET.x, NET.near, NET.high + 0.04]), colors.post, 0.06)

  const shade = [body.legs.L.end, body.legs.R.end, body.hip]
    .map(([x, y], i) => {
      const at = cam.to([x - 0.05, y, 0])
      return `<ellipse cx="${at.x}" cy="${at.y}" rx="${i === 2 ? 0.5 : 0.22}" ry="0.05" fill="${colors.shade}"/>`
    })
    .join('')

  const ball = cam.to(add(rim(0, 0), [-0.34, 0, 0.02]))
  const flying = [0.1, 0, -0.1]
    .map((up) => `M${ball.x + 0.08} ${ball.y + up * 0.45}l${up ? 0.1 : 0.14} 0.01`)
    .join('')

  const posts = Array.from({ length: 9 }, (_, i) => `M${i * 160 - 20} 205V345`).join('')
  const wires = [205, 240, 275, 310].map((y) => `M0 ${y}H${WIDTH}`).join('')
  const trees =
    'M0 345V190C50 130 130 140 170 180 210 110 320 110 360 185 420 140 500 150 540 200 600 150 680 160 720 195 760 120 880 115 920 185 970 145 1040 150 1080 190 1130 140 1210 140 1250 180V345Z'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">
<rect width="${WIDTH}" height="${HEIGHT}" fill="${colors.sky}"/>
<path d="${trees}" fill="${colors.trees}"/>
<path d="${posts}${wires}" fill="none" stroke="${colors.fence}" stroke-width="3" opacity="0.45"/>
<rect y="340" width="${WIDTH}" height="${HEIGHT - 340}" fill="${colors.around}"/>
<rect y="362" width="${WIDTH}" height="${HEIGHT - 362}" fill="${colors.court}"/>
<g transform="translate(${WIDTH - AT.x} ${AT.y}) scale(${-SIZE} ${SIZE})">
${line(path([-9, -0.6, 0], [9, -0.6, 0]), colors.lines, 0.035)}
${net}
${shade}
${figure(colors)}
${line(flying, colors.trail, 0.014)}
<circle cx="${ball.x}" cy="${ball.y}" r="0.05" fill="${colors.ball}"/>
</g>
</svg>
`
}
