// What the hollow hold and the hollow rock share: the body in the shape of a shallow bowl, on its back
// with the head to the left.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, RAD, type V3 } from './body'
import { lyingSides, spine, type Pose } from './poses'

const LEG = MANNEQUIN.thigh + MANNEQUIN.shin - 0.002
const ARM = MANNEQUIN.upperArm + MANNEQUIN.forearm - 0.003

/** Directions in the side view, this many degrees up from the floor. */
const headward = (angle: number): V3 => [-Math.cos(angle * RAD), 0, Math.sin(angle * RAD)]
const footward = (angle: number): V3 => [Math.cos(angle * RAD), 0, Math.sin(angle * RAD)]

/** Lying flat with the arms overhead at `lift` 0, and at 1 a shallow bowl: the lower back down, the
 * shoulders and the straight legs a little up, the arms beside the ears. `turn` tips the whole shape
 * about the hips, shoulders up, by that many degrees. `breath` raises the ribs a trace. */
export function hollow(hip: V3, { lift = 1, turn = 0, breath = 0 } = {}): Pose {
  const ribs = 28 * lift + turn + breath
  const [pelvis, chest] = [
    { yaw: 180, pitch: -90 - 15 * lift + turn },
    { yaw: 180, pitch: -90 + ribs },
  ]
  const neck = add(hip, spine(pelvis, chest))
  const arms = -7.5 + 11 * lift + ribs
  const legs = -1 + 15 * lift - turn
  // The feet stand up on the heels while they lie, and point in the hold.
  const toes = legs + 78 - 48 * lift
  return {
    hip,
    pelvis,
    chest,
    face: { yaw: 180, pitch: -90 + ribs + 10 * lift },
    hands: lyingSides((side) => add(add(neck, [0, side * 0.185, 0]), headward(arms), ARM)),
    elbows: lyingSides((side): V3 => [0, side, -0.3]),
    feet: lyingSides((side) => add(add(hip, [0, side * 0.06, 0]), footward(legs), LEG)),
    toes: { L: footward(toes), R: footward(toes) },
    instep: footward(toes + 90),
    knees: footward(legs + 90),
  }
}
