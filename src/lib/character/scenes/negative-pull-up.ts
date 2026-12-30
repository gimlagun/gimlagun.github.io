import { RAD, TOES, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { plyoBox } from '../equipment/furniture'
import { gripped, hangFrom, onPullUpBar, pullUp } from '../hanging'
import { dense, ease } from '../keys'
import type { Key, Movement } from '../perform'
import { onToes, sides, spot } from '../poses'

const WIDTH = 0.62
const BOX = 0.36
const place = pullUp({ width: WIDTH })

/** Hanging this far up. Bent knees keep the feet clear of the box. */
const hang = (up: number, knee: number, thigh = 0, point = 35) =>
  hangFrom({
    ...place(up),
    width: WIDTH,
    elbows: [-0.35 + 0.25 * up, 0.8, -1],
    face: -8 * up,
    legs: { thigh, knee, point },
  })

/** Hanging with both feet on the box, flat or with the heels up. */
const standing = (up: number, heel = 0) => {
  const pose = hang(up, 60)
  // The toes of a shoe only bend on the floor: here the tips stay on the box.
  const z = BOX + TOES * Math.sin(heel * RAD)
  const on = sides((_, k) => onToes(spot(k, -0.12, { z, out: 0.09, toesOut: 3 }), heel))
  const knees: V3 = [-1, 0, 0]
  return {
    ...pose,
    feet: { L: on.L.at, R: on.R.at },
    toes: { L: on.L.toes, R: on.R.toes },
    instep: { L: on.L.instep, R: on.R.instep },
    knees: { L: knees, R: knees },
  }
}

const LOWER = 0.72
const movement: Movement = {
  keys: [
    // Four seconds from the chin over the bar to straight arms.
    ...dense(30, (t) => {
      const up = ease(
        [
          [0.05, 1],
          [LOWER - 0.01, 0],
        ],
        t,
      )
      return hang(up, 78 - 6 * up, 4)
    }).filter(({ t }) => t < LOWER - 0.01),
    { t: LOWER, ...hang(0, 78, 4) },
    { t: 0.755, ...hang(0, 78, 6) },
    // The feet find the box.
    { t: 0.795, ...hang(0, 104, 50, 8) },
    { t: 0.835, ...standing(0) },
    { t: 0.86, ...standing(0) },
    // A jump takes the body back to the top: the legs push until they are straight and the arms pull.
    { t: 0.88, ...standing(0.1) },
    { t: 0.89, ...standing(0.24, 18) },
    { t: 0.904, ...standing(0.44, 44) },
    { t: 0.925, ...hang(0.78, 14, 3) },
    { t: 0.955, ...hang(1, 60, 4) },
  ] satisfies Key[],
}

export const scene = onPullUpBar(movement, {
  gear: () => [{ ...plyoBox(0, 0.5, BOX), name: 'box' }],
  camera: { yaw: 48, pitch: 6 },
  still: 0.3,
  reps: 1,
  start: 0.84,
})

export const checks: SceneChecks = {
  ...gripped,
  planted: [
    ...gripped.planted,
    { point: 'footL', on: 'box', from: 0.835, to: 0.88 },
    { point: 'footR', on: 'box', from: 0.835, to: 0.88 },
  ],
  quick: 20,
}
