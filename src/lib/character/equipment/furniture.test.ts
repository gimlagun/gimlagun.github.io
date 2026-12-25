// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseAnimations } from '@/lib/exerciseAnimations'
import { slabCorners, type Body, type Gear } from '../body'
import { checkScene } from '../checks/check'
import { draw } from '../draw'
import { animationOf, converted } from '../scene'
import { characterScenes } from '../scenes'

const scene = (id: string) =>
  converted(animationOf(id), { camera: { yaw: 30, pitch: 10 }, still: 0 })
const gearOf = (body: Body, name: string) => (body.gear ?? []).filter((item) => item.name === name)
const kinds = ['wall', 'box', 'stairs', 'table', 'preacherBench', 'anklePad', 'bench']
const furnished = exerciseAnimations.filter((animation) =>
  animation.props?.some(({ kind }) => kinds.includes(kind)),
)
const pads = (id: string) =>
  gearOf(scene(id).body(0), 'bench').filter(
    (item): item is Extract<Gear, { kind: 'slab' }> => item.kind === 'slab',
  )

describe('furniture', () => {
  it('draws every piece of furniture of every animation', () => {
    const missing = furnished.flatMap((animation) => {
      if (animation.view === 'top') return []
      const body = scene(animation.catalogId).body(0)
      return (animation.props ?? [])
        .filter(({ kind }) => kinds.includes(kind) && !gearOf(body, kind).length)
        .map(({ kind }) => `${animation.catalogId}: ${kind}`)
    })
    expect(missing).toEqual([])
  })

  it('keeps a picture with furniture under 50 paths', () => {
    for (const { catalogId } of furnished) {
      if (characterScenes.has(catalogId)) continue
      const { body, camera } = scene(catalogId)
      expect(draw(body(0.25), camera).length, catalogId).toBeLessThan(50)
    }
  })

  it('stands a wall behind the face that the figure works against', () => {
    // The first wall is behind the figure, the second in front of it.
    for (const [id, face, farther] of [
      ['wall-sit', 0.2, 1],
      ['calf-stretch', -0.48, -1],
    ] as const) {
      const [wall] = gearOf(scene(id).body(0), 'wall')
      if (wall?.kind !== 'slab') throw new Error('no wall')
      const xs = slabCorners(wall).map(([x]) => x)
      expect(farther === 1 ? Math.min(...xs) : Math.max(...xs)).toBeCloseTo(face, 3)
    }
  })

  it('raises the head end of an incline bench and lowers that of a decline bench', () => {
    const slope = (id: string) => {
      const [pad] = pads(id)
      if (!pad) throw new Error('no pad')
      const [head, foot] = [pad.a, pad.b].sort((a, b) => a[0] - b[0])
      return (head?.[2] ?? 0) - (foot?.[2] ?? 0)
    }
    expect(slope('incline-bench-press')).toBeGreaterThan(0.2)
    expect(slope('decline-bench-press')).toBeLessThan(-0.1)
  })

  it('adds a seat under a back that leans on the bench, and not under a lying or prone body', () => {
    expect(pads('incline-bench-press')).toHaveLength(2)
    expect(pads('incline-dumbbell-curl')).toHaveLength(2)
    expect(pads('decline-bench-press')).toHaveLength(1)
    expect(pads('chest-supported-row')).toHaveLength(1)
  })

  it('keeps the body out of benches, seats and boxes it rests on', () => {
    for (const id of [
      'incline-bench-press',
      'incline-dumbbell-press',
      'incline-dumbbell-curl',
      'chest-supported-row',
      'spider-curl',
      'sit-to-stand',
      'preacher-curl',
    ]) {
      const animation = animationOf(id)
      const deep = checkScene(scene(id), animation.frames, { planted: [], holds: [] }).filter(
        ({ part, amount }) => /-(bench|box|preacherBench)$/.test(part) && amount > 4,
      )
      expect(deep, id).toEqual([])
    }
  })

  it('leaves a level bench as the app draws it', () => {
    const gear = gearOf(scene('bench-press').body(0), 'bench')
    expect(gear.map(({ kind }) => kind)).toEqual(['rod', 'rod', 'box'])
  })
})
