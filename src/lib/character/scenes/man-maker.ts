import { add, frameOf, lerp } from '../body'
import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
import { SPINE, type Pose } from '../poses'
import { elbowsBack, onTrunk } from '../rows'
import { authored } from '../scene'
import {
  besideDumbbells,
  dumbbellPlank,
  facingDumbbells,
  flow,
  frames,
  hopped,
  SET,
  SET_ARMS,
  type Stops,
} from '../throws'

// A push-up, a row with each arm, the jump in, the dumbbells to the shoulders, a press, and the same way
// back. Each phase has its own moment.
const PERIOD = 9
const WIDE = 0.27
const camera = { yaw: 57, pitch: 10 }
const track = (stops: Stops) => flow(stops, PERIOD)
/** When the dumbbells leave the floor and when they are back. */
const [LIFT, DOWN] = [4.25, 8]

const down = track([
  [0.2, 0],
  [0.85, 1],
  [0.95, 1],
  [1.5, 0],
])
const row = (from: number) =>
  track([
    [from, 0],
    [from + 0.4, 1],
    [from + 0.55, 1],
    [from + 1, 0],
  ])
const rowed = { L: row(1.6), R: row(2.65) }
const hop = track([
  [3.7, 1],
  [4.15, 0],
  [8.1, 0],
  [8.55, 1],
])
const lean = track([
  [LIFT, SET.lean],
  [4.47, 62],
  [4.65, 24],
  [4.79, 0],
  [6.95, 0],
  [7.24, 16],
  [7.57, 48],
  [DOWN, SET.lean],
])
const height = track([
  [LIFT, SET.height],
  [4.47, 0.62],
  [4.65, 0.82],
  [4.77, 0.875],
  [4.91, 0.845],
  [5.07, 0.875],
  [6.95, 0.875],
  [7.24, 0.82],
  [7.57, 0.68],
  [DOWN, SET.height],
])
const neck = track([
  [LIFT, SET.neck],
  [4.5, -0.06],
  [4.75, 0.05],
  [6.95, 0.05],
  [7.24, 0.01],
  [7.57, -0.06],
  [DOWN, SET.neck],
])
const RACK = { arms: 80, reach: 0.19, out: 0.235 }
const arms = track([
  [LIFT, SET_ARMS.arms],
  [4.47, 4],
  [4.65, 22],
  [4.77, 58],
  [4.89, RACK.arms],
  [5.3, RACK.arms],
  [5.5, 158],
  [5.68, 179],
  [6.2, 179],
  [6.5, 158],
  [6.78, RACK.arms],
  [6.95, RACK.arms],
  [7.22, 36],
  [7.57, 7],
  [DOWN, SET_ARMS.arms],
])
const reach = track([
  [LIFT, SET_ARMS.reach],
  [4.49, 0.53],
  [4.65, 0.45],
  [4.77, 0.29],
  [4.89, RACK.reach],
  [5.3, RACK.reach],
  [5.5, 0.35],
  [5.68, 0.539],
  [6.2, 0.539],
  [6.5, 0.35],
  [6.78, RACK.reach],
  [6.95, RACK.reach],
  [7.22, 0.42],
  [7.57, 0.53],
  [DOWN, SET_ARMS.reach],
])
const out = track([
  [LIFT, SET_ARMS.out],
  [4.5, 0.18],
  [4.65, 0.2],
  [4.89, RACK.out],
  [5.3, RACK.out],
  [5.5, 0.235],
  [5.68, 0.19],
  [6.2, 0.19],
  [6.5, 0.235],
  [6.78, RACK.out],
  [6.95, RACK.out],
  [7.24, 0.2],
  [7.57, 0.17],
  [DOWN, SET_ARMS.out],
])

/** The plank with one dumbbell pulled to the ribs. The hips stay where they are. */
function plank(s: number): Pose {
  const pose = dumbbellPlank(down(s), WIDE)
  const at = add(pose.hip, frameOf(pose.chest).u, SPINE)
  const pulled = (k: 'L' | 'R') => {
    const ribs = onTrunk(at, pose.chest, {
      forward: 0.03,
      down: 0.27,
      out: k === 'L' ? -0.25 : 0.25,
    })
    return lerp(pose.hands[k], ribs, rowed[k](s))
  }
  const rowing = s > 1.55 && s < 3.7
  return {
    ...pose,
    hands: { L: pulled('L'), R: pulled('R') },
    ...(rowing && { elbows: elbowsBack(pose.chest, 0.3) }),
  }
}

const movement = {
  grips: true,
  keys: frames(PERIOD, (s) => {
    if (s >= LIFT && s <= DOWN) {
      return besideDumbbells({
        lean: lean(s),
        height: height(s),
        neck: neck(s),
        arms: arms(s),
        reach: reach(s),
        out: out(s),
      })
    }
    return hop(s) > 0.999 ? plank(s) : hopped(hop(s), WIDE)
  }),
  gear: facingDumbbells(camera),
}

export const scene = authored(movement, { camera, still: 2.05 / PERIOD, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 4.16 / PERIOD, to: 8.09 / PERIOD },
    { point: 'footR', from: 4.16 / PERIOD, to: 8.09 / PERIOD },
    { point: 'ballL', from: 8.56 / PERIOD, to: 3.69 / PERIOD },
    { point: 'ballR', from: 8.56 / PERIOD, to: 3.69 / PERIOD },
    { point: 'handL', on: 'dumbbellL', from: DOWN / PERIOD, to: 1.6 / PERIOD },
    { point: 'handL', on: 'dumbbellL', from: 2.61 / PERIOD, to: LIFT / PERIOD },
    { point: 'handR', on: 'dumbbellR', from: DOWN / PERIOD, to: 2.65 / PERIOD },
    { point: 'handR', on: 'dumbbellR', from: 3.66 / PERIOD, to: LIFT / PERIOD },
  ],
  holds: holding('dumbbellL', 'dumbbellR'),
  quick: 26,
}
