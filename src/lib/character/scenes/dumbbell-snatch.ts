import type { V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import {
  DUMBBELL_LOW,
  elbowsRound,
  fromNeck,
  holding,
  oneHand,
  pulling,
  soft,
  timeline,
  under,
} from '../cleans'
import { heldDumbbell, type Reach } from '../overhead'
import { stance, type Pose } from '../poses'
import { authored } from '../scene'

// One dumbbell from between the feet to a straight arm, all the reps with the same hand.
const FRAMES = 144
const on = stance({ width: 0.48, toesOut: 14 })
const straight = pulling({
  on,
  hand: { x: -0.11, out: 0, low: DUMBBELL_LOW },
  lean: 75,
  shoulders: -0.15,
})
const pull = (low: number): Pose => {
  const pose = straight(low)
  return oneHand(pose, pose.hands.L, [0.3, -1, 0])
}
type Body = Parameters<typeof under>[1]
const flying = (body: Body, hand: V3, round: number): Pose => {
  const stand = under(on, { over: [0.05, 0], ...body })
  return oneHand(stand, hand, elbowsRound(stand, { L: hand, R: hand }, round).L)
}
const held = (body: Body, reach: Reach, round = -30): Pose => {
  const stand = under(on, { over: [0.04, 0], ...body })
  const hand = fromNeck(stand, 'L', reach)
  return oneHand(stand, hand, elbowsRound(stand, { L: hand, R: hand }, round).L)
}
const TOP: Reach = [0.005, 0.185, 0.539]

const camera = { yaw: 45, pitch: 8 }
export const scene = holding(
  authored(
    {
      grips: true,
      onBall: ['L', 'R'],
      keys: timeline(FRAMES, [
        [0, 6, () => pull(1)],
        [8, 26, (u) => pull(1 - 0.48 * (0.45 * u + 0.55 * u * u))],
        [28, 28, () => pull(0.4)],
        [31, 31, () => flying({ lower: 0.03, lean: 26 }, [-0.22, -0.09, 0.71], 5)],
        [34, 34, () => flying({ heel: 26, lean: -4, over: [0.09, 0] }, [-0.23, -0.13, 0.92], 5)],
        [37, 37, () => flying({ heel: 14, lower: 0.03 }, [-0.22, -0.21, 1.18], 0)],
        [40, 40, () => flying({ lower: 0.09 }, [-0.17, -0.3, 1.5], 0)],
        // It lands on a straight arm over soft knees.
        [45, 49, (u) => held({ lower: 0.15 + 0.02 * soft(u) }, TOP)],
        [51, 65, (u) => held({ lower: 0.17 * (1 - soft(u)) }, TOP)],
        [78, 78, () => held({}, TOP)],
        // Down with control: beside the head to the shoulder, along the body and to the floor.
        [87, 87, () => held({}, [0.03, 0.4, 0.27], -10)],
        [95, 95, () => held({ lower: 0.02 }, [0.17, 0.3, 0.02], -40)],
        [103, 103, () => flying({ lower: 0.02, lean: 2 }, [-0.24, -0.17, 1.06], -5)],
        [109, 109, () => flying({ lower: 0.03, lean: 24 }, [-0.22, -0.1, 0.75], 0)],
        [114, 138, (u) => pull(0.36 + 0.64 * soft(u))],
      ]),
    },
    { camera, still: 0.4, reps: 1, shows: 'left' },
  ),
  (body) => heldDumbbell(camera, body, 'L'),
)

export const checks: SceneChecks = {
  planted: [
    { point: 'ballL' },
    { point: 'ballR' },
    { point: 'footL', from: 0.31, to: 0.2 },
    { point: 'footR', from: 0.31, to: 0.2 },
  ],
  holds: [{ hand: 'L', what: 'dumbbellL' }],
  // The arm lies across the chest while the hand is in front of the middle.
  touching: [{ parts: ['upperL', 'torso'], upTo: 4.5 }],
  quick: 16,
}
