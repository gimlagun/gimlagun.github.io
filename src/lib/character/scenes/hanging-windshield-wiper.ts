import { add, frameOf, HIP, RAD, SHOULDER, type Turn, type V3 } from '../body'
import type { SceneChecks } from '../checks/types'
import { ARM, gripped, hipsUnder, onPullUpBar, wrists } from '../hanging'
import { dense } from '../keys'
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import type { Movement } from '../perform'
import { sides } from '../poses'

const WIDTH = 0.6
/** Degrees that the arms point back from the bar, and that chest and pelvis lean back. */
const TILT = 22
const CHEST = -28
const PELVIS = -48
/** Between the legs and the line of the pelvis. */
const FOLD = 74
/** How far the pelvis turns to each side, how much farther the legs go from there, until they are
 * nearly level, and how far the shoulders give way to the other side. */
const TURN = 48
const FARTHER = 32
const SWAY = 0.035
const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002

const movement: Movement = {
  keys: dense(48, (t) => {
    // Straight up, to the left, straight up and to the right.
    const side = Math.sin(2 * Math.PI * t)
    // The weight of the legs is balanced by the body, on arms that stay straight.
    const away = SWAY * side
    const reach = (k: 1 | -1) => Math.sqrt(ARM ** 2 - (WIDTH / 2 - SHOULDER - k * away) ** 2)
    const [l, r] = [reach(-1), reach(1)]
    const [x, , z] = wrists(WIDTH).L
    const long = (l + r) / 2
    const neck: V3 = [x + long * Math.sin(TILT * RAD), 0, z - long * Math.cos(TILT * RAD)]
    // One shoulder comes up as far as its arm is shorter.
    const roll = Math.asin((l - r) / (2 * SHOULDER * Math.cos((TILT - CHEST) * RAD))) / RAD
    const beside = (p: V3): V3 => [p[0], p[1] + away, p[2]]
    const hip = beside(hipsUnder(neck, CHEST, PELVIS))
    const pelvis: Turn = { pitch: PELVIS, twist: TURN * side }
    const { l: left, u } = frameOf(pelvis)
    const { f } = frameOf({ pitch: PELVIS, twist: (TURN + FARTHER) * side })
    const along = (forward: number, up: number): V3 => add(add([0, 0, 0], f, forward), u, up)
    const [c, s] = [Math.cos(FOLD * RAD), Math.sin(FOLD * RAD)]
    const leg = along(s, c)
    const back = along(-c, s)
    // Pointed: the toes go on along the leg.
    const toes = add(add([0, 0, 0], leg, 0.7), back, 0.7)
    const instep = add(add([0, 0, 0], leg, -0.7), back, 0.7)
    return {
      hip,
      pelvis,
      chest: { pitch: CHEST, roll },
      face: { pitch: 0 },
      hands: wrists(WIDTH),
      elbows: sides((out): V3 => [0.2, out, -0.4]),
      feet: sides((out) => add(add(hip, left, -out * HIP), leg, LEG)),
      toes: { L: toes, R: toes },
      instep: { L: instep, R: instep },
      knees: back,
    }
  }),
}

export const scene = onPullUpBar(movement, { camera: { yaw: 66, pitch: 6 }, still: 0.25, reps: 2 })

export const checks: SceneChecks = gripped
