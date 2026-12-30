import type { SceneChecks } from '../checks/types'
import { holding } from '../checks/lying'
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

// The feet jump back and in with the hands on the dumbbells. Then one swing: back between the legs and,
// as the hips open, past the chest and overhead without a stop at the shoulders.
const PERIOD = 6.25
const camera = { yaw: 60, pitch: 10 }
const track = (stops: Stops) => flow(stops, PERIOD)
const [LIFT, SWUNG, TOP] = [2.5, 3, 3.6]
/** When the dumbbells are back on the floor. */
const DOWN = 6.1

const hop = track([
  [0.15, 0],
  [0.6, 1],
  [1.93, 1],
  [2.36, 0],
])
const down = track([
  [0.72, 0],
  [1.3, 1],
  [1.42, 1],
  [1.87, 0],
])
const lean = track([
  [LIFT, SET.lean],
  [2.75, 66],
  [SWUNG, 58],
  [3.1, 50],
  [3.3, 14],
  [3.44, -1],
  [4.75, -1],
  [5.1, 14],
  [5.6, 52],
  [DOWN, SET.lean],
])
const height = track([
  [LIFT, SET.height],
  [2.75, 0.6],
  [SWUNG, 0.69],
  [3.1, 0.72],
  [3.3, 0.85],
  [3.44, 0.875],
  [4.75, 0.875],
  [5.1, 0.83],
  [5.6, 0.66],
  [DOWN, SET.height],
])
const neck = track([
  [LIFT, SET.neck],
  [SWUNG, -0.09],
  [3.3, 0.01],
  [3.44, 0.05],
  [4.75, 0.05],
  [5.1, 0.01],
  [5.6, -0.06],
  [DOWN, SET.neck],
])
const arms = track([
  [LIFT, SET_ARMS.arms],
  [2.7, -9],
  [SWUNG, -29],
  [3.1, -20],
  [3.26, 38],
  [3.42, 120],
  [TOP, 179],
  [4.3, 179],
  [4.75, 152],
  [5, 78],
  [5.3, 24],
  [5.6, 7],
  [DOWN, SET_ARMS.arms],
])
const reach = track([
  [LIFT, SET_ARMS.reach],
  [SWUNG, 0.52],
  [3.12, 0.5],
  [3.26, 0.42],
  [3.4, 0.37],
  [TOP, 0.539],
  [4.3, 0.539],
  [4.75, 0.31],
  [5, 0.33],
  [5.3, 0.48],
  [5.6, 0.53],
  [DOWN, SET_ARMS.reach],
])
const out = track([
  [LIFT, SET_ARMS.out],
  [2.88, 0.11],
  [3.12, 0.11],
  [3.4, 0.2],
  [TOP, 0.19],
  [4.3, 0.19],
  [4.75, 0.23],
  [5.2, 0.19],
  [5.6, 0.17],
  [DOWN, SET_ARMS.out],
])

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
    return hop(s) > 0.999 ? dumbbellPlank(down(s)) : hopped(hop(s))
  }),
  gear: facingDumbbells(camera),
}

export const scene = authored(movement, { camera, still: 3.75 / PERIOD, reps: 1 })

const FLOOR = { from: DOWN / PERIOD, to: LIFT / PERIOD }
export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 2.37 / PERIOD, to: 0.14 / PERIOD },
    { point: 'footR', from: 2.37 / PERIOD, to: 0.14 / PERIOD },
    { point: 'ballL', from: 0.61 / PERIOD, to: 1.92 / PERIOD },
    { point: 'ballR', from: 0.61 / PERIOD, to: 1.92 / PERIOD },
    { point: 'handL', on: 'dumbbellL', ...FLOOR },
    { point: 'handR', on: 'dumbbellR', ...FLOOR },
  ],
  holds: holding('dumbbellL', 'dumbbellR'),
  // The forearms brush the inside of the thighs, as high in the legs as a swing should be.
  touching: [
    { parts: ['foreL', 'thighL'], upTo: 4.5 },
    { parts: ['foreR', 'thighR'], upTo: 4.5 },
  ],
  quick: 26,
}
