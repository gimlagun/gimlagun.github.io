// @vitest-environment node
import { describe, expect, it } from 'vitest'
import type { Gear } from './body'
import { draw } from './draw'
import { characterScenes, sceneBox } from './scenes'

const base = characterScenes.get('russian-twist')
if (!base) throw new Error('missing scene')
const camera = { yaw: 0, pitch: 0 }
const shapesOf = (gear: Gear, view = camera) =>
  draw({ ...base.body(0), gear: [gear] }, view).filter(({ id }) => id.startsWith('gear0'))
/** Left, right, top and bottom of a path made of straight lines. */
const spanOf = (d: string) => {
  const points = [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)]
  const [xs, ys] = [points.map((p) => Number(p[1])), points.map((p) => Number(p[2]))]
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
}

describe('equipment shapes', () => {
  const slab: Gear = {
    kind: 'slab',
    a: [0, 0, 0.4],
    b: [0.6, 0, 1.2],
    across: [0, 1, 0],
    wide: 0.3,
    thick: 0.06,
  }

  it('draws a tilted slab as a block with a lighter face', () => {
    const [block, face] = shapesOf(slab)
    // The ends of the middle line, and half the thickness across it: 0.8 and 0.6 of 3 cm.
    const [left, right, top, low] = spanOf(block?.d ?? '')
    expect(left).toBeCloseTo(-0.024)
    expect(right).toBeCloseTo(0.624)
    expect(top).toBeCloseTo(-1.218)
    expect(low).toBeCloseTo(-0.382)
    expect(face?.fill).toContain('white')
  })

  it('draws a flat slab like the same box', () => {
    const view = { yaw: 30, pitch: 12 }
    const flat = shapesOf(
      { kind: 'slab', a: [0, 0, 0.4], b: [0.6, 0, 0.4], across: [0, 1, 0], wide: 0.3, thick: 0.06 },
      view,
    )
    const box = shapesOf({ kind: 'box', min: [0, -0.15, 0.37], max: [0.6, 0.15, 0.43] }, view)
    expect(flat.map(({ d }) => spanOf(d))).toEqual(box.map(({ d }) => spanOf(d)))
  })

  it('draws a band through all its points as one shape', () => {
    const points: Gear = {
      kind: 'band',
      points: [
        [0, 0, 1],
        [0.2, 0, 0.7],
        [0.4, 0, 1],
      ],
      r: 0.01,
    }
    const shapes = shapesOf(points)
    expect(shapes).toHaveLength(1)
    expect(shapes[0]?.d.match(/M/g)).toHaveLength(2)
  })

  it('turns a disc with its axis: a line edge-on, round from the front', () => {
    const wide = (axis: [number, number, number]) => {
      const [left = 0, right = 0] = spanOf(
        shapesOf({ kind: 'disc', at: [0, 0, 1], axis, r: 0.2, thick: 0.04 })[0]?.d ?? '',
      )
      return right - left
    }
    expect(wide([1, 0, 0])).toBeCloseTo(0.04)
    expect(wide([0, 1, 0])).toBeCloseTo(0.4)
  })

  it('moves a shape back and gives it another tone on request', () => {
    const order = (gear: Gear) =>
      draw({ ...base.body(0), gear: [gear] }, camera).map(({ id }) => id)
    const ball: Gear = { kind: 'rod', a: [0, -1, 1], b: [0, -1, 1], r: 0.1 }
    expect(order(ball).at(-1)).toBe('gear0')
    expect(order({ ...ball, back: 5 })[0]).toBe('gear0')
    expect(shapesOf({ ...ball, tone: 'ground' })[0]?.fill).toBe('var(--figure-ground)')
  })

  it('fits slabs and bands into the picture', () => {
    const far: Gear = {
      kind: 'band',
      points: [
        [3, 0, 1],
        [3, 0, 2.5],
      ],
      r: 0.01,
    }
    const [x, y, width] = sceneBox({
      ...base,
      camera,
      body: () => ({ ...base.body(0), gear: [slab, far] }),
    })
    expect(x + width).toBeGreaterThan(3)
    expect(y).toBeLessThan(-2.5)
  })
})

describe('a box that hides', () => {
  const scene = characterScenes.get('step-up')
  if (!scene) throw new Error('missing scene')
  const order = (t: number) => draw(scene.body(t), scene.camera).map(({ id }) => id)

  it('covers the feet on the floor beyond it', () => {
    const ids = order(0)
    expect(ids.indexOf('shoeL')).toBeLessThan(ids.indexOf('gear0'))
    expect(ids.indexOf('shoeR')).toBeLessThan(ids.indexOf('gear0'))
  })

  it('is under the foot on it while it covers the other leg', () => {
    const ids = order(0.75)
    expect(ids.indexOf('shoeL')).toBeGreaterThan(ids.indexOf('gear0top'))
    expect(ids.indexOf('shinR')).toBeLessThan(ids.indexOf('gear0'))
  })

  it('is under both feet at the top', () => {
    const ids = order(0.4)
    expect(ids.indexOf('shoeL')).toBeGreaterThan(ids.indexOf('gear0top'))
    expect(ids.indexOf('shoeR')).toBeGreaterThan(ids.indexOf('gear0top'))
  })
})
