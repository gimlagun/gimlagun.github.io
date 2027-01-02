// The picture of the running page: a long stride on a path between green hills.
// She is posed facing left and the whole picture is then mirrored, so she runs to the right.
import { lerp, type Gear } from '@/lib/character/body'
import { draw, projector } from '@/lib/character/draw'
import { perform, type Key } from '@/lib/character/perform'
import { line, paintFigure, stripOf } from './shared'

const camera = { yaw: 20, pitch: 8 }
const cam = projector(camera)
const [WIDTH, HEIGHT] = [1250, 530]
/** Pixels for a metre, and where the floor under her is, from the right before the mirror. */
const SIZE = 250
const AT = { x: 640, y: 472 }

// The far leg pushes off behind while the near knee drives forward, with the arms the other way round.
const key: Key = {
  t: 0,
  hip: [-0.04, 0, 0.87],
  pelvis: { yaw: -6, pitch: 8 },
  chest: { yaw: 10, pitch: 11 },
  face: { pitch: 3 },
  hands: { L: [-0.04, -0.28, 0.99], R: [-0.44, 0.1, 1.28] },
  elbows: { L: [1, -0.3, -0.1], R: [0.1, 0.35, -1] },
  feet: { L: [-0.2, -0.09, 0.44], R: [0.5, 0.06, 0] },
  toes: { L: [-0.9, 0, -0.35], R: [-1, 0, 0] },
  knees: [-1, 0, 0.3],
  instep: { L: [-0.35, 0, 0.9], R: [0, 0, 1] },
  heels: { R: 52 },
}

const body = perform({ keys: [key], onBall: ['R'], grips: true }, 0)
const { mid, end } = body.arms.L
const gear: (Gear & { paint: 'band' })[] = [
  {
    kind: 'rod',
    a: lerp(mid, end, 0.84),
    b: lerp(mid, end, 0.92),
    r: 0.036,
    back: -0.08,
    paint: 'band',
  },
]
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
  sky: '#bfd8f6',
  sun: '#fdf3d3',
  mountain: '#8fadd6',
  hill: '#8fbfae',
  meadow: '#74a898',
  tree: '#35577f',
  trunk: '#2b4565',
  path: '#e9dcc6',
  edge: '#d3c2a5',
  shade: '#c9b797',
  wind: '#ffffff',
}
type Colors = typeof light
/** By night: dim hills under the moon, and light shorts, as the character wears in the dark theme. */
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
  sky: '#171c33',
  sun: '#c7d2fe',
  mountain: '#2a3659',
  hill: '#2b4a52',
  meadow: '#243f48',
  tree: '#3a5480',
  trunk: '#2f446a',
  path: '#4a5170',
  edge: '#3d4462',
  shade: '#353b57',
  wind: '#8fa3d0',
}

const strip = stripOf(body, cam)
const shapes = draw(body, camera)

export function running(colors: Colors): string {
  const headband = line(strip(0.045, -60, 200, 0.106), colors.band, 0.034, 'butt')
  const under = cam.to([0.08, 0, 0])
  const toe = cam.to([0.5, 0.06, 0])
  const tree = (x: number, y: number, s: number) =>
    `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-5 0V-60H5V0Z" fill="${colors.trunk}"/><ellipse cy="-82" rx="34" ry="46" fill="${colors.tree}"/></g>`
  // Behind her, as she goes to the right.
  const wind = 'M330 190h95M290 240h120M345 290h70'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}">
<rect width="${WIDTH}" height="${HEIGHT}" fill="${colors.sky}"/>
<circle cx="985" cy="110" r="46" fill="${colors.sun}"/>
<path d="M0 290 150 190 270 260 430 150 590 275 760 200 900 280 1080 175 1250 270V530H0Z" fill="${colors.mountain}"/>
<path d="M0 330C160 250 330 270 520 330S900 260 1250 310V530H0Z" fill="${colors.hill}"/>
<path d="M0 385C260 350 420 395 700 380S1080 340 1250 370V530H0Z" fill="${colors.meadow}"/>
${tree(120, 385, 1.15)}${tree(205, 380, 0.85)}${tree(905, 380, 0.9)}${tree(1120, 378, 1.25)}
<path d="M0 425H${WIDTH}V${HEIGHT}H0Z" fill="${colors.path}"/>
<path d="M0 425H${WIDTH}V433H0Z" fill="${colors.edge}"/>
${line(wind, colors.wind, 4)}
<g transform="translate(${WIDTH - AT.x} ${AT.y}) scale(${-SIZE} ${SIZE})">
<ellipse cx="${under.x}" cy="${under.y}" rx="0.5" ry="0.045" fill="${colors.shade}"/><ellipse cx="${toe.x}" cy="${toe.y}" rx="0.16" ry="0.035" fill="${colors.shade}"/>
${paintFigure(shapes, gear, colors, headband)}
</g>
</svg>
`
}
