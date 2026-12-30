// Sitting down on a seat and standing up from it.
import type { SceneChecks } from './checks/types'
import { plyoBox } from './equipment/furniture'
import { dense, ease } from './keys'
import { leaning, squat, stance, swung } from './poses'
import { authored, type CharacterScene } from './scene'

const SEAT = 0.42
const [LEAN, HEIGHT] = [38, SEAT + 0.115]
const on = stance({ width: 0.26, toesOut: 8 })
/** Where the hips leave the seat with the weight over the feet, and where they sit. */
const HIPS = squat({ on, height: HEIGHT, lean: LEAN }).hip[0]
const TOP = squat({ on }).hip[2]

type Stops = [number, number][]
/** `lean` is how far the chest has gone over the feet and `down` is 1 on the seat and 0 on tall legs. */
export function standingUp(
  lean: Stops,
  down: Stops,
  view: Pick<CharacterScene, 'camera' | 'still' | 'reps'>,
): CharacterScene {
  return authored(
    {
      handsOnChest: true,
      keys: dense(48, (t) => {
        const low = ease(down, t)
        const now = 2 + (LEAN - 2) * ease(lean, t)
        const stand = squat({ on, height: TOP + (HEIGHT - TOP) * low, lean: now })
        // The seat holds the hips where they are until the weight is over the feet.
        const u = Math.min(1, (1 - low) * 4)
        const free = u * u * (3 - 2 * u)
        const x = HIPS + (stand.hip[0] - HIPS) * free
        return {
          ...stand,
          hip: [x, 0, stand.hip[2]],
          face: { pitch: now * 0.4 },
          ...leaning(swung(12 + 48 * low + 0.6 * now, { reach: 0.5, out: 0.17 }), now),
        }
      }),
      gear: () => [{ ...plyoBox(HIPS + 0.1, 0.42, SEAT), name: 'seat' }],
    },
    view,
  )
}
export const seatChecks = (leaves: number, sits: number): SceneChecks => ({
  planted: [
    { point: 'footL' },
    { point: 'footR' },
    { point: 'hip', on: 'seat', from: sits, to: leaves },
  ],
  holds: [],
})
