// Helpers to write the keys of authored movements.
import { add, lerp, RAD, sub, unit, type Body, type Gear, type V3 } from './body'
import type { Key } from './perform'

/** Many keys from a function of time: straight limbs then travel on arcs, not on chords. They cover the
 * loop up to `until`: 0.5 for the first half of `bothSides`. */
export const dense = (count: number, make: (t: number) => Omit<Key, 't'>, until = 1): Key[] =>
  Array.from({ length: count }, (_, i) => {
    const t = (i / count) * until
    return { t, ...make(t) }
  })

/** A value that eases between stops of [time, value] and loops back to the first. */
export function ease(stops: [number, number][], t: number): number {
  const loop = [...stops, [1 + (stops[0]?.[0] ?? 0), stops[0]?.[1] ?? 0] as [number, number]]
  const next = loop.findIndex(([time]) => time > t)
  // The end of the loop is its start.
  if (next < 0) return stops[0]?.[1] ?? 0
  const [t1, v1] = loop[next] as [number, number]
  const [t0, v0] = loop[Math.max(0, next - 1)] as [number, number]
  const u = t1 === t0 ? 0 : (t - t0) / (t1 - t0)
  return v0 + (v1 - v0) * u * u * (3 - 2 * u)
}

/** One repetition, from 0 at the top to 1 at the bottom: down with control, a stop, up a little faster
 * and a moment at the top. `stop` is when the stop begins and ends. */
export const repetition = (t: number, [from, to]: readonly [number, number] = [0.47, 0.55]) =>
  ease(
    [
      [0.03, 0],
      [from, 1],
      [to, 1],
      [0.94, 0],
    ],
    t,
  )
/** The `stop` of a press that rests on the floor for a moment. */
export const REST_ON_FLOOR = [0.43, 0.57] as const

/** Lying face down, head to the left, with the chest a little up. */
export const PRONE_NECK: V3 = [-0.4, 0, 0.17]
export const prone = {
  hip: [0.05, 0, 0.11],
  pelvis: { pitch: 90 },
  chest: { pitch: 80 },
  // Just out of reach, so the legs lie straight.
  feet: { L: [0.9, -0.12, 0.07], R: [0.9, 0.12, 0.07] },
  toes: { L: [1, 0, 0], R: [1, 0, 0] },
  knees: [0, 0, -1],
  instep: [0, 0, -1],
} satisfies Partial<Key>

/** Both hands of `prone`, mirrored: 0 degrees is overhead, 90 out to the side, 180 by the hips. */
export const wings = (degrees: number, reach: number, z = 0.17): Key['hands'] => {
  const x = PRONE_NECK[0] - reach * Math.cos(degrees * RAD)
  const y = 0.168 + reach * Math.sin(degrees * RAD)
  return { L: [x, -y, z], R: [x, y, z] }
}

/** A cable from `pulley` to a short handle that both hands hold. */
export function cableTo(pulley: V3, { L, R }: Body['arms']): Gear[] {
  const [l, r] = [lerp(L.end, L.tip, 0.6), lerp(R.end, R.tip, 0.6)]
  const [middle, way] = [lerp(l, r, 0.5), unit(sub(r, l))]
  return [
    { kind: 'rod', a: pulley, b: middle, r: 0.007, name: 'cable' },
    {
      kind: 'rod',
      a: add(middle, way, -0.09),
      b: add(middle, way, 0.09),
      r: 0.014,
      name: 'handle',
    },
  ]
}
