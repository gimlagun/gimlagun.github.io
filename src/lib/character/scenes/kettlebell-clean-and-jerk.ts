import type { SceneChecks } from '../checks/types'
import {
  bellClean,
  cleanedBell,
  fromNeck,
  holding,
  oneHand,
  soft,
  timeline,
  under,
} from '../cleans'
import type { Reach } from '../overhead'
import { stance, type Pose } from '../poses'
import { authored } from '../scene'

// The kettlebell clean, a dip, a push from the legs, a second dip under a straight arm, and down again in
// two steps.
const FRAMES = 132
const on = stance({ width: 0.44, toesOut: 16 })
const { racked, down, up } = bellClean(on)
const TOP: Reach = [0, 0.19, 0.538]
const held = (body: Parameters<typeof under>[1], reach = TOP): Pose => {
  const stand = under(on, { over: [0.045, 0], ...body })
  return oneHand(stand, fromNeck(stand, 'L', reach), [-0.2, -0.7, -0.8])
}

const camera = { yaw: 48, pitch: 8 }
export const scene = holding(
  authored(
    {
      grips: true,
      onBall: ['L', 'R'],
      keys: timeline(FRAMES, [
        [0, 6, () => racked()],
        // The first dip and the push, with the elbow on the ribs.
        [12, 12, () => racked({ lower: 0.13 })],
        [18, 18, () => racked({ heel: 20 })],
        [22, 22, () => held({ heel: 10, lower: 0.06 }, [0.12, 0.23, 0.34])],
        // The second dip, under the bell.
        [26, 31, (u) => held({ lower: 0.15 + 0.03 * soft(u) })],
        [33, 45, (u) => held({ lower: 0.18 * (1 - soft(u)) })],
        [58, 58, () => held({})],
        // To the shoulder, where the knees give a little, and into the swing.
        [64, 64, () => held({}, [0.15, 0.22, 0.27])],
        [70, 70, () => racked({ lower: 0.06 })],
        [77, 77, () => racked()],
        ...down(86),
        ...up(105),
        [126, 126, () => racked()],
      ]),
    },
    { camera, still: 0.33, reps: 1, shows: 'left' },
  ),
  (body) => cleanedBell(camera, body, 'L'),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.19, to: 0.1 },
    { point: 'footR', from: 0.19, to: 0.1 },
  ],
  holds: [{ hand: 'L', what: 'kettlebell' }],
  // The arm lies against the ribs and the thigh in the swing, and the bell against it at the shoulder.
  touching: [
    { parts: ['upperL', 'torso'], upTo: 6 },
    { parts: ['foreL', 'thighL'], upTo: 5 },
    { parts: ['upperL', 'kettlebell'], upTo: 5 },
  ],
  quick: 16,
}
