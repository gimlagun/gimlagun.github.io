import type { SceneChecks } from '../checks/types'
import { RAD, type Gear, type V3 } from '../body'
import { dense, ease } from '../keys'
import { along, heldDumbbell, pressing, type Reach } from '../overhead'
import { perform, type Movement } from '../perform'
import { seated } from '../poses'
import type { CharacterScene } from '../scene'

// Seated. In front of the chin with the palms to the face, then the elbows swing out while the arms turn
// half round, and the palms face forward at the top.
const PATH: [number, Reach][] = [
  [0, [0.235, 0.16, 0.075]],
  [0.3, [0.17, 0.275, 0.155]],
  [0.6, [0.08, 0.335, 0.33]],
  [1, [0.005, 0.2, 0.538]],
]
const press = (t: number) =>
  ease(
    [
      [0.04, 0],
      [0.42, 1],
      [0.52, 1],
      [0.97, 0],
    ],
    t,
  )
const SEAT = 0.44
const camera = { yaw: 56, pitch: 8 }
const movement: Movement = {
  handsOnChest: true,
  grips: true,
  keys: dense(36, (t) => {
    const up = press(t)
    const open = Math.min(1, up / 0.6)
    return {
      ...seated({ height: SEAT, lean: -4, width: 0.32, toesOut: 12 }),
      face: {},
      ...pressing(along(PATH, up), [0.5 - 0.2 * open, 0.15 + 0.85 * open, -1 + 0.5 * up], -4),
    }
  }),
}
const BEHIND = 3
const pad = (a: V3, b: V3): Gear => ({
  kind: 'slab',
  a,
  b,
  across: [0, 1, 0],
  wide: 0.3,
  thick: 0.07,
  back: BEHIND,
  name: 'bench',
})
const post = (a: V3, b: V3): Gear => ({ kind: 'rod', a, b, r: 0.022, back: BEHIND, name: 'bench' })
const bench: Gear[] = [
  post([0.13, 0, 0], [0.13, 0, SEAT - 0.05]),
  post([-0.2, 0, 0], [-0.2, 0, SEAT - 0.05]),
  post([-0.2, 0, 0.022], [0.13, 0, 0.022]),
  pad([0.15, 0, SEAT - 0.035], [-0.25, 0, SEAT - 0.035]),
  pad([0.158, 0, SEAT + 0.03], [0.19, 0, SEAT + 0.5]),
]

export const scene: CharacterScene = {
  camera,
  still: 0,
  reps: 1,
  body: (t) => {
    const body = perform(movement, t)
    const turn = 180 * Math.min(1, press(t) / 0.75) * RAD
    // From across the figure, by front to back, to across again.
    const axis = (out: 1 | -1): V3 => [Math.sin(turn), out * Math.cos(turn), 0]
    return {
      ...body,
      gear: [
        ...bench,
        ...heldDumbbell(camera, body, 'L', axis(-1)),
        ...heldDumbbell(camera, body, 'R', axis(1)),
      ],
    }
  },
}

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }, { point: 'hip', on: 'bench' }],
  holds: [
    { hand: 'L', what: 'dumbbellL' },
    { hand: 'R', what: 'dumbbellR' },
  ],
}
