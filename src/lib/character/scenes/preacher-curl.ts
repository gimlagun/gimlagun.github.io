import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, lerp, RAD, SHOULDER, type Body, type Gear, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { CURL, curlBar } from '../curls'
import { benchPost } from '../equipment/furniture'
import { dense, ease } from '../keys'
import { layers } from '../overhead'
import { seated, sides, SPINE } from '../poses'
import { authored } from '../scene'

// The armpits at the top edge of the pad and the backs of the arms flat on it. Only the forearms turn, and
// at the bottom they stay a little bent.
const SLOPE = 50
const LEAN = 20
const [ELBOW, HAND] = [0.18, 0.19]
const camera = { yaw: 58, pitch: 18 }
const { at, depth } = layers(camera)
const sitting = seated({ lean: LEAN, width: 0.34, toesOut: 10 })
const neck = add(sitting.hip, frameOf({ pitch: LEAN }).u, SPINE)
/** From straight down, as seen from the side. */
const toward = (degrees: number): V3 => [-Math.sin(degrees * RAD), 0, -Math.cos(degrees * RAD)]
const upper = Math.sqrt(MANNEQUIN.upperArm ** 2 - (ELBOW - SHOULDER) ** 2)
const fore = Math.sqrt(MANNEQUIN.forearm ** 2 - (HAND - ELBOW) ** 2)

/** On the pad: this far along the upper arm, and as deep below it as the middle of the pad. */
const onPad = (along: number) => add(add(neck, toward(SLOPE), along), toward(SLOPE - 90), 0.08)
const [top, bottom] = [onPad(0.15), onPad(0.4)]
const pad = onPad(0.3)
const bench: Gear[] = [
  {
    kind: 'rod',
    a: [pad[0], 0, 0],
    b: [pad[0], 0, pad[2] - 0.03],
    r: 0.025,
    name: 'bench',
    back: 0.1,
  },
  { kind: 'rod', a: [pad[0], 0, 0.02], b: [0.02, 0, 0.02], r: 0.022, name: 'bench', back: 0.1 },
  benchPost(0, 0.4),
  {
    kind: 'box',
    min: [-0.13, -0.15, 0.38],
    max: [0.16, 0.15, 0.45],
    back: 3,
    name: 'bench',
  },
]

/** In two halves, each under its own arm and over its own thigh. */
const pads = ({ arms, legs }: Pick<Body, 'arms' | 'legs'>) =>
  sides((side, k): Gear => {
    const beside = (p: V3) => add(p, [0, side * 0.13, 0])
    const half = { a: beside(top), b: beside(bottom), across: [0, 1, 0] as V3, wide: 0.26 }
    const arm = depth(lerp(arms[k].root, arms[k].mid, 0.5))
    const thigh = depth(lerp(legs[k].root, legs[k].mid, 0.5))
    return at({ kind: 'slab', ...half, thick: 0.07, name: 'pad' }, (arm + thigh) / 2)
  })

export const scene = authored(
  {
    keys: dense(36, (t) => {
      const angle = SLOPE + 10 + 118 * ease(CURL, t)
      const elbow = add(neck, toward(SLOPE), upper)
      const hand = add(elbow, toward(angle), fore)
      const half = (SLOPE + angle) / 2 - 90
      return {
        ...sitting,
        face: { pitch: 10 },
        hands: sides((side) => [hand[0], side * HAND, hand[2]]),
        elbows: toward(half),
      }
    }),
    gear: (body) => [...bench, ...Object.values(pads(body)), ...curlBar(camera, 'up')(body)],
  },
  { camera, still: 0.2, reps: 1 },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'hip', on: 'bench' },
    { point: 'elbowL', on: 'pad' },
    { point: 'elbowR', on: 'pad' },
  ],
  holds: holding('barbell'),
}
