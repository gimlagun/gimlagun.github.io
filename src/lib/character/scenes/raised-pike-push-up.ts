import { add, bendToes, HIP, lerp, RAD, sub, unit, type Gear, type Side, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, onToes, type Pose } from '../poses'
import { authored, type CharacterScene } from '../scene'
import { above } from './pike-push-up'
import { ARM, both, LEG, repetition, SPINE, WRIST } from './push-up'

// The pike push-up with the toes on the second step of a flight of stairs behind the figure.
const [RISE, TREAD] = [0.17, 0.29]
const STEP = 2 * RISE
const WRISTS = -0.36
const foot = both((side) => onToes({ ball: [0.36, side * HIP, STEP], toward: 0 }, 50))
const ankle: V3 = [foot.L.ankle[0], 0, foot.L.ankle[2]]
const hands: V3 = [WRISTS, 0, WRIST]
const high = above(hands, ARM + SPINE - 0.004, ankle, LEG)
const top = add(hands, unit(sub(high, hands)), ARM - 0.004)
/** The head comes just above the floor, a little in front of the hands. */
const bottom: V3 = [WRISTS + 0.03, 0, 0.345]

function pose(down: number): Pose {
  const neck = lerp(top, bottom, down)
  const hip = above(neck, SPINE, ankle, LEG)
  const chest = { pitch: 90 + Math.asin((hip[2] - neck[2]) / SPINE) / RAD }
  return {
    hip,
    pelvis: chest,
    chest,
    face: { pitch: chest.pitch - 15 },
    ...feet(foot),
    knees: [-1, 0, 0],
    hands: both((side) => [WRISTS, side * 0.25, WRIST]),
    elbows: both((side) => [1, side * 0.7, 0]),
  }
}

const FRONT = 0.28
const stairs = [1, 2, 3].map((step): Gear => ({
  kind: 'box',
  min: [FRONT + (step - 2) * TREAD, -0.42, (step - 1) * RISE],
  max: [FRONT + 2 * TREAD, 0.42, step * RISE],
  hides: true,
  name: 'stairs',
}))
const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(24, (t) => pose(repetition(t))),
  gear: () => stairs,
}

const onFloor = authored(movement, { camera: { yaw: 35, pitch: 10 }, still: 0.54, reps: 1 })
/** By themselves the toes only bend for the floor, and would go into the step. */
export const scene: CharacterScene = {
  ...onFloor,
  body: (t) => {
    const body = onFloor.body(t)
    const leg = (k: Side) => ({ ...body.legs[k], shoe: bendToes(body.legs[k].shoe, STEP) })
    return { ...body, legs: { L: leg('L'), R: leg('R') } }
  },
}

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'ballL', on: 'stairs' },
    { point: 'ballR', on: 'stairs' },
  ],
  holds: [],
}
