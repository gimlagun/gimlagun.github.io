// Hand weights and balls.
import { add, BALL, cross, lerp, sub, unit, type Gear, type Side, type V3 } from '../body'
import type { Area, Figure } from './types'

export type WeightHints = {
  /** Dumbbells held palms in, this far out from the middle, clear of the thighs. */
  bellsBeside?: number
  /** A kettlebell balanced upside down above the fist. */
  bottomsUp?: boolean
}

export function dumbbell(at: V3, axis: V3 = [0, 1, 0], upright = false): Gear[] {
  const y = (k: number): V3 => add(at, axis, k)
  return [
    { kind: 'rod', a: y(-0.1), b: y(0.1), r: 0.014 },
    { kind: 'disc', at: y(-0.1), axis, r: 0.065, thick: 0.06, upright },
    { kind: 'disc', at: y(0.1), axis, r: 0.065, thick: 0.06, upright },
  ]
}
const named = (name: string, gear: Gear[]) => gear.map((item) => ({ ...item, name }))

const DOWN: V3 = [0, 0, -1]
/** Wrists closer than this hold one weight together. `handsOut` brings them there. */
const TOGETHER = 0.18
/** From the grip to the middle of a kettlebell. */
const BELL_DROP = 0.135
/** Radius of the ab wheel. */
const WHEEL = 0.08

const smooth = (from: number, to: number, value: number) => {
  const u = Math.max(0, Math.min(1, (value - from) / (to - from)))
  return u * u * (3 - 2 * u)
}
const palm = ({ body: { arms } }: Figure, k: Side) => lerp(arms[k].end, arms[k].tip, 0.35)
const between = (figure: Figure) => lerp(palm(figure, 'L'), palm(figure, 'R'), 0.5)
const loaded = ({ animation: { loadSide } }: Figure): Side[] => (loadSide ? [loadSide] : ['L', 'R'])
const share = ({ body: { arms } }: Figure) => Math.hypot(...sub(arms.L.end, arms.R.end)) < TOGETHER

/** One dumbbell hanging upright from both palms, which hold its upper end. */
const sharedDumbbell = (figure: Figure) =>
  named('dumbbell', dumbbell(add(between(figure), DOWN, 0.12), [0, 0, 1]))

/** A dumbbell in the palm. Under a hand on the floor it lies on the floor. */
function gripped(figure: Figure, k: Side, axis: V3, upright = false): Gear[] {
  const at = palm(figure, k)
  const low = 1 - smooth(0.12, 0.16, figure.body.arms[k].end[2])
  const rest: V3 = [at[0], at[1], Math.max(0.065, at[2] + (0.065 - at[2]) * low)]
  return named(`dumbbell${k}`, dumbbell(rest, axis, upright))
}

/** Square to the hand and in the plane that the arm moves in: thumbs lead, palms face each other. */
const neutral = (figure: Figure) =>
  loaded(figure).flatMap((k) => {
    const { end, tip } = figure.body.arms[k]
    const square = unit(cross(figure.body.pelvis.l, sub(tip, end)))
    const standing = 1 - smooth(0.12, 0.3, end[2])
    return gripped(figure, k, unit(lerp(square, [1, 0, 0], standing)))
  })

/** The way from the grip to the middle of the bell. */
function bellWay({ animation, hints, body }: Figure, k: Side): V3 {
  const { root, mid, end } = body.arms[k]
  const fore = unit(sub(end, mid))
  if (hints.bottomsUp) return fore
  const hanging = animation.loadUpright ? DOWN : fore
  // Over a raised fist the bell lies on the back of the forearm: outside it in the rack, behind it
  // overhead.
  const out = k === 'L' ? 1 : -1
  const high = smooth(-0.3, 0.6, unit(sub(mid, root))[2])
  const rack = add([0, 0, 0], body.chest.l, out)
  const behind = add(add([0, 0, 0], body.chest.f, -0.85), body.chest.l, 0.5 * out)
  const side = lerp(rack, behind, high)
  const resting = unit(add(side, fore, -0.75))
  return unit(lerp(hanging, resting, smooth(0, 0.7, fore[2])))
}

/** With the bell on the side that `way` points to, and the handle along `across`. */
export function kettlebell(grip: V3, way: V3, across: V3): Gear[] {
  const middle = add(grip, way, BELL_DROP)
  const corner = (along: number, wide: number) => add(add(middle, way, -along), across, wide)
  return [
    { kind: 'rod', a: middle, b: middle, r: 0.085 },
    {
      kind: 'band',
      points: [
        corner(0.05, 0.05),
        corner(BELL_DROP, 0.045),
        corner(BELL_DROP, -0.045),
        corner(0.05, -0.05),
      ],
      r: 0.015,
    },
  ]
}

const kettlebells = (_: unknown, figure: Figure) => {
  const { l } = figure.body.pelvis
  if (share(figure)) {
    const { L, R } = figure.body.arms
    const fore = unit(add(sub(L.end, L.mid), sub(R.end, R.mid)))
    const way = figure.animation.loadUpright ? DOWN : fore
    return { gear: kettlebell(between(figure), way, l) }
  }
  return {
    gear: loaded(figure).flatMap((k) => {
      const way = bellWay(figure, k)
      return named(`kettlebell${k}`, kettlebell(palm(figure, k), way, unit(cross(l, way))))
    }),
  }
}

const dumbbells = (_: unknown, figure: Figure) => ({
  gear: share(figure) ? sharedDumbbell(figure) : neutral(figure),
})

export const weights = {
  loads: {
    kettlebell: { side: kettlebells, front: kettlebells },
    'dumbbell-end': {
      side: (_, figure) => {
        if (share(figure)) return { gear: sharedDumbbell(figure) }
        const beside = figure.hints.bellsBeside
        return {
          gear: loaded(figure).flatMap((k) =>
            gripped(figure, k, beside ? [1, 0, 0] : [0, 1, 0], Boolean(beside)),
          ),
        }
      },
      // Arms that open to the sides hold the dumbbells front to back.
      front: dumbbells,
    },
    dumbbell: { side: dumbbells, front: dumbbells },
  },
  props: {
    ball: {
      side: (_, figure) => {
        const held = between(figure)
        const { ball, sides } = figure.skeleton
        if (!ball) return { ball: held }
        // The animation's ball sits a little off the wrists while they hold it, and leaves them in a
        // throw.
        const wrist = lerp([...sides.L.wrist, 0], [...sides.R.wrist, 0], 0.5)
        const away = Math.hypot(ball[0] - wrist[0], ball[1] - wrist[1])
        return { ball: lerp(held, [ball[0], 0, Math.max(ball[1], BALL)], smooth(0.1, 0.2, away)) }
      },
    },
    wheel: {
      side: (_, figure) => {
        const at = between(figure)
        // It always rolls on the floor, whatever a centimetre the hands rise or sink.
        const middle: V3 = [at[0], 0, WHEEL]
        const handle = (y: number): V3 => [middle[0], y, middle[2]]
        return {
          gear: [
            { kind: 'rod', a: handle(-0.19), b: handle(0.19), r: 0.015 },
            { kind: 'disc', at: middle, axis: [0, 1, 0], r: WHEEL, thick: 0.05 },
          ],
        }
      },
    },
  },
} satisfies Area
