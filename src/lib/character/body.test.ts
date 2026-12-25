// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  armInRibs,
  ballOfFoot,
  bend,
  bendToes,
  clearOfRibs,
  cross,
  dot,
  footOnBall,
  frameOf,
  lerp,
  shoeOf,
  sub,
  type Body,
  type V3,
} from './body'
import { facingOf, lift } from './lift'
import { perform, type Key, type Movement } from './perform'
import { animationOf } from './scene'

const length = (a: V3, b: V3) => Math.hypot(...sub(a, b))
const tipOf = (shoe: V3[]) => lerp(shoe[2] as V3, shoe[7] as V3, 0.5)
const heelOf = (shoe: V3[]) => lerp(shoe[1] as V3, shoe[6] as V3, 0.5)

describe('feet', () => {
  it('leaves a shoe above the floor as it is', () => {
    const flat = shoeOf([0, 0, 0.085], [-1, 0, 0])
    expect(bendToes(flat)).toBe(flat)
  })

  it('bends only the toes, up to the floor or the step', () => {
    const { ankle, d, up } = footOnBall([0, 0, 0], [-1, 0, 0], 50)
    const stiff = shoeOf(ankle, d, up)
    expect(tipOf(stiff)[2]).toBeLessThan(-0.03)
    const bent = bendToes(stiff)
    expect(tipOf(bent)[2]).toBeCloseTo(0)
    expect(heelOf(bent)).toEqual(heelOf(stiff))
    expect(length(tipOf(bent), ballOfFoot(bent))).toBeCloseTo(0.07)
    const raised = stiff.map(([x, y, z]): V3 => [x, y, z + 0.2])
    expect(tipOf(bendToes(raised, 0.2))[2]).toBeCloseTo(0.2)
  })

  it('keeps the ball of a foot planted while it turns and its heel lifts', () => {
    const key = (t: number, toes: V3, heel: number): Key => ({
      t,
      hip: [0, 0, 0.8],
      pelvis: {},
      chest: {},
      hands: { L: [-0.3, -0.2, 1], R: [-0.3, 0.2, 1] },
      feet: { L: [-0.1, -0.1, 0.085], R: [0.1, 0.1, 0] },
      toes: { L: [-1, 0, 0], R: toes },
      heels: { R: heel },
      knees: [-1, 0, 0],
    })
    const movement: Movement = {
      onBall: ['R'],
      keys: [key(0, [-1, 0.8, 0], 0), key(0.5, [-1, -0.4, 0], 45)],
    }
    for (let t = 0; t < 1; t += 0.05) {
      const [x, y, z] = ballOfFoot(perform(movement, t).legs.R.shoe)
      expect(x).toBeCloseTo(0.1)
      expect(y).toBeCloseTo(0.1)
      expect(z).toBeCloseTo(0.01)
      expect(tipOf(perform(movement, t).legs.R.shoe)[2]).toBeGreaterThan(-0.001)
    }
  })

  it('brings a foot on its toes down to the ball in a converted plank', () => {
    const { shoe } = lift(animationOf('push-up'), 0).legs.L
    expect(shoe).toHaveLength(12)
    expect(ballOfFoot(shoe)[2]).toBeLessThan(0.045)
  })
})

describe('stance hints', () => {
  const animation = animationOf('air-squat')
  const bones = ({ legs: { L } }: Body) => [length(L.root, L.mid), length(L.mid, L.end)]

  it('widens the feet and knees and turns the toes out, with legs of the right length', () => {
    for (const t of [0, 0.25, 0.5]) {
      const plain = lift(animation, t)
      const wide = lift(animation, t, { feetOut: 0.24, kneesOut: 0.28, toesOut: 25 })
      const { L, R } = wide.legs
      expect([L.end[1], R.end[1]]).toEqual([-0.24, 0.24])
      expect(L.end[2]).toBeCloseTo(plain.legs.L.end[2])
      expect(R.mid[1] - L.mid[1]).toBeGreaterThan(plain.legs.R.mid[1] - plain.legs.L.mid[1])
      expect(tipOf(L.shoe)[1]).toBeLessThan(-0.28)
      expect(tipOf(R.shoe)[1]).toBeGreaterThan(0.28)
      const [thigh = 0, shin = 0] = bones(wide)
      expect(Math.abs(thigh - MANNEQUIN.thigh)).toBeLessThan(0.03)
      expect(Math.abs(shin - MANNEQUIN.shin)).toBeLessThan(0.03)
    }
  })
})

describe('arms', () => {
  it('turns an elbow out of the ribs and keeps the bones', () => {
    const chest = frameOf({})
    const neck: V3 = [0, 0, 1.4]
    const root: V3 = [0, -0.168, 1.4]
    const end: V3 = [-0.2, -0.1, 1.15]
    const { mid } = bend(root, end, 0.28, 0.26, [0, 1, -1])
    expect(armInRibs(root, mid, neck, chest)).toBeGreaterThan(0.02)
    const clear = clearOfRibs({ root, mid, end }, neck, chest, 'L')
    expect(armInRibs(root, clear.mid, neck, chest)).toBeLessThan(0.001)
    expect(length(root, clear.mid)).toBeCloseTo(0.28)
    expect(length(clear.mid, end)).toBeCloseTo(0.26)
    expect(clearOfRibs(clear, neck, chest, 'L').mid).toEqual(clear.mid)
  })
})

describe('facing', () => {
  it('follows the knees, and a hint goes before them', () => {
    expect(facingOf(animationOf('air-squat'))).toBe(-1)
    expect(facingOf(animationOf('bench-press'))).toBe(1)
    const faceUp = lift(animationOf('hollow-hold'), 0, { faces: 1 })
    expect(faceUp.chest.f[2]).toBeGreaterThan(0.8)
  })

  it('has its right side near the viewer when it faces right', () => {
    const { arms, legs, chest, pelvis, gear } = lift(animationOf('dumbbell-bench-press'), 0)
    expect(arms.R.root[1]).toBeLessThan(0)
    expect(legs.R.root[1]).toBeLessThan(0)
    for (const { f, l, u } of [chest, pelvis]) {
      // Forward, left and up in the same order as in `frameOf`.
      expect(dot(cross(u, f), l)).toBeCloseTo(1)
      expect(l[1]).toBeGreaterThan(0.9)
    }
    const held = gear?.find(({ name, kind }) => name === 'dumbbellR' && kind === 'rod')
    expect(held?.kind === 'rod' && length(lerp(held.a, held.b, 0.5), arms.R.end)).toBeLessThan(0.1)
  })

  it('moves the weight of a loaded side to the side that carries it', () => {
    const { arms, gear } = lift(animationOf('single-arm-floor-press'), 0)
    const [held] = gear?.filter(({ name }) => name?.startsWith('dumbbell')) ?? []
    const at = held?.kind === 'rod' ? lerp(held.a, held.b, 0.5) : undefined
    if (!at) throw new Error('no dumbbell')
    const side = held?.name === 'dumbbellL' ? 'L' : 'R'
    expect(length(at, arms[side].end)).toBeLessThan(0.1)
  })
})
