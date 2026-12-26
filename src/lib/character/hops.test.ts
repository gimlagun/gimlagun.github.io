import { describe, expect, it } from 'vitest'
import { dot, RAD, sub, unit } from './body'
import { animationOf } from './scene'
import { bounce, centreOf, swaying } from './hops'
import { characterScenes } from './scenes'

/** The fall in one frame squared, in metres: what every flight has to show. */
const FALL = 9.81 / 24 ** 2

/** Frames in the middle of a flight, with a whole frame of air before and after them. */
const FLYING: [id: string, frames: number[]][] = [
  ['pogo-jump', [4, 5, 6, 7, 8]],
  ['line-hop', [5, 6, 7, 8]],
  ['jumping-jack', [7, 8, 9, 10]],
  ['jump-rope', [7, 8, 9]],
  ['double-unders', [5, 6, 7, 8, 9, 10, 11]],
  ['skater-jump', [13, 14, 15, 16, 17, 18, 19]],
]

describe('hops', () => {
  it.each(FLYING)('lets %s fly with gravity', (id, flying) => {
    const scene = characterScenes.get(id)
    const { frames } = animationOf(id)
    const height = (frame: number) => centreOf(scene?.body(frame / frames) as never)[2]
    for (const frame of flying) {
      const change = height(frame + 1) - 2 * height(frame) + height(frame - 1)
      expect(change).toBeCloseTo(-FALL, 3)
    }
  })

  // More than this looks like small squats.
  it.each([
    ['pogo-jump', 20],
    ['jump-rope', 32],
    ['double-unders', 42],
  ])('bends the knees of %s by less than %d degrees', (id, most) => {
    const { frames } = animationOf(id)
    for (let frame = 0; frame < frames; frame += 1) {
      const { root, mid, end } = characterScenes.get(id)?.body(frame / frames).legs.L ?? {}
      if (!root || !mid || !end) throw new Error('No leg')
      const bend = Math.acos(dot(unit(sub(mid, root)), unit(sub(end, mid)))) / RAD
      expect(bend).toBeLessThan(most)
    }
  })

  it('takes the fall and gives it back at the same height', () => {
    const height = bounce([{ lands: 0, leaves: 4, from: 1, to: 1 }], 10)
    expect(height(0)).toBeCloseTo(1)
    expect(height(4)).toBeCloseTo(1)
    expect(height(2)).toBeLessThan(0.96)
    // 6 frames in the air are 7.7 cm.
    expect(height(7)).toBeCloseTo(1.077, 3)
  })

  it('sways evenly between two sides', () => {
    const at = swaying(0.4, { at: 6, turn: 12, half: 20 })
    expect(at(6)).toBeCloseTo(0.4)
    expect(at(26)).toBeCloseTo(-0.4)
    expect(at(16)).toBeCloseTo(0)
    expect(at(15) - at(14)).toBeCloseTo(at(18) - at(17))
  })

  it.each(['jump-rope', 'double-unders'])(
    'keeps the rope of %s about as long and off the floor',
    (id) => {
      const scene = characterScenes.get(id)
      const { frames } = animationOf(id)
      const lengths = Array.from({ length: frames }, (_, frame) => {
        const rope = (scene?.body(frame / frames).gear ?? []).filter(({ name }) => name === 'rope')
        const points = rope.flatMap((piece) => (piece.kind === 'band' ? piece.points : []))
        expect(Math.min(...points.map(([, , z]) => z))).toBeGreaterThan(0.01)
        return points.reduce((sum, p, i) => sum + Math.hypot(...sub(p, points[i - 1] ?? p)), 0)
      })
      expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(0.06)
    },
  )
})
