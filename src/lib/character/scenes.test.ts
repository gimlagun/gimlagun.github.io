// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { findExerciseAnimation, type ExerciseAnimation } from '@/lib/exerciseAnimation'
import { exerciseAnimations } from '@/lib/exerciseAnimations'
import { draw } from './draw'
import { characterScenes, converted, sceneBox, type CharacterScene } from './scenes'

const STEPS = 24
const times = Array.from({ length: STEPS }, (_, step) => step / STEPS)
const scenes = [...characterScenes]

const brokenPaths = (scene: CharacterScene, at: number[]) =>
  at.flatMap((t) =>
    draw(scene.body(t), scene.camera).filter(({ d }) => /NaN|Infinity|undefined/.test(d)),
  )

/** What the conversion would leave out of the picture. */
function lostInConversion({ view, load, band, props = [] }: ExerciseAnimation): string[] {
  const lost: string[] = []
  if (view === 'top') lost.push('top view')
  if (band) lost.push('band')
  if (load && load !== 'kettlebell' && (view === 'front' || load !== 'dumbbell-end')) {
    lost.push(load)
  }
  for (const prop of props) {
    const drawn =
      view !== 'front' &&
      (prop.kind === 'pullupBar' || prop.kind === 'cable' || (prop.kind === 'bench' && !prop.angle))
    if (!drawn) lost.push(prop.kind)
  }
  return lost
}

describe('character scenes', () => {
  it.each(scenes)('%s has a mannequin animation, which sets its length', (catalogId) => {
    expect(findExerciseAnimation(catalogId)).toBeDefined()
  })

  it.each(scenes)('%s draws whole paths in a picture with a size, all loop long', (_, scene) => {
    expect(brokenPaths(scene, [...times, scene.still, 1])).toEqual([])
    const [x, y, width, height] = sceneBox(scene)
    expect([x, y].every(Number.isFinite)).toBe(true)
    expect(Math.min(width, height)).toBeGreaterThan(0.5)
  })

  it.each(scenes)('%s loops without a jump', (_, scene) => {
    const start = scene.body(0)
    const end = scene.body(0.9999)
    for (const joint of ['hip', 'neck', 'head'] as const) {
      const gap = Math.hypot(...start[joint].map((value, i) => value - (end[joint][i] ?? 0)))
      expect(gap).toBeLessThan(0.02)
    }
  })

  it.each(scenes)('%s keeps its equipment', (_, { source }) => {
    expect(source ? lostInConversion(source) : []).toEqual([])
  })

  it('can convert every side and front animation of the catalog', () => {
    const broken = exerciseAnimations
      .filter((animation) => animation.view !== 'top')
      .filter((animation) => {
        const scene = converted(animation, { camera: { yaw: 30, pitch: 8 }, still: 0 })
        return brokenPaths(scene, [0, 0.3, 0.6]).length > 0
      })
      .map(({ catalogId }) => catalogId)
    expect(broken).toEqual([])
  })
})
