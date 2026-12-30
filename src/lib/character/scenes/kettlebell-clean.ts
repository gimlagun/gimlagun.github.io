import type { SceneChecks } from '../checks/types'
import { bellClean, cleanedBell, holding, timeline } from '../cleans'
import { stance } from '../poses'
import { authored } from '../scene'

// From the shoulder straight into the next swing, all the reps with the same hand.
const FRAMES = 64
const { racked, down, up } = bellClean(stance({ width: 0.46, toesOut: 16 }))

const camera = { yaw: 48, pitch: 8 }
export const scene = holding(
  authored(
    {
      grips: true,
      onBall: ['L', 'R'],
      keys: timeline(FRAMES, [
        [0, 0, () => racked()],
        ...down(4),
        ...up(23),
        [44, 44, () => racked()],
      ]),
    },
    { camera, still: 0, reps: 1, shows: 'left' },
  ),
  (body) => cleanedBell(camera, body, 'L'),
)

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [{ hand: 'L', what: 'kettlebell' }],
  // The arm lies against the ribs and the thigh in the swing, and the bell against it at the shoulder.
  touching: [
    { parts: ['upperL', 'torso'], upTo: 6 },
    { parts: ['foreL', 'thighL'], upTo: 5 },
    { parts: ['upperL', 'kettlebell'], upTo: 5 },
  ],
  quick: 16,
}
