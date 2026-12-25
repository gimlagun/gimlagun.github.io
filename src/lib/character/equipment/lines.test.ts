// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { lerp, PAINT, type Body, type Gear, type V3 } from '../body'
import { partsOf, sinks, toGear } from '../checks/shapes'
import { animationOf, converted } from '../scene'
import type { LiftHints } from './types'

const bodyOf = (id: string, t: number, hints?: LiftHints) =>
  converted(animationOf(id), { camera: { yaw: 30, pitch: 10 }, still: 0, hints }).body(t)

const named = ({ gear = [] }: Body, name: string) => gear.filter((item) => item.name === name)

/** From a point to the nearest piece. */
const distance = (p: V3, items: Gear[]) => Math.min(...items.map((item) => toGear(p, item)))

const moments = Array.from({ length: 24 }, (_, i) => i / 24)
const sides = ['L', 'R'] as const

const palm = ({ arms }: Body, k: 'L' | 'R') => lerp(arms[k].end, arms[k].tip, 0.35)

describe('bands, cables, bars and ropes', () => {
  it.each(['band-curl', 'band-squat', 'band-overhead-press', 'good-morning'])(
    'runs the band of %s from under both feet to both hands, clear of the trunk',
    (id) => {
      for (const t of moments) {
        const body = bodyOf(id, t)
        const band = named(body, 'body band')
        for (const k of sides) {
          expect(distance(palm(body, k), band)).toBeLessThan(0)
          const heel = body.legs[k].shoe[1] as V3
          const toe = body.legs[k].shoe[2] as V3
          expect(distance(lerp(heel, toe, 0.5), band)).toBeLessThan(0.05)
        }
        const { torso } = partsOf(body)
        const deepest = Math.max(...torso.flatMap((part) => band.map((item) => sinks(part, item))))
        expect(deepest).toBeLessThan(0.03)
      }
    },
  )

  it.each(['jump-rope', 'double-unders'])('turns the rope of %s around the jumper', (id) => {
    for (const k of sides) {
      for (const t of moments) {
        const body = bodyOf(id, t)
        expect(distance(palm(body, k), named(body, 'rope'))).toBeLessThan(0)
      }
    }
  })

  /** Height of the rope in the middle of the figure, where it passes the head and the feet. */
  const middle = (body: Body) =>
    named(body, 'rope')
      .flatMap((item) => (item.kind === 'band' ? item.points : []))
      .filter(([, y]) => Math.abs(y) < 1e-6)[0]?.[2] ?? Number.NaN

  it.each([
    ['jump-rope', [0], [0.5]],
    ['double-unders', [0, 0.5], [0.35, 0.65]],
  ])('passes the rope of %s over the head and under the feet in the air', (id, over, under) => {
    for (const t of over) {
      const body = bodyOf(id, t)
      expect(middle(body)).toBeGreaterThan(body.head[2] + PAINT.head)
    }
    for (const t of under) {
      const body = bodyOf(id, t)
      const soles = sides.flatMap((k) => body.legs[k].shoe.map(([, , z]) => z))
      expect(middle(body)).toBeLessThan(Math.min(...soles))
    }
  })

  it('keeps the cables of a crossover out of the body', () => {
    for (const t of moments) {
      const body = bodyOf('cable-fly', t)
      const cable = named(body, 'cable')
      const { torso } = partsOf(body)
      const deepest = Math.max(...torso.flatMap((part) => cable.map((item) => sinks(part, item))))
      expect(deepest).toBeLessThan(0.03)
    }
  })

  it.each(['internal-rotation', 'external-rotation'])(
    'keeps the tying point of %s in one place',
    (id) => {
      const tie = (t: number) => named(bodyOf(id, t), 'bandAnchor')[0]
      for (const t of moments) expect(tie(t)).toEqual(tie(0))
    },
  )

  it.each(['lat-pulldown', 'machine-chest-press', 't-bar-row', 'chest-dip', 'archer-pull-up'])(
    'puts the grip of %s in both hands',
    (id) => {
      for (const t of moments) {
        const body = bodyOf(id, t)
        for (const k of sides) expect(distance(palm(body, k), body.gear ?? [])).toBeLessThan(0.025)
      }
    },
  )
})
