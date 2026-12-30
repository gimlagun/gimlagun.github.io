import { add, frameOf, lerp, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { doorWithSheets, onSheet, spare } from '../door'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { feet, flat, kneesOver, sides, SPINE, type Pose } from '../poses'
import { onTrunk, rowed, solve } from '../rows'
import { authored } from '../scene'

// Sitting on the floor in front of the door with bent knees. The elbows come down to the ribs and lift
// the body, and the feet stay where they are and help.
const FACE = -0.62
const OUT = 0.2
const LEAN = -14
const camera = { yaw: 36, pitch: 8 }
const turn = { pitch: LEAN }
const { u } = frameOf(turn)
const on = sides((side) => flat({ ball: [-0.4, side * 0.12, 0], toward: 0 }))
const SEAT: V3 = [0.16, 0, 0.115]

/** The way of the hips from the floor, up and a little toward the door. */
const hipAt = (up: number): V3 => add(SEAT, [-0.25, 0, 1], up)
const neckAt = (up: number) => add(hipAt(up), u, SPINE)
const atShoulders = (up: number): V3 =>
  onTrunk(neckAt(up), turn, { forward: 0.17, down: 0.05, out: OUT })

/** The hands hold the sheets where long arms end on the floor. How high the pull goes follows. */
const held: V3 = (() => {
  const toward = (far: number): V3 => {
    const root = add(neckAt(0), [0, OUT, 0])
    const top: V3 = [FACE + 0.01, OUT, 2.02]
    return lerp(root, top, far)
  }
  return toward(solve(0, 1, (far) => -spare(neckAt(0), toward(far))))
})()
const along = onSheet(FACE, held)
const TOP = solve(0, 0.8, (up) => {
  const [hand, chest] = [along(atShoulders(up)), atShoulders(up)]
  return chest[2] - hand[2]
})

function pose(pulled: number): Pose {
  const up = TOP * pulled
  const [x, , z] = along(lerp(add(neckAt(up), [0, OUT, 0]), atShoulders(up), pulled))
  const hip = hipAt(up)
  return {
    hip,
    pelvis: turn,
    chest: turn,
    face: { pitch: LEAN - 8 },
    ...feet(on),
    knees: kneesOver(hip, turn, on),
    hands: sides((side) => [x, side * OUT, z]),
    elbows: sides((side) => [0.3, side * 0.7, -1]),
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
