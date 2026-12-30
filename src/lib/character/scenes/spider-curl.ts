import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { RAD, SHOULDER, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { dumbbells, sides } from '../poses'
import { chestOnPad, inFists, rowed } from '../rows'
import { authored } from '../scene'

// The upper arms hang straight down beside the pad and stay there: only the forearms turn. The palms
// face forward, so the dumbbells lie across.
const { pose, neck, bench } = chestOnPad()
const [ELBOW, HAND] = [0.225, 0.27]
const down = Math.sqrt(MANNEQUIN.upperArm ** 2 - (ELBOW - SHOULDER) ** 2)
const fore = Math.sqrt(MANNEQUIN.forearm ** 2 - (HAND - ELBOW) ** 2)

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => {
    const angle = (4 + 132 * rowed(t)) * RAD
    return {
      ...pose,
      hands: sides((side): V3 => [
        neck[0] - fore * Math.sin(angle),
        side * HAND,
        neck[2] - down - fore * Math.cos(angle),
      ]),
      // Square to the line from the shoulder to the hand.
      elbows: sides((): V3 => [Math.cos(angle / 2), 0, -Math.sin(angle / 2)]),
    }
  }),
  gear: (body) => [...bench, ...dumbbells([0, 1, 0])(body)],
}

export const scene = inFists(
  authored(movement, { camera: { yaw: 34, pitch: 9 }, still: 0.42, reps: 1 }),
)

export const checks: SceneChecks = {
  planted: [{ point: 'ballL' }, { point: 'ballR' }],
  holds: holding('dumbbellL', 'dumbbellR'),
}
