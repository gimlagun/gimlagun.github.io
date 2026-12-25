// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { add, dot, sub, unit, type Body, type V3 } from './body'
import { checkScene, describeFinding } from './checks/check'
import {
  between,
  flowing,
  onSlope,
  onStairs,
  RUN,
  SPRINT,
  strider,
  striding,
  WALK,
  type Gait,
  type Step,
} from './gait'
import { perform } from './perform'
import { atSides } from './poses'

const gaits: [string, Gait, number][] = [
  ['walking', WALK, 30],
  ['running', RUN, 18],
  ['sprinting', SPRINT, 14],
]
const times = Array.from({ length: 96 }, (_, i) => i / 96)
const stepOf = (gait: Gait) => gait.steps[0] as Step
const lowest = (body: Body, k: 'L' | 'R') => Math.min(...body.legs[k].shoe.map(([, , z]) => z))
const kneeBend = ({ legs: { L } }: Body) =>
  (Math.acos(dot(unit(sub(L.mid, L.root)), unit(sub(L.end, L.mid)))) * 180) / Math.PI

/** The legs as seen by someone who stands beside the road: the floor stays and the figure passes. */
function passing(gait: Gait) {
  const body = flowing(strider(gait))
  return (t: number): Body => {
    const now = body(t)
    const by = (p: V3) => add(p, [-gait.stride * t, 0, 0])
    const leg = ({ root, mid, end, shoe }: Body['legs']['L']) => ({
      root: by(root),
      mid: by(mid),
      end: by(end),
      shoe: shoe.map(by),
    })
    return { ...now, legs: { L: leg(now.legs.L), R: leg(now.legs.R) } }
  }
}

describe('gait', () => {
  it.each(gaits)('%s: a standing foot goes back exactly with the floor', (_, gait, frames) => {
    const { settled, rises, to } = stepOf(gait)
    const scene = { body: passing(gait), camera: { yaw: 0, pitch: 0 }, still: 0 }
    const found = checkScene(scene, frames, {
      planted: [
        ...(stepOf(gait).middle === 0
          ? [{ point: 'footL' as const, from: settled, to: rises }]
          : []),
        { point: 'ballL', from: settled, to },
        { point: 'ballR', from: 0.5 + settled, to: Math.min(0.99, 0.5 + to) },
      ],
      holds: [],
    })
    expect(found.filter(({ rule }) => rule === 'planted').map(describeFinding)).toEqual([])
  })

  it.each(gaits)('%s: no foot goes through the floor or stretches its leg', (_, gait) => {
    const body = flowing(strider(gait))
    for (const t of times) {
      expect(lowest(body(t), 'L')).toBeGreaterThan(-0.005)
      expect(kneeBend(body(t))).toBeGreaterThan(5)
    }
  })

  it('always has a foot down in walking, and floats between steps in running', () => {
    const inAir = (gait: Gait) => {
      const body = flowing(strider(gait))
      return times.filter((t) => Math.min(lowest(body(t), 'L'), lowest(body(t), 'R')) > 0.012)
    }
    expect(inAir(WALK)).toEqual([])
    expect(inAir(RUN).length).toBeGreaterThan(9)
    expect(inAir(SPRINT).length).toBeGreaterThan(inAir(RUN).length)
  })

  it('swings the arm of one side with the leg of the other', () => {
    const { arms, legs } = flowing(strider(WALK))(0)
    expect(legs.L.end[0]).toBeLessThan(legs.R.end[0])
    expect(arms.L.end[0]).toBeGreaterThan(arms.R.end[0])
  })

  it('carries with quiet hands, also as a movement with keys', () => {
    const carrying = strider(WALK, atSides(WALK.lean))
    const hands = times.map((t) => carrying(t).hands)
    expect(new Set(hands.map((pair) => JSON.stringify(pair))).size).toBe(1)
    const exact = flowing(carrying)
    const keyed = striding(WALK, atSides(WALK.lean))
    for (const t of times) {
      const apart = sub(perform(keyed, t).legs.L.end, exact(t).legs.L.end)
      expect(Math.hypot(...apart)).toBeLessThan(0.01)
    }
  })

  it('finds a gait on the way between two', () => {
    expect(between(RUN, SPRINT, 0)).toEqual(RUN)
    expect(between(RUN, SPRINT, 1).stride).toBeCloseTo(SPRINT.stride)
    expect(stepOf(between(RUN, SPRINT, 0.5)).knee.most).toBeCloseTo(
      (stepOf(RUN).knee.most + stepOf(SPRINT).knee.most) / 2,
    )
  })

  it('keeps the feet on a slope and on stairs', () => {
    const slope = { degrees: 10, up: 0.3, ahead: 1, behind: 1, wide: 0.5, thick: 0.05 }
    const uphill = onSlope(flowing(strider(WALK)), slope)(0.2)
    const [x, , z] = uphill.legs.L.shoe[1] as V3
    expect(z).toBeCloseTo(0.3 - x * Math.tan(Math.PI / 18) + 0.01, 2)

    const step = { ...stepOf(WALK), land: 0 }
    const climb = onStairs({ ...WALK, floor: 0.33, steps: [step] }, 0.29, 0.165)
    for (const t of [0, 0.1, 0.2]) expect(lowest(climb(t), 'L')).toBeCloseTo(0.34 - 0.33 * t, 2)
  })
})
