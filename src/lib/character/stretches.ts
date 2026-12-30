// What slow stretches share: their tempo, a head that follows the look, and legs that lie on the floor.
import { add, bend, RAD, sub, type Body, type Side, type V3 } from './body'
import { ease } from './keys'
import { SPINE, withHead } from './poses'
import { heldDuring, type CharacterScene, type Part } from './scene'

/** Slowly in, a long hold and out again: 0 is before the stretch and 1 in it. */
export const stretched = (t: number, [into, out]: readonly [number, number] = [0.34, 0.76]) =>
  ease(
    [
      [0.03, 0],
      [into, 1],
      [out, 1],
      [0.98, 0],
    ],
    t,
  )

/** Breaths during a hold, two unless told otherwise, from 0 to 1, and still outside it. */
export const breath = (t: number, from: number, to: number, times = 2) =>
  t <= from || t >= to ? 0 : (1 - Math.cos((2 * Math.PI * times * (t - from)) / (to - from))) / 2

/** A stretch or a hold that gives way by this share and comes back, with one breath in `hold`. Without it
 * the figure would be a photograph for as long as a workout holds it. */
export const alive = (into: number, t: number, [from, to]: Part, share = 0.06) =>
  into - share * breath(t, from, to, 1)

/** An exercise with repetitions stopped at the loop time `at`: the way there from its start, a long hold that
 * breathes, and back. For loops of 144 frames. */
export const stoppedAt = (repeated: CharacterScene, at: number, share: number): CharacterScene => {
  const hold: Part = [0.26, 0.76]
  const into = (t: number) => alive(stretched(t, [0.24, 0.78]), t, hold, share)
  return {
    ...repeated,
    reps: undefined,
    body: (t) => repeated.body(at * into(t)),
    still: 0.5,
    parts: heldDuring(hold, 4),
  }
}

/** The neck bends along with `face`: the head hangs, or looks up, whatever the chest does. */
export const headFollows = (scene: CharacterScene): CharacterScene =>
  withHead(scene, ({ neck, face }: Body) => add(neck, face.u, 0.21))

/** Open hands flat on a wall in front, fingers up. */
export const palmsOn = (scene: CharacterScene, hands: readonly Side[]): CharacterScene => ({
  ...scene,
  body: (t) => {
    const body = scene.body(t)
    const arms = { ...body.arms }
    for (const k of hands) arms[k] = { ...arms[k], tip: add(arms[k].end, [-0.005, 0, 0.09]) }
    return { ...body, arms }
  },
})

// ---------------------------------------------------------------- Hands and feet on the floor

/** From the shoulder to the wrist, almost straight. */
const ARM = 0.528

type Reach = { angle: number; open: number }
/** From the wrists to the hips when the back is so many degrees off the line of the straight arms. */
const lengthOf = (open: number) =>
  SPINE * Math.cos(open * RAD) + Math.sqrt(ARM ** 2 - (SPINE * Math.sin(open * RAD)) ** 2)

/** How hips at this place are reached from hands on the floor, with straight arms and a flat back. */
export function reachOf(hip: V3, hand: V3): Reach {
  const [x, , z] = sub(hip, hand)
  const far = Math.hypot(x, z)
  const cos = (SPINE ** 2 + far ** 2 - ARM ** 2) / (2 * SPINE * far)
  return { angle: Math.atan2(z, x) / RAD, open: Math.acos(Math.max(-1, Math.min(1, cos))) / RAD }
}
/** The hips and the lean of the back of such a reach. */
export function reached({ angle, open }: Reach, hand: V3): { hip: V3; lean: number } {
  const far = lengthOf(open)
  const hip = add(hand, [far * Math.cos(angle * RAD), 0, far * Math.sin(angle * RAD)])
  return { hip: [hip[0], 0, hip[2]], lean: 90 + angle - open }
}
export const leanOver = (hip: V3, hand: V3) => reached(reachOf(hip, hand), hand).lean

/** Where the hips of an upside-down V are: arms and back almost in one line, and legs of this length. */
export const pikeOver = ([x, , z]: V3, ankle: V3, leg: number): V3 =>
  bend([x, 0, z], [ankle[0], 0, ankle[2]], lengthOf(5), leg, [0, 0, 1]).mid
