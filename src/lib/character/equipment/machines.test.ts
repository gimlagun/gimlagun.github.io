// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { lerp, sub, type Body, type Gear, type V3 } from '../body'
import { lift, liftFront } from '../lift'
import { animationOf } from '../scene'

const moments = Array.from({ length: 12 }, (_, i) => i / 12)

function bodies(id: string): Body[] {
  const animation = animationOf(id)
  const toBody = animation.view === 'front' ? liftFront : lift
  return moments.map((t) => toBody(animation, t))
}

const gap = (a: V3, b: V3) => Math.hypot(...sub(a, b))

/** From a point to the nearest rod, or point of a band, of the machine. */
function reach(point: V3, gear: Gear[], name: string): number {
  const ends = gear
    .filter((item) => item.name === name)
    .flatMap((item) =>
      item.kind === 'rod' ? [lerp(item.a, item.b, 0.5)] : item.kind === 'band' ? item.points : [],
    )
  return Math.min(...ends.map((end) => gap(point, end)))
}

const palm = (body: Body, k: 'L' | 'R') => lerp(body.arms[k].end, body.arms[k].tip, 0.45)

describe('machines', () => {
  it.each(['cycling', 'bike-sprints', 'assault-bike'])('%s: a pedal under each foot', (id) => {
    const name = id === 'assault-bike' ? 'airBike' : 'bike'
    for (const body of bodies(id)) {
      for (const k of ['L', 'R'] as const) {
        const { shoe } = body.legs[k]
        const toe = lerp(shoe[2] as V3, shoe[7] as V3, 0.5)
        const heel = lerp(shoe[1] as V3, shoe[6] as V3, 0.5)
        expect(reach(lerp(heel, toe, 0.7), body.gear ?? [], name)).toBeLessThan(0.07)
      }
    }
  })

  it.each([
    ['machine-chest-press', 'chestPress'],
    ['machine-shoulder-press', 'chestPress'],
    ['seated-machine-row', 'rowMachine'],
    ['elliptical', 'elliptical'],
    ['assault-bike', 'airBike'],
    ['pec-deck', 'pecDeck'],
    ['rear-delt-machine', 'pecDeck'],
  ])('%s: the levers end in the hands', (id, name) => {
    for (const body of bodies(id)) {
      for (const k of ['L', 'R'] as const) {
        expect(reach(palm(body, k), body.gear ?? [], name)).toBeLessThan(0.02)
      }
    }
  })

  it.each([
    ['leg-extension', 'legExtension', 0.14],
    ['leg-curl', 'legRoller', 0.13],
  ])('%s: the roller stays against the shins', (id, name, most) => {
    for (const body of bodies(id)) {
      const rollers = (body.gear ?? []).filter((item) => item.name === name && item.kind === 'rod')
      for (const k of ['L', 'R'] as const) {
        const { mid, end } = body.legs[k]
        const axis = lerp(mid, end, 0.85)
        // Ends of the two halves lie on either side, so the distance is taken in the side plane.
        const near = rollers.flatMap((item) =>
          item.kind === 'rod' ? [Math.hypot(item.a[0] - axis[0], item.a[2] - axis[2])] : [],
        )
        expect(Math.min(...near)).toBeLessThan(most)
      }
    }
  })

  it('leg press: the plate moves with the feet', () => {
    const offsets = bodies('leg-press').map((body) => {
      const plate = (body.gear ?? []).find((item) => item.kind === 'slab' && item.wide === 0.4)
      if (plate?.kind !== 'slab') throw new Error('no plate')
      return lerp(plate.a, plate.b, 0.5)[0] - body.legs.L.end[0]
    })
    expect(Math.max(...offsets) - Math.min(...offsets)).toBeLessThan(0.01)
  })

  it('rowing: the seat slides under the hips', () => {
    for (const body of bodies('rowing')) {
      const seat = (body.gear ?? []).find((item) => item.kind === 'slab' && item.wide === 0.3)
      if (seat?.kind !== 'slab') throw new Error('no seat')
      expect(lerp(seat.a, seat.b, 0.5)[0]).toBeCloseTo(body.hip[0])
    }
  })
})
