import type { SceneChecks } from '../checks/types'
import { add, frameOf, unit, type V3 } from '../body'
import { BAR, barOf } from '../hanging'
import { perform, type Key, type Movement } from '../perform'
import type { CharacterScene } from '../scene'

/** Half of the spine: from the hips to the waist and from the waist to the neck. */
const SPINE = 0.23

/** The neck is given from the bar, so that chest, belly and thighs pass it at their own depth. */
const pose = (
  t: number,
  neck: [number, number],
  pelvis: number,
  chest: number,
  elbow: V3,
  foot: [number, number],
): Key => {
  const [low, high] = [frameOf({ pitch: pelvis }).u, frameOf({ pitch: chest }).u]
  const waist = add([neck[0], 0, BAR + neck[1]], high, -SPINE)
  return {
    t,
    hip: add(waist, unit(add(low, unit(add(low, high)))), -SPINE),
    pelvis: { pitch: pelvis },
    chest: { pitch: chest },
    face: { pitch: chest * 0.4 },
    hands: { L: [0, -0.23, BAR], R: [0, 0.23, BAR] },
    elbows: { L: [elbow[0], -elbow[1], elbow[2]], R: elbow },
    feet: { L: [foot[0], -0.08, foot[1]], R: [foot[0], 0.08, foot[1]] },
    toes: { L: [-1, 0, -0.7], R: [-1, 0, -0.7] },
    knees: [-1, 0, 0],
  }
}
type Step = Parameters<typeof pose> extends [number, ...infer Rest] ? Rest : never
const hang: Step = [[0.04, -0.53], 0, 0, [0.4, 0.4, -1], [0.08, -0.81]]
const pulled: Step = [[0.17, -0.27], -6, -12, [0.5, 0.5, -1], [-0.1, -0.79]]
const chest: Step = [[0.2, -0.06], 0, -2, [0.6, 0.8, -0.8], [-0.08, -0.79]]
// Over the bar: the chest leans across while the elbows swing out and up.
const over: Step = [[0.13, 0.08], 20, 30, [0.8, 1, 0.1], [-0.05, -0.79]]
const dip: Step = [[0.05, 0.2], 26, 38, [1, 0.6, 0.3], [0, -0.79]]
const support: Step = [[0.035, 0.53], 8, 12, [1, 0.3, 0], [0.08, -0.81]]
const movement: Movement = {
  feetOnHip: true,
  grips: true,
  // Fast up, slowly down the same way.
  keys: [
    pose(0, ...hang),
    pose(0.06, ...hang),
    pose(0.16, ...pulled),
    pose(0.24, ...chest),
    pose(0.31, ...over),
    pose(0.37, ...dip),
    pose(0.5, ...support),
    pose(0.58, ...support),
    pose(0.7, ...dip),
    pose(0.77, ...over),
    pose(0.84, ...chest),
    pose(0.91, ...pulled),
  ],
}

const camera = { yaw: 34, pitch: 6 }
export const scene: CharacterScene = {
  camera,
  still: 0.54,
  reps: 1,
  body: (t) => {
    const body = perform(movement, t)
    return { ...body, gear: barOf(body, camera, 0.6) }
  },
}

export const checks: SceneChecks = {
  planted: [],
  holds: [
    { hand: 'L', what: 'bar' },
    { hand: 'R', what: 'bar' },
  ],
}
