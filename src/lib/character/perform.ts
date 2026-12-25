// Plays authored movements, in which the pelvis and the chest turn separately.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  BALL,
  bend,
  bendToes,
  clearOfRibs,
  dot,
  footOnBall,
  frameOf,
  HIP,
  lerp,
  shoeOf,
  SHOULDER,
  sub,
  unit,
  type Body,
  type Gear,
  type Side,
  type Turn,
  type V3,
} from './body'

export type Key = {
  t: number
  hip: V3
  pelvis: Turn
  chest: Turn
  /** Hand positions: in space, or measured from the neck along the chest (forward, left, up). */
  hands: Record<Side, V3>
  feet: Record<Side, V3>
  toes: Record<Side, V3>
  /** Where the knees point, for both or per side. */
  knees: V3 | Record<Side, V3>
  /** Which way the top of the feet faces. Up by default. */
  instep?: V3 | Record<Side, V3>
  /** Degrees that the heel is up, for the feet in `onBall`. */
  heels?: Partial<Record<Side, number>>
  /** Where the face looks, when it does not follow the chest. */
  face?: Turn
  elbows?: V3 | Record<Side, V3>
  /** With elbows 'out': 1 brings that elbow forward and toward the hips, 0 leaves it out. */
  tuck?: Record<Side, number>
  /** Set only on keys in a throw: 'hands' where the ball leaves or meets them, a place in between. */
  ball?: V3 | 'hands'
}
export type Movement = {
  keys: Key[]
  handsOnChest?: boolean
  /** Feet measured from the hips instead of placed in space. */
  feetOnHip?: boolean
  /** Feet that stand on the ball: `feet` is where the ball of the foot touches the floor and `toes`
   * where it points along the floor. It stays there while the foot turns and `heels` lifts the heel. */
  onBall?: Side[]
  elbows?: V3 | 'out'
  holdsBall?: boolean
  /** This arm stays locked straight up with a kettlebell, wherever the shoulder goes. */
  overhead?: Side
  /** Where the fingers point when a hand lies on the floor. It bends there instead of going through. */
  fingers?: V3
  /** Hands closed around a bar: no fingers past it. */
  grips?: boolean
  gear?: (body: Pick<Body, 'arms' | 'legs'>) => Gear[]
}

/** A value given for both sides or per side. */
const sided = (value: V3 | Record<Side, V3> | undefined, k: Side) =>
  Array.isArray(value) ? value : value?.[k]

const TURNS = ['yaw', 'pitch', 'roll', 'twist'] as const

/**
 * A looping curve through one number of every key. It flows through the keys it passes on the way
 * and only stops where the movement turns round or holds.
 */
function curve(values: number[], times: number[], t: number): number {
  const count = values.length
  const v = (i: number) => values[((i % count) + count) % count] as number
  const at = (i: number) => (times[((i % count) + count) % count] as number) + Math.floor(i / count)
  let i = times.findLastIndex((time) => time <= t)
  if (i < 0) i = -1
  const slope = (k: number) => (v(k + 1) - v(k)) / (at(k + 1) - at(k))
  const tangent = (k: number) => {
    const [a, b] = [slope(k - 1), slope(k)]
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b)
  }
  const h = at(i + 1) - at(i)
  const u = (t - at(i)) / h
  const [u2, u3] = [u * u, u * u * u]
  return (
    v(i) * (2 * u3 - 3 * u2 + 1) +
    v(i + 1) * (3 * u2 - 2 * u3) +
    h * (tangent(i) * (u3 - 2 * u2 + u) + tangent(i + 1) * (u3 - u2))
  )
}

/** The body of an authored movement at loop time `t`. */
export function perform(movement: Movement, t: number): Body {
  const { keys, handsOnChest, feetOnHip, onBall, elbows } = movement
  const { holdsBall, overhead, fingers, grips, gear } = movement
  const times = keys.map((key) => key.t)
  const one = (get: (key: Key) => number) => curve(keys.map(get), times, t)
  const point = (get: (key: Key) => V3): V3 => [
    one((k) => get(k)[0]),
    one((k) => get(k)[1]),
    one((k) => get(k)[2]),
  ]
  const turn = (get: (key: Key) => Turn): Turn =>
    Object.fromEntries(TURNS.map((name) => [name, one((k) => get(k)[name] ?? 0)]))
  const hip = point((k) => k.hip)
  const pelvis = frameOf(turn((k) => k.pelvis))
  const chest = frameOf(turn((k) => k.chest))
  const middle = unit(add(pelvis.u, chest.u))
  const waist = add(hip, unit(add(pelvis.u, middle)), MANNEQUIN.torsoSegment)
  const neck = add(waist, chest.u, MANNEQUIN.torsoSegment)
  const arm = (k: Side) => {
    const sign = k === 'L' ? 1 : -1
    const root = add(neck, chest.l, SHOULDER * sign)
    let hand = point((key) => key.hands[k])
    if (handsOnChest) {
      hand = add(add(add(neck, chest.f, hand[0]), chest.l, hand[1]), chest.u, hand[2])
    }
    if (holdsBall) {
      // Palms on the sides of the ball, however close together the keys put them.
      const other = point((key) => key.hands[k === 'L' ? 'R' : 'L'])
      const own = point((key) => key.hands[k])
      const apart = sub(own, other)
      const outward = handsOnChest
        ? add(add(add([0, 0, 0], chest.f, apart[0]), chest.l, apart[1]), chest.u, apart[2])
        : apart
      hand = add(hand, unit(outward), BALL + 0.012 - Math.hypot(...apart) / 2)
    }
    const down = add(add([0, 0, 0], chest.u, -1), chest.l, 0.5 * sign)
    const tuck = one((key) => key.tuck?.[k] ?? 0)
    const open = add(add([0, 0, 0], chest.l, sign * (1 - 1.2 * tuck)), chest.f, 0.35 + 0.5 * tuck)
    const out = add(open, chest.u, -tuck)
    const pole = keys[0]?.elbows
      ? point((key) => sided(key.elbows, k) ?? down)
      : elbows === 'out'
        ? out
        : (elbows ?? down)
    if (overhead === k) hand = add(root, [0, 0, 1], 0.537)
    const bent = bend(root, hand, MANNEQUIN.upperArm, MANNEQUIN.forearm, pole)
    const limb = clearOfRibs({ root, ...bent }, neck, chest, k)
    let along = unit(sub(limb.end, limb.mid))
    if (fingers && overhead !== k) {
      const lifted = Math.max(0, Math.min(1, (limb.end[2] - 0.05) / 0.12))
      along = unit(lerp(unit(fingers), along, lifted))
    }
    return { ...limb, tip: add(limb.end, along, grips ? 0.03 : 0.09) }
  }
  const leg = (k: Side) => {
    const root = add(hip, pelvis.l, HIP * (k === 'L' ? 1 : -1))
    const place = point((key) => key.feet[k])
    const toward = point((key) => key.toes[k])
    const stand = onBall?.includes(k)
      ? footOnBall(
          place,
          toward,
          one((key) => key.heels?.[k] ?? 0),
        )
      : undefined
    const limb = bend(
      root,
      stand?.ankle ?? (feetOnHip ? add(hip, place) : place),
      MANNEQUIN.thigh,
      MANNEQUIN.shin,
      point((key) => sided(key.knees, k) as V3),
    )
    // The sole stays square to the shin's plane when the foot is off the floor.
    const top =
      stand?.up ??
      (keys[0]?.instep ? point((key) => sided(key.instep, k) ?? [0, 0, 1]) : ([0, 0, 1] as V3))
    const d = unit(stand?.d ?? toward)
    const up = unit(add(top, d, -dot(top, d)))
    return { root, ...limb, shoe: bendToes(shoeOf(limb.end, d, up)) }
  }
  const arms = { L: arm('L'), R: arm('R') }
  const legs = { L: leg('L'), R: leg('R') }
  const palm = (k: Side) => lerp(arms[k].end, arms[k].tip, 0.4)
  const held = lerp(palm('L'), palm('R'), 0.5)
  // In the air only between two keys of a throw, otherwise in the hands.
  const next = keys.findIndex((key) => key.t > t)
  const from = keys[next <= 0 ? keys.length - 1 : next - 1] as Key
  const to = keys[next < 0 ? 0 : next] as Key
  const start = next === 0 ? from.t - 1 : from.t
  const u = (t - start) / ((next < 0 ? 1 + to.t : to.t) - start)
  const placeOf = (key: Key): V3 =>
    Array.isArray(key.ball)
      ? key.ball
      : (perform({ ...movement, keys: keys.map((k) => ({ ...k, ball: undefined })) }, key.t).ball ??
        held)
  const thrown = from.ball && to.ball
  const ball = thrown ? lerp(placeOf(from), placeOf(to), u) : holdsBall ? held : undefined
  return {
    hip,
    waist,
    neck,
    head: add(neck, chest.u, 0.21),
    pelvis,
    chest,
    face: keys[0]?.face ? frameOf(turn((k) => k.face ?? k.chest)) : chest,
    arms,
    legs,
    ball,
    gear: gear?.({ arms, legs }),
    ...(overhead ? { bell: add(arms[overhead].end, [0, 0, 1], 0.1) } : {}),
  }
}
