import { describe, expect, it } from 'vitest'
import { animationOf } from './scene'
import { bounce, centreOf, swaying } from './hops'
import { characterScenes } from './scenes'

/** The fall in one frame squared, in metres: what every flight has to show. */
const FALL = 9.81 / 24 ** 2

/** Frames in the middle of a flight, with a whole frame of air before and after them. */
const FLYING: [id: string, frames: number[]][] = [
  ['pogo-jump', [4, 5, 6, 7, 8, 9]],
  ['line-hop', [5, 6, 7, 8, 9]],
  ['jumping-jack', [8, 9, 10, 11]],
  ['jump-rope', [9, 10, 11]],
  ['double-unders', [6, 7, 8, 9, 10, 11, 12, 13, 14]],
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
        return rope.reduce((sum, piece) => {
          const [a, b] = piece.kind === 'band' ? piece.points : []
          if (!a || !b) return sum
          expect(Math.min(a[2], b[2])).toBeGreaterThan(0.01)
          return sum + Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
        }, 0)
      })
      expect(Math.max(...lengths) - Math.min(...lengths)).toBeLessThan(0.06)
    },
  )
})
