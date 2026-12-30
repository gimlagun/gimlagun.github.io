// Sitting between two pads that turn with the thighs, for the machines that open and close the knees.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, HIP, lerp, RAD, type Body, type Gear, type V3 } from './body'
import type { SceneChecks } from './checks/types'
import { holding } from './checks/lying'
import { dense } from './keys'
import { feet, sides, SPINE, type Foot } from './poses'
import { authored, type CharacterScene } from './scene'

const hip: V3 = [0, 0, 0.62]
const back = { pitch: -8 }
const SEAT = hip[2] - 0.115
/** The levers turn under the hips. */
const LOW = SEAT - 0.12
/** How far forward of the knees the feet are, in degrees. */
const SHIN = 12

const rod = (a: V3, b: V3, r: number, name = 'frame'): Gear => ({
  kind: 'rod',
  a,
  b,
  r,
  name,
  ...(name === 'frame' && { tone: 'light' }),
})
const pad = { kind: 'slab', across: [0, 1, 0] as V3, thick: 0.07 } as const
const behind = (up: number) => add(add(hip, frameOf(back).u, up), frameOf(back).f, -0.16)
const frame: Gear[] = [
  { ...pad, a: behind(0.05), b: behind(SPINE + 0.03), wide: 0.3, back: 0.15, name: 'backrest' },
  {
    kind: 'box',
    min: [-0.24, -0.19, SEAT - 0.07],
    max: [0.16, 0.19, SEAT],
    back: 0.35,
    name: 'seat',
  },
  { ...rod([0, 0, 0], [0, 0, SEAT - 0.08], 0.032), back: 0.5 },
  rod([0.3, 0, 0], [0.3, 0, 0.95], 0.03),
  rod([-0.2, 0, 0.03], [0.4, 0, 0.03], 0.03),
  rod([0.3, -0.24, 0.03], [0.3, 0.24, 0.03], 0.03),
  ...[-0.27, 0.27].flatMap((y) => [
    rod([-0.05, y, 0.6], [0.09, y, 0.6], 0.02, 'handles'),
    rod([0.09, y, 0.6], [0.09, y * 0.6, SEAT - 0.05], 0.014),
  ]),
]

/** Straight ahead at 0, and turned out by `open` degrees. */
const ahead = (side: number, open: number): V3 => [
  -Math.cos(open * RAD),
  side * Math.sin(open * RAD),
  0,
]

/** What turns with one leg: the lever, the pad beside the knee and the rest under the foot. */
function lever({ legs }: Pick<Body, 'legs'>, k: 'L' | 'R', pads: 'outside' | 'inside'): Gear[] {
  const side = k === 'L' ? -1 : 1
  const { root, mid, shoe } = legs[k]
  const [heel, toe] = [
    lerp(shoe[1] as V3, shoe[6] as V3, 0.5),
    lerp(shoe[2] as V3, shoe[7] as V3, 0.5),
  ]
  const way = Math.atan2(side * (mid[1] - root[1]), root[0] - mid[0])
  const out: V3 = [Math.sin(way), side * Math.cos(way), 0]
  const beside = pads === 'outside' ? 0.108 : -0.1
  const at = (share: number, up = 0) => add(add(lerp(root, mid, share), out, beside), [0, 0, 1], up)
  const [from, to] = [at(0.72), at(1.04)]
  const under: V3 = [lerp(root, mid, 0.88)[0], lerp(root, mid, 0.88)[1], LOW]
  const rest = add(lerp(heel, toe, 0.5), [0, 0, -0.035])
  const along = (p: V3, by: number) => add(add(p, [0, 0, -0.035]), ahead(side, way / RAD), by)
  return [
    { ...rod([root[0], root[1], LOW], under, 0.022), back: 0.5 },
    rod(under, add(at(0.88), [0, 0, -0.02]), 0.018),
    // Down outside the shin to the rest.
    {
      kind: 'band',
      points: [under, add(under, out, 0.11), add(rest, out, 0.11), add(rest, out, 0.06)],
      r: 0.014,
      tone: 'light',
      name: 'frame',
    },
    { ...rod(from, to, 0.045, 'pads'), back: pads === 'outside' ? -0.02 : 0.03 },
    {
      kind: 'slab',
      a: along(heel, -0.02),
      b: along(toe, 0.02),
      across: out,
      wide: 0.13,
      thick: 0.03,
      back: 0.12,
      name: `rest${k}`,
    },
  ]
}

/** `open` is how many degrees each thigh is turned out at a loop time. */
export const betweenPads = (
  open: (t: number) => number,
  pads: 'outside' | 'inside',
  still: number,
): CharacterScene =>
  authored(
    {
      grips: true,
      keys: dense(48, (t) => {
        const turn = open(t)
        const on = sides((side): Foot => {
          const way = ahead(side, turn)
          const knee = add(add(hip, [0, side * HIP, 0]), way, MANNEQUIN.thigh * 0.998)
          const ankle = add(
            add(knee, way, MANNEQUIN.shin * Math.sin(SHIN * RAD)),
            [0, 0, -1],
            MANNEQUIN.shin * Math.cos(SHIN * RAD),
          )
          return { at: ankle, toes: way, instep: [0, 0, 1], heel: 0, ankle }
        })
        return {
          hip,
          pelvis: back,
          chest: back,
          face: { pitch: 0 },
          ...feet(on),
          knees: sides((side) => add(ahead(side, turn), [0, 0, 1])),
          hands: sides((side) => [0.03, side * 0.27, 0.615]),
          elbows: sides((side) => [1, side * 0.5, 0]),
        }
      }),
      gear: (body) => [...frame, ...lever(body, 'L', pads), ...lever(body, 'R', pads)],
    },
    { camera: { yaw: 64, pitch: 16 }, still, reps: 1 },
  )

export const BETWEEN_PADS: SceneChecks = {
  planted: [
    { point: 'hip', on: 'seat' },
    { point: 'back', on: 'backrest' },
  ],
  holds: holding('handles'),
}
