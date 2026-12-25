// @vitest-environment node
// Breaks good movements on purpose, to prove that each kind of fault is reported.
import { describe, expect, it } from 'vitest'
import { add, type Body, type V3 } from '../body'
import { animationOf, authored, converted, type CharacterScene } from '../scene'
import type { Key, Movement } from '../perform'
import { checkScene, describeFinding, unusedReasons, type SceneChecks } from './check'

const FRAMES = 60

/** A squat holding a ball in front of the chest, without faults. */
const pose = (t: number, hip: V3, pitch: number): Key => ({
  t,
  hip,
  pelvis: { pitch },
  chest: { pitch },
  hands: { L: [0.36, 0.1, -0.12], R: [0.36, -0.1, -0.12] },
  feet: { L: [0, -0.14, 0.085], R: [0, 0.14, 0.085] },
  toes: { L: [-1, -0.2, 0], R: [-1, 0.2, 0] },
  knees: { L: [-1, -0.3, 0], R: [-1, 0.3, 0] },
})
const squat: Movement = {
  handsOnChest: true,
  holdsBall: true,
  keys: [pose(0, [0, 0, 0.9], 4), pose(0.5, [0.14, 0, 0.6], 26)],
}
const good = authored(squat, { camera: { yaw: 30, pitch: 8 }, still: 0.5 })
const checks: SceneChecks = {
  planted: [{ point: 'footL' }, { point: 'footR' }],
  holds: [
    { hand: 'L', what: 'ball' },
    { hand: 'R', what: 'ball' },
  ],
}

const run = (change: (body: Body, t: number) => Body, declared = checks, scene = good) =>
  checkScene({ ...scene, body: (t) => change(scene.body(t), t) }, FRAMES, declared)
const names = (findings: ReturnType<typeof run>) =>
  findings.map(({ rule, part }) => `${rule} ${part}`)
const during = (t: number, from: number, to: number) => t >= from && t < to

const moveLeg = (body: Body, by: V3): Body => {
  const leg = body.legs.L
  const moved = { ...leg, end: add(leg.end, by), shoe: leg.shoe.map((p) => add(p, by)) }
  return { ...body, legs: { ...body.legs, L: moved } }
}
const moveArm = (body: Body, joint: 'mid' | 'end', to: V3): Body => ({
  ...body,
  arms: { ...body.arms, L: { ...body.arms.L, [joint]: to } },
})

describe('checkScene', () => {
  it('finds nothing in a good movement', () => {
    expect(run((body) => body).map(describeFinding)).toEqual([])
  })

  it('reports a figure that is not there', () => {
    const found = run((body, t) => (during(t, 0.4, 0.5) ? { ...body, hip: [NaN, 0, 0] } : body))
    expect(names(found)).toEqual(['bone figure'])
  })

  it('reports a planted foot that slips, with the time and the distance', () => {
    const found = run((body, t) => (during(t, 0.4, 0.5) ? moveLeg(body, [0.06, 0, 0]) : body))
    const slip = found.find(({ what }) => what === 'footL slides')
    expect(slip?.rule).toBe('planted')
    expect(slip?.from).toBeCloseTo(0.4)
    expect(slip?.to).toBeCloseTo(0.483, 2)
    expect(slip?.amount).toBeGreaterThan(4)
    expect(slip?.amount).toBeLessThan(6.1)
  })

  it('reports a planted foot that lifts, but not while it is allowed to', () => {
    const lift = (body: Body, t: number) =>
      during(t, 0.4, 0.5) ? moveLeg(body, [0, 0, 0.05]) : body
    expect(names(run(lift))).toContain('planted footL')
    const free: SceneChecks = {
      ...checks,
      planted: [{ point: 'footL', from: 0.55, to: 0.35 }, { point: 'footR' }],
    }
    expect(names(run(lift, free))).not.toContain('planted footL')
  })

  it('reports a shoe and equipment under the floor', () => {
    const shoe = run((body) => moveLeg(body, [0, 0, -0.04]))
    expect(shoe.find(({ rule }) => rule === 'floor')?.part).toBe('shoeL')
    const box = run((body) => ({
      ...body,
      gear: [{ kind: 'box', min: [1, -0.2, -0.05], max: [1.4, 0.2, 0.3], name: 'step' }],
    }))
    expect(names(box)).toEqual(['floor step'])
    expect(box[0]?.amount).toBeCloseTo(5)
  })

  it('reports a body part behind the wall', () => {
    const found = checkScene({ ...good, wall: -0.3 }, FRAMES, checks)
    expect(names(found)).toContain('wall ball')
  })

  it('reports a limb through the torso, unless the scene declares the contact', () => {
    const through = (body: Body) => moveArm(body, 'end', body.waist)
    const found = run(through).filter(({ rule }) => rule === 'through')
    expect(names(found)).toContain('through handL-torso')
    const touching: SceneChecks['touching'] = [{ parts: ['handL', 'torso'], upTo: 30 }]
    expect(names(run(through, { ...checks, touching }))).not.toContain('through handL-torso')
  })

  it('reports a limb through the head and through the other leg', () => {
    expect(names(run((body) => moveArm(body, 'end', body.head)))).toContain('through handL-head')
    const crossed = run((body) => moveLeg(body, [0, 0.28, 0]))
    expect(names(crossed)).toContain('through shoeL-shoeR')
  })

  it('reports equipment through a limb', () => {
    const found = run((body) => ({
      ...body,
      gear: [
        {
          kind: 'slab',
          a: add(body.legs.R.mid, [-0.3, 0, 0]),
          b: add(body.legs.R.mid, [0.3, 0, 0]),
          across: [0, 1, 0],
          wide: 0.05,
          thick: 0.04,
          name: 'pad',
        },
      ],
    }))
    expect(names(found)).toContain('through thighR-pad')
  })

  it('reports a dropped ball and a ball that is not there', () => {
    const dropped = run((body, t) =>
      body.ball && during(t, 0.5, 0.7) ? { ...body, ball: add(body.ball, [-0.2, 0, 0]) } : body,
    )
    expect(names(dropped)).toEqual(expect.arrayContaining(['hold handL-ball', 'hold handR-ball']))
    expect(names(run((body) => ({ ...body, ball: undefined })))).toContain('hold handL-ball')
  })

  it('reports a hand that slides along a bar', () => {
    const bar = { kind: 'rod', r: 0.014, name: 'bar' } as const
    const grip: SceneChecks = { ...checks, holds: [{ hand: 'L', what: 'bar' }] }
    // The bar goes along with the hands, and in the second run also sideways.
    const held = (slide: number) => (body: Body, t: number) => {
      const at = body.arms.L.end
      const y = t < 0.5 ? 0 : slide
      return {
        ...body,
        ball: undefined,
        gear: [{ ...bar, a: add(at, [-0.03, -0.6 + y, 0]), b: add(at, [-0.03, 0.6 + y, 0]) }],
      }
    }
    expect(names(run(held(0), grip))).not.toContain('hold handL-bar')
    expect(names(run(held(0.08), grip))).toContain('hold handL-bar')
  })

  it('reports an elbow that flips to the other side for one frame', () => {
    const found = run((body, t) => {
      const { root, mid, end } = body.arms.L
      const middle = add(add([0, 0, 0], root, 0.5), end, 0.5)
      const flipped = add(add([0, 0, 0], middle, 2), mid, -1)
      return during(t, 0.5, 0.51) ? moveArm(body, 'mid', flipped) : body
    })
    const jump = found.find(({ what }) => what === 'elbowL flips to another side')
    expect(jump?.t).toBeCloseTo(0.5)
    expect(names(found)).toContain('jump elbowL')
  })

  it('reports a body that moves too fast, unless the scene is explosive', () => {
    // The whole squat in two frames, down and up.
    const quick = { ...squat, keys: [pose(0, [0, 0, 0.9], 4), pose(0.04, [0.14, 0, 0.6], 26)] }
    const scene = authored(quick, good)
    const speed = (declared: SceneChecks) =>
      checkScene(scene, FRAMES, declared).filter(({ what }) => what === 'hip jumps')
    expect(speed(checks)).toHaveLength(1)
    expect(speed({ ...checks, quick: 40 })).toEqual([])
  })

  it('does not take a short loop for a fast one', () => {
    const slow = (frames: number) =>
      checkScene(good, frames, checks).filter(({ rule }) => rule === 'jump')
    expect(slow(48)).toEqual([])
    expect(slow(24)).toEqual([])
  })

  it('reports joints that bend backwards or too far, and a spine that turns too far', () => {
    const bent = (change: Partial<Key>): CharacterScene =>
      authored({ ...squat, keys: squat.keys.map((key) => ({ ...key, ...change })) }, good)
    const backwards = checkScene(bent({ knees: [1, 0, 0] }), FRAMES, checks)
    expect(names(backwards)).toEqual(expect.arrayContaining(['bend kneeL', 'bend kneeR']))
    const turned = checkScene(bent({ pelvis: { yaw: 80 } }), FRAMES, checks)
    expect(names(turned)).toContain('bend spine')
    const folded = run((body) => moveArm(body, 'end', add(body.arms.L.root, [-0.05, 0, 0])))
    expect(names(folded)).toContain('bend elbowL')
  })

  it('reports the knees and elbows of a converted figure that faces the wrong way', () => {
    const view = { camera: { yaw: 30, pitch: 8 }, still: 0 }
    const bends = (id: string, faces?: 1 | -1) =>
      names(
        checkScene(converted(animationOf(id), { ...view, hints: { faces } }), FRAMES, {
          planted: [],
          holds: [],
        }),
      ).filter((name) => name.startsWith('bend'))
    const joints = ['bend kneeL', 'bend kneeR', 'bend elbowL', 'bend elbowR']
    expect(bends('bench-press')).toEqual([])
    expect(bends('bench-press', -1)).toEqual(expect.arrayContaining(joints))
    expect(bends('air-squat')).toEqual([])
    expect(bends('air-squat', 1)).toEqual(expect.arrayContaining(joints.slice(0, 2)))
  })

  it('reports a bone that changes its length', () => {
    const found = run((body) => moveArm(body, 'end', add(body.arms.L.end, [-0.03, 0, 0])))
    expect(names(found)).toContain('bone foreL')
  })

  it('marks the findings a scene accepts, only up to the declared size', () => {
    const sink = (body: Body) => moveLeg(body, [0, 0, -0.04])
    const accept = (upTo: number): SceneChecks => ({
      ...checks,
      accepted: [{ rule: 'floor', parts: ['shoeL'], upTo, why: 'soft floor' }],
    })
    const floor = (upTo: number) => run(sink, accept(upTo)).find(({ rule }) => rule === 'floor')
    expect(floor(5)?.accepted).toBe('soft floor')
    expect(floor(3)?.accepted).toBeUndefined()
  })

  it('names the reasons that are no longer needed', () => {
    const accepted: SceneChecks['accepted'] = [
      { rule: 'floor', parts: ['shoeL'], upTo: 5, why: 'soft floor' },
    ]
    const declared = { ...checks, accepted }
    expect(
      unusedReasons(
        run((body) => body, declared),
        declared,
      ),
    ).toEqual(['floor: shoeL'])
  })
})
