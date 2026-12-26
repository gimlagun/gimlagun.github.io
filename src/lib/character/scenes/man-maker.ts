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
const PERIOD = 8
const WIDE = 0.27
const camera = { yaw: 35, pitch: 10 }
const track = (stops: Stops) => flow(stops, PERIOD)
/** When the dumbbells leave the floor and when they are back. */
const [LIFT, DOWN] = [3.8, 7]

const down = track([
  [0.2, 0],
  [0.75, 1],
  [0.85, 1],
  [1.3, 0],
])
const row = (from: number) =>
  track([
    [from, 0],
    [from + 0.36, 1],
    [from + 0.48, 1],
    [from + 0.86, 0],
  ])
const rowed = { L: row(1.4), R: row(2.32) }
const hop = track([
  [3.25, 1],
  [3.7, 0],
  [7.1, 0],
  [7.55, 1],
])
const lean = track([
  [LIFT, SET.lean],
  [4.02, 62],
  [4.2, 24],
  [4.34, 0],
  [6, 0],
  [6.3, 16],
  [6.6, 48],
  [DOWN, SET.lean],
])
const height = track([
  [LIFT, SET.height],
  [4.02, 0.62],
  [4.2, 0.82],
  [4.32, 0.875],
  [4.46, 0.845],
  [4.62, 0.875],
  [6, 0.875],
  [6.3, 0.82],
  [6.6, 0.68],
  [DOWN, SET.height],
])
const neck = track([
  [LIFT, SET.neck],
  [4.05, -0.06],
  [4.3, 0.05],
  [6, 0.05],
  [6.3, 0.01],
  [6.6, -0.06],
  [DOWN, SET.neck],
])
const RACK = { arms: 80, reach: 0.19, out: 0.235 }
const arms = track([
  [LIFT, SET_ARMS.arms],
  [4.02, 4],
  [4.2, 22],
  [4.32, 58],
  [4.44, RACK.arms],
  [4.66, RACK.arms],
  [4.84, 145],
  [5, 179],
  [5.45, 179],
  [5.72, 145],
  [5.95, RACK.arms],
  [6.05, RACK.arms],
  [6.28, 36],
  [6.6, 7],
  [DOWN, SET_ARMS.arms],
])
const reach = track([
  [LIFT, SET_ARMS.reach],
  [4.04, 0.53],
  [4.2, 0.45],
  [4.32, 0.29],
  [4.44, RACK.reach],
  [4.66, RACK.reach],
  [4.84, 0.35],
  [5, 0.539],
  [5.45, 0.539],
  [5.72, 0.35],
  [5.95, RACK.reach],
  [6.05, RACK.reach],
  [6.28, 0.42],
  [6.6, 0.53],
  [DOWN, SET_ARMS.reach],
])
const out = track([
  [LIFT, SET_ARMS.out],
  [4.05, 0.18],
  [4.2, 0.2],
  [4.44, RACK.out],
  [4.66, RACK.out],
  [5, 0.19],
  [5.45, 0.19],
  [5.95, RACK.out],
  [6.05, RACK.out],
  [6.3, 0.2],
  [6.6, 0.17],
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
  const rowing = s > 1.35 && s < 3.25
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

export const scene = authored(movement, { camera, still: 1.8 / PERIOD })

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 3.71 / PERIOD, to: 7.09 / PERIOD },
    { point: 'footR', from: 3.71 / PERIOD, to: 7.09 / PERIOD },
    { point: 'ballL', from: 7.56 / PERIOD, to: 3.24 / PERIOD },
    { point: 'ballR', from: 7.56 / PERIOD, to: 3.24 / PERIOD },
    { point: 'handL', on: 'dumbbellL', from: DOWN / PERIOD, to: 1.4 / PERIOD },
    { point: 'handL', on: 'dumbbellL', from: 2.27 / PERIOD, to: LIFT / PERIOD },
    { point: 'handR', on: 'dumbbellR', from: DOWN / PERIOD, to: 2.32 / PERIOD },
    { point: 'handR', on: 'dumbbellR', from: 3.19 / PERIOD, to: LIFT / PERIOD },
  ],
  holds: holding('dumbbellL', 'dumbbellR'),
  quick: 26,
}
