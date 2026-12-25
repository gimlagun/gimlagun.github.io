import type { SceneChecks } from '../checks/types'
import type { V3 } from '../body'
import type { Key, Movement } from '../perform'
import { authored } from '../scene'

const four = {
  hip: [0.2, 0, 0.47],
  pelvis: { pitch: 88 },
  feet: { L: [0.64, -0.1, 0.07], R: [0.64, 0.1, 0.07] },
  toes: { L: [1, 0, -0.25], R: [1, 0, -0.25] },
  knees: [-1, 0, -0.6],
} satisfies Partial<Key>
const planted: V3 = [-0.27, 0.17, 0.04]
const opened = (t: number, pitch: number, twist: number, hand: V3, elbow: V3): Key => ({
  ...four,
  t,
  chest: { pitch, twist },
  hands: { L: hand, R: planted },
  elbows: { L: elbow, R: [0.4, 1, 0] },
})
// Under: past the support arm, shoulder toward the floor. Open: arm to the ceiling. Both held.
const under = (t: number) => opened(t, 95, -48, [-0.08, 0.34, 0.075], [0, -0.6, -0.4])
const passing = (t: number) => opened(t, 86, -14, [-0.2, -0.12, 0.24], [0.6, -1, 0.3])
const wide = (t: number) => opened(t, 76, 32, [-0.42, -0.58, 0.56], [0.6, -0.4, 0.6])
const open = (t: number) => opened(t, 65, 70, [-0.27, -0.2, 1.3], [0.8, -0.3, 0])
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: [
    under(0),
    under(0.05),
    passing(0.17),
    wide(0.28),
    open(0.44),
    open(0.61),
    wide(0.77),
    passing(0.88),
  ],
}

export const scene = authored(movement, { camera: { yaw: 28, pitch: 12 }, still: 0.52 })

export const checks: SceneChecks = {
  planted: [{ point: 'handR' }, { point: 'kneeL' }, { point: 'kneeR' }],
  holds: [],
  accepted: [
    {
      rule: 'floor',
      parts: ['shoeL', 'shoeR'],
      upTo: 6,
      why: 'The toes point into the floor.',
      todo: true,
    },
    {
      rule: 'bend',
      parts: ['spine'],
      upTo: 11,
      why: 'The full reach to the ceiling, checked with the user: the shoulder blades add to the turn.',
    },
  ],
}
