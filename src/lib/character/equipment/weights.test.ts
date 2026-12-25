// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { ExerciseAnimation } from '@/lib/exerciseAnimation'
import { BALL, dot, sub, unit, type Body, type Gear } from '../body'
import { gearOf, partsOf, sinks } from '../checks/shapes'
import { animationOf, converted } from '../scene'
import type { LiftHints } from './types'

const TIMES = Array.from({ length: 24 }, (_, i) => i / 24)
const camera = { yaw: 30, pitch: 10 }
const bodies = (
  id: string,
  hints: LiftHints = {},
  change: Partial<ExerciseAnimation> = {},
): Body[] => {
  const scene = converted({ ...animationOf(id), ...change }, { camera, still: 0, hints })
  return TIMES.map((t) => scene.body(t))
}
/** The ball of a kettlebell, or the first piece of another thing. */
const first = (body: Body, name: string) => {
  const item = gearOf(body).get(name)?.[0]
  if (item?.kind !== 'rod') throw new Error(`No ${name}`)
  return item
}
const deepest = (body: Body, part: 'thighL' | 'torso', items: Gear[] = []) =>
  Math.max(...partsOf(body)[part].flatMap((solid) => items.map((item) => sinks(solid, item))))

describe('dumbbells', () => {
  it('stay square to the hand and clear of the thighs and the torso', () => {
    for (const body of bodies('hammer-curl', { bellsBeside: 0.265 })) {
      const { a, b } = first(body, 'dumbbellL')
      const { end, tip } = body.arms.L
      expect(dot(unit(sub(b, a)), unit(sub(tip, end)))).toBeCloseTo(0, 5)
      const items = gearOf(body).get('dumbbellL')
      expect(deepest(body, 'thighL', items)).toBeLessThan(0.03)
      expect(deepest(body, 'torso', items)).toBeLessThan(0.03)
    }
  })

  it('lie on the floor under a planted hand', () => {
    const planted = bodies('devil-press', { bellsBeside: 0.265 })[6] as Body
    const { a, b } = first(planted, 'dumbbellL')
    expect(a[2]).toBeCloseTo(0.065, 2)
    expect(b[2]).toBeCloseTo(0.065, 2)
  })

  it('are one when both hands meet, and it hangs upright', () => {
    for (const body of bodies('dumbbell-pullover', { handsOut: 0.06 })) {
      expect([...gearOf(body).keys()].filter((name) => name.startsWith('dumbbell'))).toEqual([
        'dumbbell',
      ])
      const { a, b } = first(body, 'dumbbell')
      expect(Math.abs(unit(sub(b, a))[2])).toBeCloseTo(1, 5)
    }
    expect([...gearOf(bodies('dumbbell-sumo-squat')[0] as Body).keys()]).toEqual(['dumbbell'])
  })
})

describe('kettlebells', () => {
  it('hang from two hands together, and one from each hand apart', () => {
    const names = (body?: Body) => [...gearOf(body as Body).keys()]
    expect(names(bodies('kettlebell-swing', { handsOut: 0.045 })[0])).toEqual(['kettlebell'])
    expect(names(bodies('kettlebell-front-squat')[0])).toEqual(['kettlebellL', 'kettlebellR'])
  })

  it('rest on the forearm in the rack and overhead, below the fist', () => {
    const press = bodies('kettlebell-press')
    for (const body of [press[0], press[12]] as Body[]) {
      expect(first(body, 'kettlebellL').a[2]).toBeLessThan(body.arms.L.tip[2])
    }
  })

  it('stand above the fist only when told so', () => {
    for (const body of bodies('bottoms-up-carry', { bottomsUp: true })) {
      expect(first(body, 'kettlebellL').a[2]).toBeGreaterThan(body.arms.L.end[2] + 0.1)
    }
  })
})

describe('ball', () => {
  it('stays between the palms until it is thrown, and never sinks into the floor', () => {
    const pass = bodies('medicine-ball-chest-pass', { handsOut: 0.127 })
    const reach = ({ ball, arms }: Body) =>
      ball ? Math.hypot(ball[0] - arms.L.end[0], ball[2] - arms.L.end[2]) : Infinity
    expect(reach(pass[0] as Body)).toBeLessThan(0.1)
    expect(reach(pass[9] as Body)).toBeGreaterThan(0.25)
    for (const { ball } of bodies('medicine-ball-slam', { handsOut: 0.127 })) {
      expect(ball?.[2]).toBeGreaterThanOrEqual(BALL - 1e-6)
    }
  })
})

describe('ab wheel', () => {
  it('rolls on the floor under the hands', () => {
    for (const body of bodies('ab-wheel-rollout', { handsOut: 0.12 })) {
      const items = gearOf(body).get('wheel') ?? []
      const disc = items.find((item) => item.kind === 'disc')
      expect(disc?.kind === 'disc' && disc.at[2] - disc.r).toBeCloseTo(0, 5)
      const hand = partsOf(body).handL
      expect(
        Math.max(...hand.flatMap((solid) => items.map((item) => sinks(solid, item)))),
      ).toBeGreaterThan(-0.025)
    }
  })
})
