// The stroke on a rowing machine, for any pace.
import { add, frameOf, type V3 } from './body'
import type { SceneChecks } from './checks/types'
import { holding } from './checks/lying'
import { dense, ease } from './keys'
import { equipped, feet, sides, SPINE, type Foot } from './poses'
import { elbowsBack, hangs, onTrunk } from './rows'
import type { CharacterScene } from './scene'

const [GRIP, HANDLE] = [0.22, 0.67]
const [CATCH, FINISH] = [0.12, 0.46]
/** Toes up on the footrest, steeply enough to push against. */
const on = sides((side): Foot => {
  const ankle: V3 = [-0.3, side * 0.1, 0.25]
  return { at: ankle, toes: [-0.57, 0, 0.82], instep: [0.82, 0, 0.57], heel: 0, ankle }
})

/** Legs, body and arms in the drive; arms, body and legs in the recovery, which takes about twice as
 * long. Each is 0 at the catch and 1 at the finish. */
const part = (from: number, to: number, back: number, home: number) => (t: number) =>
  ease(
    [
      [from, 0],
      [to, 1],
      [back, 1],
      [home, 0],
    ],
    t,
  )
const legs = part(0, 0.26, 0.6, 0.99)
const swing = part(0.1, 0.33, 0.48, 0.72)
const pull = part(0.18, 0.37, 0.4, 0.6)

export const strokes = (catalogId: string): CharacterScene =>
  equipped(
    catalogId,
    {
      grips: true,
      keys: dense(48, (t) => {
        const hip: V3 = [CATCH + (FINISH - CATCH) * legs(t), 0, 0.43]
        const trunk = { pitch: 25 - 41 * swing(t) }
        const neck = add(hip, frameOf(trunk).u, SPINE)
        const long = neck[0] - hangs(GRIP, neck[2] - HANDLE)
        // At the lower ribs.
        const [near, , high] = onTrunk(neck, trunk, { forward: 0.16, down: 0.27, out: 0 })
        const pulled = pull(t)
        return {
          hip,
          pelvis: trunk,
          chest: trunk,
          face: { pitch: trunk.pitch * 0.4 },
          ...feet(on),
          knees: [-0.3, 0, 1],
          hands: sides((side) => [
            long + (near - long) * pulled,
            side * GRIP,
            HANDLE + (high - HANDLE) * pulled,
          ]),
          elbows: elbowsBack(trunk, 0.4),
        }
      }),
    },
    { camera: { yaw: 30, pitch: 10 }, still: 0.38 },
  )

export const strokeChecks = (quick: number): SceneChecks => ({
  planted: [
    { point: 'ankleL', on: 'rower' },
    { point: 'ankleR', on: 'rower' },
  ],
  holds: holding('rower'),
  quick,
})
