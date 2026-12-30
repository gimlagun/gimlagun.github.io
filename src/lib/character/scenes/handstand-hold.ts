import { add, frameOf, SHOULDER } from '../body'
import type { SceneChecks } from '../checks/types'
import { dense, ease } from '../keys'
import type { Movement } from '../perform'
import { equipped } from '../poses'
import { handstand, TOP } from './handstand-push-up'
import { withShoulders } from './push-up'
import { heldDuring } from '../scene'

/** The body goes up and down this far between the shoulders: pushing the floor away, and breathing. */
const PUSH = 0.022
const pushed = (t: number) =>
  ease(
    [
      [0, 0],
      [0.45, 1],
      [0.6, 1],
    ],
    t,
  )

const movement: Movement = {
  keys: dense(12, (t) => handstand(add(TOP, [0, 0, 1], PUSH * pushed(t)))),
}

const { chest, hands } = handstand(TOP)
const { l } = frameOf(chest)
export const scene = withShoulders(
  equipped('handstand-hold', movement, {
    camera: { yaw: 55, pitch: 8 },
    still: 0.5,
    parts: heldDuring([0, 1], 4),
  }),
  { L: add(TOP, l, SHOULDER), R: add(TOP, l, -SHOULDER) },
  hands,
  [1, 0, 0],
)

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'heelL', on: 'wall' },
    { point: 'heelR', on: 'wall' },
  ],
  holds: [],
}
