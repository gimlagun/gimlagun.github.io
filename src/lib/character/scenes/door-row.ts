import { add, frameOf, HIP, lerp, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { doorWithSheets, onSheet, spare } from '../door'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, flat, sides, SPINE, type Pose } from '../poses'
import { elbowsBack, onTrunk, rowed, solve } from '../rows'
import { authored } from '../scene'
import { LEG } from './push-up'

// Leaning back from the door in one line from the ankles to the head. The arms pull the chest toward it.
const FACE = -0.62
const OUT = 0.17
const camera = { yaw: 34, pitch: 8 }
const on = sides((side) => flat({ ball: [-0.1, side * HIP, 0], toward: 0 }))
const { ankle } = on.R

/** The body `lean` degrees back from upright. */
function leaning(lean: number) {
  const turn = { pitch: -lean }
  const { u } = frameOf(turn)
  const hip = add([ankle[0], 0, ankle[2]], u, LEG)
  return { hip, turn, neck: add(hip, u, SPINE) }
}
const atChest = (lean: number): V3 => {
  const { neck, turn } = leaning(lean)
  return onTrunk(neck, turn, { forward: 0.17, down: 0.2, out: OUT })
}
const UP = 14
const along = onSheet(FACE, atChest(UP))
/** Straight arms point along the sheet. */
const long = (lean: number) => along(add(leaning(lean).neck, [0, OUT, 0]))
const LOW = solve(UP, 60, (lean) => -spare(leaning(lean).neck, long(lean)))

function pose(pulled: number): Pose {
  const lean = LOW + (UP - LOW) * pulled
  const { hip, turn } = leaning(lean)
  const [x, , z] = along(lerp(long(lean), atChest(lean), pulled))
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: -lean * 0.6 },
    ...feet(on),
    knees: [-1, 0, 0],
    hands: sides((side) => [x, side * OUT, z]),
    elbows: elbowsBack(turn, 0.4),
  }
}

const movement: Movement = {
  grips: true,
  keys: dense(36, (t) => pose(rowed(t))),
  gear: (body) => doorWithSheets(camera, body, FACE, OUT),
}

export const scene = authored(movement, { camera, still: 0.42, reps: 1 })

export const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'sheetL' },
    { hand: 'R', what: 'sheetR' },
  ],
}
