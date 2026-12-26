// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { ballOfFoot, HIP, sub, type Side, type V3 } from './body'
import { checkScene } from './checks/check'
import type { SceneChecks } from './checks/types'
import { ease } from './keys'
import { perform, type Key, type Movement } from './perform'
import {
  allFours,
  atShoulders,
  atSides,
  bothSides,
  bridge,
  BRIDGE_FEET,
  clasped,
  dumbbells,
  equipped,
  faceDown,
  feet,
  flat,
  halfKneeling,
  hanging,
  lyingFoot,
  lyingSides,
  onBack,
  onHeel,
  onHips,
  onLaces,
  onSide,
  onToes,
  plank,
  rolling,
  seated,
  spot,
  squat,
  squats,
  stance,
  supported,
  turned,
  type Pose,
} from './poses'

const SIDES: Side[] = ['L', 'R']
const view = { camera: { yaw: 0, pitch: 0 }, still: 0 }
const held = (pose: Pose, movement: Partial<Movement> = {}): Movement => ({
  ...movement,
  keys: [{ t: 0, ...pose }],
})
const onFloor = (pose: Pose) => held(pose, { fingers: [-1, 0, 0] })
const onChest = (pose: Omit<Pose, 'hands'>, hands: Pick<Key, 'hands' | 'elbows'>) =>
  held({ ...pose, ...hands }, { handsOnChest: true })
const findings = (movement: Movement, checks: Partial<SceneChecks> = {}, frames = 1) =>
  checkScene({ ...view, body: (t) => perform(movement, t) }, frames, {
    planted: [],
    holds: [],
    ...checks,
  }).map(({ rule, part }) => `${rule} ${part}`)
const near = (a: V3, b: V3) => expect(Math.hypot(...sub(a, b))).toBeLessThan(0.002)

describe('poses', () => {
  const wide = stance({ width: 0.36, toesOut: 15 })
  const resting = {
    hands: { L: [-0.35, 0.35, 0.045], R: [-0.35, -0.35, 0.045] },
  } satisfies Partial<Pose>
  const bridgeFeet = lyingSides((side) => lyingFoot(BRIDGE_FEET, side * 0.11))
  const poses: [string, Movement, SceneChecks['planted'][number]['point'][]][] = [
    ['standing', onChest(squat({ on: stance() }), atSides()), ['footL', 'footR']],
    [
      'a squat',
      onChest(squat({ on: wide, height: 0.42, lean: 28 }), atShoulders),
      ['footL', 'footR'],
    ],
    [
      'a hinge',
      onChest(squat({ on: stance(), height: 0.8, lean: 65, pelvis: 65 }), atSides(65)),
      ['footL', 'footR'],
    ],
    ['half-kneeling', onChest(halfKneeling(), onHips), ['footL', 'kneeR', 'ballR']],
    ['all fours', onFloor(allFours()), ['handL', 'handR', 'kneeL', 'kneeR']],
    ['face down', onFloor(faceDown()), ['handL', 'handR', 'back', 'ankleL', 'ankleR']],
    [
      'the start of a bridge',
      onFloor(bridge(bridgeFeet, 0).pose),
      ['handL', 'handR', 'footL', 'footR'],
    ],
    ['a plank', onFloor(plank()), ['handL', 'handR', 'ballL', 'ballR']],
    ['the bottom of a push-up', onFloor(plank({ shoulders: 0.25 })), ['handL', 'ballL']],
    ['a forearm plank', onFloor(plank({ forearms: true })), ['handL', 'elbowL', 'ballL']],
    ['on the back', onFloor({ ...onBack({ bent: 0.45 }), ...resting }), ['footL', 'footR', 'back']],
    ['on the side', onFloor(onSide()), ['handL']],
    ['seated', onChest(seated(), onHips), ['footL', 'footR']],
    ['hanging', held(hanging()), []],
    ['support', held(supported()), []],
  ]
  it.each(poses)('%s stands on what it should, without faults', (_, movement, points) => {
    expect(findings(movement, { planted: points.map((point) => ({ point })) })).toEqual([])
  })

  it('keeps hands and feet in place through a push-up', () => {
    const [up, down] = [plank(), plank({ shoulders: 0.25 })]
    expect(down.hands).toEqual(up.hands)
    expect(down.feet).toEqual(up.feet)
    expect(down.hip[2]).toBeLessThan(up.hip[2])
  })

  it('keeps the load of a squat over the middle of the feet', () => {
    for (const height of [0.42, 0.6, undefined]) {
      const over = [-0.08, 0.03] as const
      const { neck, chest } = perform(
        onChest(squat({ on: wide, height, lean: 30, over }), clasped()),
        0,
      )
      const { ankle } = flat(wide.L)
      expect(neck[0] + chest.f[0] * over[0] + chest.u[0] * over[1]).toBeCloseTo(ankle[0] - 0.05, 2)
    }
  })

  it('goes down and up in one loop, tall at both ends', () => {
    const movement = {
      handsOnChest: true,
      keys: squats({ height: 0.42, hands: () => atShoulders }),
    }
    const planted = [{ point: 'footL' as const }, { point: 'footR' as const }]
    expect(findings(movement, { planted }, 60)).toEqual([])
    const heights = [0, 0.49, 0.99].map((t) => perform(movement, t).hip[2])
    expect(heights[1]).toBeCloseTo(0.42)
    expect(Math.min(heights[0] as number, heights[2] as number)).toBeGreaterThan(0.88)
  })

  it('brings the knees over the line of the toes', () => {
    const { legs } = perform(onChest(squat({ on: wide, height: 0.42, lean: 28 }), clasped()), 0)
    for (const k of SIDES) {
      const [x, y] = sub(legs[k].mid, legs[k].end)
      expect((Math.atan2(Math.abs(y), -x) * 180) / Math.PI).toBeCloseTo(15, 0)
    }
  })
})

describe('feet', () => {
  const place = { ball: [-0.4, -HIP, 0], toward: 20 } satisfies Parameters<typeof flat>[0]
  const shoe = (foot: ReturnType<typeof flat>, onBall?: Side[]) =>
    perform(
      held(
        {
          hip: [-0.2, 0, 0.7],
          pelvis: {},
          chest: {},
          ...feet({ L: foot, R: flat(spot('R', -0.4)) }),
          knees: [-1, 0, 0],
          ...atSides(),
        },
        { handsOnChest: true, onBall },
      ),
      0,
    ).legs.L.shoe

  it('keeps the ball in place while the heel comes up', () => {
    const at = ballOfFoot(shoe(flat(place)))
    near(ballOfFoot(shoe(onToes(place, 50))), at)
    near(ballOfFoot(shoe(rolling(place, 50), ['L'])), at)
  })
  it('keeps the heel in place while the toes come up', () => {
    const [down, up] = [shoe(flat(place)), shoe(onHeel(place, 40))]
    near(up[1] as V3, down[1] as V3)
    expect((up[2] as V3)[2]).toBeGreaterThan(0.1)
  })
  it('lays the laces on the floor, sole up', () => {
    const points = shoe(onLaces({ ball: [0.2, -HIP, 0], toward: 180 }))
    expect((points[1] as V3)[2]).toBeGreaterThan((points[0] as V3)[2])
    expect(Math.min(...points.map((p) => p[2]))).toBeGreaterThan(0)
  })
  it('stands on a box', () => {
    const high = shoe(flat({ ...place, ball: [-0.4, -HIP, 0.3] }))
    expect((high[1] as V3)[2] - (shoe(flat(place))[1] as V3)[2]).toBeCloseTo(0.3)
  })
})

describe('mirror and turn', () => {
  const step: Movement = {
    handsOnChest: true,
    keys: [
      {
        t: 0.1,
        ...squat({ on: stance({ stagger: 0.5 }), height: 0.6, lean: 10 }),
        chest: { pitch: 10, twist: 12, roll: 5 },
        hands: { L: [0.3, 0.2, -0.2], R: [0, -0.25, -0.5] },
      },
    ],
  }
  it.each([0, 90, 180])('shows the other side half a loop later, facing %s', (facing) => {
    const keys = step.keys.map((key) => turned(key, facing, step))
    const both = bothSides({ ...step, keys }, facing)
    expect(both.keys.map(({ t }) => t)).toEqual([0.1, 0.6])
    const [one, other] = [perform(both, 0.1), perform(both, 0.6)]
    const flip = ([x, y, z]: V3): V3 => (facing === 90 ? [-x, y, z] : [x, -y, z])
    near(flip(one.neck), other.neck)
    for (const [k, to] of [
      ['L', 'R'],
      ['R', 'L'],
    ] as const) {
      near(flip(one.arms[k].mid), other.arms[to].mid)
      near(flip(one.arms[k].tip), other.arms[to].tip)
      near(flip(one.legs[k].mid), other.legs[to].mid)
    }
  })
  it('turns a pose toward the viewer', () => {
    const [key] = step.keys as [Key]
    const [from, to] = [perform(step, 0), perform({ ...step, keys: [turned(key, 90, step)] }, 0)]
    const about = ([x, y, z]: V3): V3 => [-y, x, z]
    near(about(from.arms.L.mid), to.arms.L.mid)
    near(about(from.legs.R.mid), to.legs.R.mid)
  })

  it('leaves a turned pose without a time, for `dense` to give it one', () => {
    expect('t' in turned(plank(), 90)).toBe(false)
    expect(turned({ ...plank(), t: 0.3 }, 90).t).toBe(0.3)
  })
})

describe('equipment in the hands', () => {
  it('names a dumbbell for each hand', () => {
    const movement = {
      ...onChest(squat({ on: stance() }), atShoulders),
      grips: true,
      gear: dumbbells(),
    }
    const holds = SIDES.map((hand) => ({ hand, what: `dumbbell${hand}` }))
    expect(findings(movement, { holds })).toEqual([])
  })
  it('gives an authored movement what the mannequin holds', () => {
    const movement = onChest(squat({ on: stance() }), clasped())
    const names = (id: string, extra = {}) =>
      new Set(
        equipped(id, movement, { ...view, ...extra })
          .body(0)
          .gear?.map(({ name }) => name),
      )
    expect(names('band-squat')).toEqual(new Set(['body band']))
    expect(names('kettlebell-front-squat')).toContain('kettlebell')
    const { gear, neck } = equipped('back-squat', movement, { ...view, bar: [-0.1, 0] }).body(0)
    const plate = gear?.find(({ kind }) => kind === 'disc')
    expect(plate?.kind === 'disc' && plate.at[0] - neck[0]).toBeCloseTo(0.1)
  })
})

describe('ease', () => {
  it('ends the loop where it starts, also with a first stop at 0', () => {
    const stops: [number, number][] = [
      [0, 2],
      [0.5, 6],
    ]
    expect(ease(stops, 1)).toBe(2)
    expect(ease(stops, 0)).toBe(2)
    expect(ease(stops, 0.5)).toBe(6)
    expect(ease(stops, 0.25)).toBeCloseTo(4)
  })
})
