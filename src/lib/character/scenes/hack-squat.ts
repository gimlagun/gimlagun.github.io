import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, lerp, RAD, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense, repetition } from '../keys'
import { feet, sides, SPINE, type Foot } from '../poses'
import { authored } from '../scene'

// The back and the hips stay on the pad of a carriage that slides along two tilted rails. Down until the thighs
// are parallel to the platform, and up until the knees are almost straight.
const [LEAN, PLATE] = [-35, 20]
const back = { pitch: LEAN }
const { f, u } = frameOf(back)
/** The ankles, and how far they are in front of the line on which the hips slide. */
const ANKLE: V3 = [-0.3, 0, 0.24]
const AHEAD = 0.2
const toes: V3 = [-Math.cos(PLATE * RAD), 0, Math.sin(PLATE * RAD)]
const top: V3 = [Math.sin(PLATE * RAD), 0, Math.cos(PLATE * RAD)]
const on = sides((side): Foot => {
  const at: V3 = [ANKLE[0], side * 0.15, ANKLE[2]]
  return { at, toes: [toes[0], side * 0.12, toes[2]], instep: top, heel: 0, ankle: at }
})
const HIGH = Math.sqrt(((MANNEQUIN.thigh + MANNEQUIN.shin) * 0.985) ** 2 - AHEAD ** 2)
const DEEP = 0.46

const place = (p: V3, forward: number, y: number, up: number): V3 =>
  add(add(add(p, f, forward), [0, y, 0]), u, up)
const rod = (a: V3, b: V3, r: number, name: string, tone?: 'light', away?: number): Gear => ({
  kind: 'rod',
  a,
  b,
  r,
  name,
  tone,
  back: away,
})

const line = add(ANKLE, f, -AHEAD)
/** On the rails, by the height above the floor. */
const rail = (y: number, z: number): V3 => {
  const from = place(line, -0.24, y, 0)
  return add(from, u, (z - from[2]) / u[2])
}
const plateAt = (along: number, down: number) => add(add(ANKLE, toes, along), top, -down)
const frame: Gear[] = [
  ...[-0.16, 0.16].flatMap((y) => [
    rod(rail(y, 0.05), rail(y, 1.3), 0.02, 'rails', 'light', 0.1),
    rod(rail(y, 1.22), [rail(y, 1.22)[0], y, 0], 0.022, 'rails', 'light', 0.1),
    rod([-0.5, y, 0.03], [rail(y, 1.22)[0], y, 0.03], 0.025, 'rails', 'light', 0.1),
  ]),
  rod([-0.4, 0, 0.03], plateAt(0.12, 0.13), 0.025, 'rails', 'light', 0.1),
  {
    kind: 'slab',
    a: plateAt(-0.13, 0.108),
    b: plateAt(0.27, 0.108),
    across: [0, 1, 0],
    wide: 0.56,
    thick: 0.04,
    back: 0.5,
    name: 'platform',
  },
]

/** The pad behind the back, the pads on the shoulders, the handles and the weights. */
function carriage({ arms }: Pick<Body, 'arms'>): Gear[] {
  const neck = lerp(arms.L.root, arms.R.root, 0.5)
  return [
    {
      kind: 'slab',
      a: place(neck, -0.15, 0, 0.28),
      b: place(neck, -0.15, 0, -SPINE - 0.08),
      across: [0, 1, 0],
      wide: 0.32,
      thick: 0.07,
      back: 0.12,
      name: 'pad',
    },
    ...[-1, 1].flatMap((side): Gear[] => {
      const hand = side < 0 ? arms.L : arms.R
      const palm = lerp(hand.end, hand.tip, 0.5)
      const front = place(neck, 0.06, side * 0.17, 0.095)
      return [
        rod(place(neck, -0.13, side * 0.17, 0.095), front, 0.04, 'shoulderPads'),
        rod(front, palm, 0.014, 'handles', 'light'),
        rod(add(palm, [0, -0.06, 0]), add(palm, [0, 0.06, 0]), 0.018, 'handles'),
        {
          kind: 'disc',
          at: place(neck, -0.28, side * 0.27, -0.2),
          axis: [0, 1, 0],
          r: 0.15,
          thick: 0.05,
          back: 0.1,
          name: 'weights',
        },
      ]
    }),
  ]
}

export const scene = authored(
  {
    handsOnChest: true,
    grips: true,
    keys: dense(36, (t) => ({
      hip: add(line, u, HIGH + (DEEP - HIGH) * repetition(t)),
      pelvis: back,
      chest: back,
      face: { pitch: LEAN + 18 },
      ...feet(on),
      knees: sides((side) => add(f, [0, side * 0.22, 0])),
      hands: sides((side) => [0.2, -side * 0.29, -0.15]),
      elbows: sides((side) => add(add([0, side * 0.5, 0], u, -1), f, -0.6)),
    })),
    gear: (body) => [...frame, ...carriage(body)],
  },
  { camera: { yaw: 36, pitch: 8 }, still: 0.5, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ankleL', on: 'platform' },
    { point: 'ankleR', on: 'platform' },
  ],
  holds: holding('handles'),
}
