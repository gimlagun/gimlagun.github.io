// @vitest-environment node
import { afterEach, describe, expect, it } from 'vitest'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import { exerciseAnimations } from '@/lib/exerciseAnimations'
import { checkExercise, sceneChecks } from './checks/catalog'
import { bendFaults, describeFinding, unusedReasons, type SceneChecks } from './checks/check'
import { lostInConversion, usesEquipment } from './checks/lost'
import { draw } from './draw'
import { animationOf, converted, type CharacterScene } from './scene'
import { characterScenes, findCharacterScene, sceneBox } from './scenes'

const STEPS = 24
const times = Array.from({ length: STEPS }, (_, step) => step / STEPS)
const scenes = [...characterScenes]

const brokenPaths = (scene: CharacterScene, at: number[]) =>
  at.flatMap((t) =>
    draw(scene.body(t), scene.camera).filter(({ d }) => /NaN|Infinity|undefined/.test(d)),
  )

// This file works for over a minute without a pause. Vitest reports an error when a worker does not answer for
// that long, so it gets a moment after every test.
afterEach(() => new Promise<void>((resolve) => setTimeout(resolve)))

describe('character scenes', () => {
  it('finds a scene by the name of its file', () => {
    expect(findCharacterScene('russian-twist')).toBeDefined()
    expect(findCharacterScene('not-an-exercise')).toBeUndefined()
  })

  it('has a scene for every animated exercise', () => {
    const missing = exerciseAnimations.filter(({ catalogId }) => !characterScenes.has(catalogId))
    expect(missing.map(({ catalogId }) => catalogId)).toEqual([])
  })

  it.each(scenes)(
    '%s exports a scene and its checks, for an exercise with movement data',
    (id, scene) => {
      expect(scene).toBeDefined()
      expect(sceneChecks.get(id)).toBeDefined()
      expect(findExerciseAnimation(id)).toBeDefined()
    },
  )

  it.each(scenes)('%s draws whole paths in a picture with a size, all loop long', (_, scene) => {
    expect(brokenPaths(scene, [...times, scene.still, 1])).toEqual([])
    const [x, y, width, height] = sceneBox(scene)
    expect([x, y].every(Number.isFinite)).toBe(true)
    expect(Math.min(width, height)).toBeGreaterThan(0.5)
  })

  it.each(scenes)('%s keeps its equipment', (id, { source, body, wall }) => {
    if (source) {
      expect(lostInConversion(source)).toEqual([])
    } else if (usesEquipment(animationOf(id))) {
      const { gear, ball } = body(0)
      expect(Boolean(gear?.length || ball || wall !== undefined)).toBe(true)
    }
  })

  it.each(scenes)('%s has no faults that it does not explain', (id) => {
    const findings = checkExercise(id)
    expect(findings.filter(({ accepted }) => !accepted).map(describeFinding)).toEqual([])
    expect(unusedReasons(findings, sceneChecks.get(id) as SceneChecks)).toEqual([])
  })

  it('bends the knees forward in every conversion', () => {
    // Both really turn their legs, which a flat figure cannot show: they need authored scenes.
    const moments = Array.from({ length: 48 }, (_, step) => step / 48)
    const known = ['hanging-windshield-wiper', 'jump-turn']
    const reversed = exerciseAnimations
      .filter((animation) => animation.view !== 'top')
      .filter((animation) => {
        const scene = converted(animation, { camera: { yaw: 30, pitch: 8 }, still: 0 })
        return moments.some((t) =>
          bendFaults({ body: scene.body(t) }).some(({ what }) => /^knee.*backwards/.test(what)),
        )
      })
      .map(({ catalogId }) => catalogId)
    expect(reversed.sort()).toEqual(known)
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
