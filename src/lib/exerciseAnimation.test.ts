// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { exerciseCatalog } from '@/data/exercises'
import {
  findExerciseAnimation,
  frontSkeletonAt,
  MANNEQUIN,
  poseAt,
  skeletonAt,
  type ExerciseAnimation,
  type SideSkeleton,
  type Vec2,
} from './exerciseAnimation'
import { exerciseAnimations } from './exerciseAnimations'

function animationFor(catalogId: string): ExerciseAnimation {
  const animation = findExerciseAnimation(catalogId)
  if (!animation) {
    throw new Error(`No animation for ${catalogId}`)
  }
  return animation
}

function rounded<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, item: unknown) =>
      typeof item === 'number' ? Math.round(item * 1e6) / 1e6 : item,
    ),
  ) as T
}

const SOLE_DEPTH = 0.075
const HEEL_LENGTH = 0.04
const clamp = (value: number) => Math.max(-1, Math.min(1, value))

/** Outline of a foot in the side view, with the sole on the side facing away from the knee. */
function footOutline({ knee, ankle, footTip }: SideSkeleton): Vec2[] {
  const length = Math.hypot(footTip[0] - ankle[0], footTip[1] - ankle[1]) || 1
  const along: Vec2 = [(footTip[0] - ankle[0]) / length, (footTip[1] - ankle[1]) / length]
  const shin = Math.hypot(knee[0] - ankle[0], knee[1] - ankle[1]) || 1
  // Sine of the angle from the shin to the foot; full depth from 30 degrees on.
  const turn = ((knee[0] - ankle[0]) * along[1] - (knee[1] - ankle[1]) * along[0]) / shin
  const facing = clamp(turn / 0.5)
  const down: Vec2 = [-along[1] * facing, along[0] * facing]
  const at = (from: Vec2, forward: number, depth: number): Vec2 => [
    from[0] + along[0] * forward + down[0] * depth,
    from[1] + along[1] * forward + down[1] * depth,
  ]
  return [
    ankle,
    at(footTip, 0, SOLE_DEPTH * 0.55),
    at(footTip, 0, SOLE_DEPTH),
    at(ankle, -HEEL_LENGTH, SOLE_DEPTH),
    at(ankle, -HEEL_LENGTH * 0.75, 0),
  ]
}

describe('exerciseAnimation', () => {
  it('wraps every loop back to its first pose', () => {
    for (const animation of exerciseAnimations) {
      expect(rounded(poseAt(animation, 1))).toEqual(rounded(poseAt(animation, 0)))
    }
  })

  it('clamps loop time outside [0, 1]', () => {
    const squat = animationFor('back-squat')
    expect(poseAt(squat, -1)).toEqual(poseAt(squat, 0))
    expect(poseAt(squat, 2)).toEqual(poseAt(squat, 1))
  })

  it('inherits unset fields from the previous key', () => {
    const squat = animationFor('back-squat')
    const bottom = poseAt(squat, 0.5)
    expect(bottom.feet).toEqual({ L: [0, 0.09], R: [0, 0.09] })
    expect(bottom.lean[0]).toBeCloseTo(20)
    expect(bottom.lean[1]).toBeCloseTo(10)
  })

  it('keeps the feet planted while the squat descends', () => {
    const squat = animationFor('back-squat')
    const top = skeletonAt(squat, 0)
    const bottom = skeletonAt(squat, 0.45)

    expect(top.sides.L.ankle[1]).toBeCloseTo(0.09, 2)
    expect(bottom.sides.L.ankle[1]).toBeCloseTo(0.09, 2)
    expect(bottom.hip[1]).toBeLessThan(top.hip[1])
    expect(bottom.sides.L.knee[0]).toBeLessThan(0)
  })

  it('takes every squat at least to a parallel femur', () => {
    const squats = [
      'back-squat',
      'front-squat',
      'air-squat',
      'pistol-squat',
      'deep-squat-hold',
      'bulgarian-split-squat',
      'thruster',
    ]
    for (const id of squats) {
      const animation = animationFor(id)
      let bottom = skeletonAt(animation, 0)
      for (let frame = 1; frame <= animation.frames; frame += 1) {
        const skeleton = skeletonAt(animation, frame / animation.frames)
        if (skeleton.hip[1] < bottom.hip[1]) {
          bottom = skeleton
        }
      }
      // A valid squat brings the femur to the floor or below it, so at the
      // lowest point the knee is never lower than the hip.
      expect(bottom.sides.L.knee[1], id).toBeGreaterThanOrEqual(bottom.hip[1])
    }
  })

  it('solves the arm IK onto the hand target', () => {
    const curl = animationFor('band-row')
    const pose = poseAt(curl, 0.45)
    if (!pose.hands) {
      throw new Error('Expected hand targets')
    }
    const skeleton = skeletonAt(curl, 0.45)
    expect(skeleton.sides.L.wrist[0]).toBeCloseTo(pose.hands.L[0], 3)
    expect(skeleton.sides.L.wrist[1]).toBeCloseTo(pose.hands.L[1], 3)
  })

  it('takes every curl through the full elbow and knee range', () => {
    const flexion = (root: [number, number], joint: [number, number], end: [number, number]) => {
      const upper = Math.atan2(joint[1] - root[1], joint[0] - root[0])
      const lower = Math.atan2(end[1] - joint[1], end[0] - joint[0])
      const turn = Math.abs(lower - upper) % (2 * Math.PI)
      return (Math.min(turn, 2 * Math.PI - turn) * 180) / Math.PI
    }
    const curls = [
      'barbell-curl',
      'reverse-curl',
      'cable-curl',
      'band-curl',
      'hammer-curl',
      'incline-dumbbell-curl',
      'preacher-curl',
      'spider-curl',
      'concentration-curl',
    ]
    for (const id of curls) {
      const animation = animationFor(id)
      const angle = (t: number) => {
        const skeleton = skeletonAt(animation, t)
        return flexion(skeleton.shoulders.L, skeleton.sides.L.elbow, skeleton.sides.L.wrist)
      }
      expect(angle(0), id).toBeLessThan(10)
      expect(angle(0.5), id).toBeGreaterThan(120)
    }

    const legCurl = animationFor('leg-curl')
    const knee = (t: number) => {
      const skeleton = skeletonAt(legCurl, t)
      return flexion(skeleton.hip, skeleton.sides.L.knee, skeleton.sides.L.ankle)
    }
    expect(knee(0)).toBeLessThan(10)
    expect(knee(0.5)).toBeGreaterThan(120)
  })

  it('pulls the face pull cable up to the face with high elbows', () => {
    const facePull = animationFor('face-pull')
    const skeleton = skeletonAt(facePull, 0.5)
    const { wrist, elbow } = skeleton.sides.R
    expect(Math.abs(wrist[1] - skeleton.head[1])).toBeLessThan(0.1)
    expect(wrist[1]).toBeGreaterThan(skeleton.shoulder[1])
    // At the end of the pull the elbow is at shoulder height or above.
    expect(elbow[1]).toBeGreaterThanOrEqual(skeleton.shoulders.R[1] - 1e-6)
  })

  it('keeps the cable fly elbows soft at the end of the press', () => {
    const fly = animationFor('cable-fly')
    const reach = MANNEQUIN.upperArm + MANNEQUIN.forearm
    for (const t of [0.45, 0.5, 0.55]) {
      const skeleton = skeletonAt(fly, t)
      const shoulder = skeleton.shoulders.R
      const wrist = skeleton.sides.R.wrist
      const extension = Math.hypot(wrist[0] - shoulder[0], wrist[1] - shoulder[1])
      // The arms extend through the fly without locking straight.
      expect(extension).toBeGreaterThan(reach * 0.8)
      expect(extension).toBeLessThan(reach * 0.97)
    }
  })

  it('keeps the pushdown cable in front of the body and clear of the head', () => {
    const pushdown = animationFor('triceps-pushdown')
    const cable = pushdown.props?.find((prop) => prop.kind === 'cable')
    if (!cable || cable.kind !== 'cable') {
      throw new Error('Expected a cable prop')
    }
    const pulley = cable.at
    for (let frame = 0; frame <= pushdown.frames; frame += 1) {
      const skeleton = skeletonAt(pushdown, frame / pushdown.frames)
      const wrist = skeleton.sides.R.wrist
      // The hands work in front of the torso, never inside it.
      expect(wrist[0]).toBeLessThanOrEqual(-0.08)
      // The cable segment stays clear of the head.
      const dx = wrist[0] - pulley[0]
      const dz = wrist[1] - pulley[1]
      const length = Math.hypot(dx, dz) || 1
      const headDistance =
        Math.abs((skeleton.head[0] - pulley[0]) * dz - (skeleton.head[1] - pulley[1]) * dx) / length
      expect(headDistance).toBeGreaterThan(0.2)
    }
  })

  it.each(['t-bar-row', 'landmine-press'])('keeps the bar length constant in %s', (id) => {
    const animation = animationFor(id)
    const anchor = animation.props?.find((prop) => prop.kind === 'anchoredBar')?.at
    if (!anchor) {
      throw new Error(`No anchored bar for ${id}`)
    }
    const reach = (t: number) => {
      const { wrist } = skeletonAt(animation, t).sides.L
      return Math.hypot(wrist[0] - anchor[0], wrist[1] - anchor[1])
    }
    for (const t of [0.15, 0.25, 0.5, 0.8]) {
      // Hands move in a straight line between keys, so allow 1% off the true arc.
      expect(Math.abs(reach(t) / reach(0) - 1)).toBeLessThan(0.01)
    }
  })

  it('presses the landmine up and forward with one arm', () => {
    const press = animationFor('landmine-press')
    const start = skeletonAt(press, 0)
    const top = skeletonAt(press, 0.55)
    // Forward is -x, the way the toes point.
    expect(top.sides.L.wrist[0]).toBeLessThan(start.sides.L.wrist[0] - 0.2)
    expect(top.sides.L.wrist[1]).toBeGreaterThan(start.sides.L.wrist[1] + 0.2)
    expect(top.sides.R.wrist[1]).toBeCloseTo(start.sides.R.wrist[1], 5)
  })

  it('seats the lat pulldown and pulls the bar from overhead to the chest', () => {
    const pulldown = animationFor('lat-pulldown')
    const start = skeletonAt(pulldown, 0)
    const pull = skeletonAt(pulldown, 0.5)

    // Seated: the hips stay at seat height and the feet plant on the floor
    // ahead of the body.
    expect(pull.hip[1]).toBeCloseTo(start.hip[1], 6)
    expect(start.hip[1]).toBeGreaterThan(0.45)
    expect(start.hip[1]).toBeLessThan(0.55)
    expect(start.sides.R.ankle[1]).toBeCloseTo(0.09, 2)
    expect(start.sides.R.ankle[0]).toBeLessThan(start.hip[0] - 0.2)
    // The knees bend: the thigh runs forward and the shin drops to the floor.
    expect(start.sides.R.knee[0]).toBeLessThan(start.hip[0] - 0.2)
    expect(start.sides.R.knee[1]).toBeGreaterThan(start.hip[1] - 0.05)

    // The bar starts above the head and comes down to the upper chest.
    expect(start.sides.R.wrist[1]).toBeGreaterThan(start.head[1] + 0.1)
    expect(pull.sides.R.wrist[1]).toBeLessThan(pull.shoulder[1] + 0.1)
    expect(pull.sides.R.wrist[1]).toBeLessThan(start.sides.R.wrist[1] - 0.3)
  })

  it('keeps the arms straight through the kettlebell swing', () => {
    const swing = animationFor('kettlebell-swing')
    const reach = MANNEQUIN.upperArm + MANNEQUIN.forearm

    for (let frame = 0; frame <= swing.frames; frame += 1) {
      const skeleton = skeletonAt(swing, frame / swing.frames)
      for (const side of [skeleton.sides.L, skeleton.sides.R]) {
        const distance = Math.hypot(
          side.wrist[0] - skeleton.shoulder[0],
          side.wrist[1] - skeleton.shoulder[1],
        )
        expect(distance).toBeCloseTo(reach, 2)
      }
    }
  })

  it('straightens the arms at the top of the incline push-up', () => {
    const incline = animationFor('incline-push-up')
    const reach = MANNEQUIN.upperArm + MANNEQUIN.forearm
    const armLength = (t: number) => {
      const skeleton = skeletonAt(incline, t)
      const side = skeleton.sides.R
      return Math.hypot(
        side.wrist[0] - skeleton.shoulders.R[0],
        side.wrist[1] - skeleton.shoulders.R[1],
      )
    }

    // The top of the loop is a fully extended arm...
    expect(armLength(0)).toBeCloseTo(reach, 2)
    // ...and the bottom folds the elbow while the hands stay on the bench.
    expect(armLength(0.5)).toBeLessThan(reach * 0.75)
    const top = skeletonAt(incline, 0).sides.R.wrist
    const bottom = skeletonAt(incline, 0.5).sides.R.wrist
    expect(bottom[0]).toBeCloseTo(top[0], 3)
    expect(bottom[1]).toBeCloseTo(top[1], 3)
  })

  it('drives the rowing legs from folded to extended on a sliding seat', () => {
    const rowing = animationFor('rowing')
    const leg = MANNEQUIN.thigh + MANNEQUIN.shin
    const legReach = (t: number) => {
      const skeleton = skeletonAt(rowing, t)
      const ankle = skeleton.sides.R.ankle
      return Math.hypot(ankle[0] - skeleton.hip[0], ankle[1] - skeleton.hip[1])
    }

    // Catch: knees folded. Finish: legs nearly straight.
    expect(legReach(0)).toBeLessThan(leg * 0.6)
    expect(legReach(0.4)).toBeGreaterThan(leg * 0.95)

    // The seat slides along the rail instead of bobbing up and down.
    const catchSeat = skeletonAt(rowing, 0)
    const finishSeat = skeletonAt(rowing, 0.4)
    expect(finishSeat.hip[0] - catchSeat.hip[0]).toBeGreaterThan(0.3)
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      expect(skeletonAt(rowing, t).hip[1]).toBeCloseTo(catchSeat.hip[1], 6)
    }

    // The handle comes to the ribs, below the shoulders.
    expect(finishSeat.sides.R.wrist[1]).toBeLessThan(finishSeat.shoulder[1] - 0.05)
  })

  it('alternates the opposite arm and leg in the dead bug', () => {
    const deadBug = animationFor('dead-bug')
    const rest = skeletonAt(deadBug, 0)
    for (const side of ['L', 'R'] as const) {
      // Tabletop: knee over the hip, shin pointing away from the head, arm up.
      expect(rest.sides[side].knee[1]).toBeGreaterThan(rest.hip[1] + 0.3)
      expect(rest.sides[side].ankle[0]).toBeGreaterThan(0.3)
      expect(rest.sides[side].wrist[1]).toBeGreaterThan(rest.shoulder[1] + 0.4)
    }

    const extended = skeletonAt(deadBug, 0.25)
    // Right arm reaches overhead along the floor while the left leg extends.
    expect(extended.sides.R.wrist[0]).toBeLessThan(extended.head[0] - 0.3)
    expect(extended.sides.R.wrist[1]).toBeLessThan(0.25)
    expect(extended.sides.L.ankle[0]).toBeGreaterThan(0.7)
    // The other side holds the tabletop.
    expect(extended.sides.L.wrist[1]).toBeGreaterThan(0.6)
    expect(extended.sides.R.knee[1]).toBeGreaterThan(0.5)
  })

  it('rocks the wrist stretch over planted hands and flips the palms', () => {
    const stretch = animationFor('wrist-stretch')
    const forward = skeletonAt(stretch, 0)
    const back = skeletonAt(stretch, 0.2)

    // Kneeling: the hips sit low and the knees stay on the floor.
    expect(forward.hip[1]).toBeLessThan(0.6)
    expect(forward.sides.R.knee[1]).toBeLessThan(0.2)

    // The hands stay planted while the hips rock back...
    expect(forward.sides.R.wrist[1]).toBeCloseTo(0.06, 2)
    expect(back.sides.R.wrist[1]).toBeCloseTo(0.06, 2)
    expect(back.hip[0] - forward.hip[0]).toBeGreaterThan(0.2)

    // ...and the second half turns the palms over, bringing the hands closer in.
    const palmDown = skeletonAt(stretch, 0).sides.R
    const palmUp = skeletonAt(stretch, 0.5).sides.R
    expect(palmDown.handTip[0]).toBeLessThan(palmDown.wrist[0])
    expect(palmUp.handTip[0]).toBeGreaterThan(palmUp.wrist[0])
    expect(palmUp.wrist[0]).toBeGreaterThan(palmDown.wrist[0])
  })

  it('bounces the jump rope with a landing crouch and pointed toes', () => {
    const rope = animationFor('jump-rope')
    const contact = skeletonAt(rope, 0)
    const apex = skeletonAt(rope, 0.5)
    const legReach = MANNEQUIN.thigh + MANNEQUIN.shin

    // The knees absorb the landing instead of the legs staying locked...
    const contactLeg = Math.hypot(
      contact.sides.R.ankle[0] - contact.hip[0],
      contact.sides.R.ankle[1] - contact.hip[1],
    )
    expect(contactLeg).toBeLessThan(legReach * 0.97)
    expect(contact.sides.R.ankle[1]).toBeCloseTo(0.09, 2)

    // ...the feet leave the floor...
    expect(apex.hip[1]).toBeGreaterThan(contact.hip[1])
    expect(apex.sides.R.ankle[1] - contact.sides.R.ankle[1]).toBeGreaterThan(0.05)

    // ...and the toes point in flight but stay flat on the floor.
    expect(poseAt(rope, 0).foot.L).toBe(0)
    expect(poseAt(rope, 0.5).foot.L).toBeGreaterThan(15)
  })

  it('keeps the walking lunge grounded instead of hopping', () => {
    const lunge = animationFor('walking-lunge')
    const standing = poseAt(lunge, 0).hip[1]
    let highestSwing = 0
    for (let frame = 0; frame <= lunge.frames; frame += 1) {
      const skeleton = skeletonAt(lunge, frame / lunge.frames)
      // A hop would lift the hip above standing height...
      expect(skeleton.hip[1]).toBeLessThanOrEqual(standing + 1e-9)
      // ...and take both feet off the floor, but one sole always touches it,
      // flat or rolling off the toes.
      const soles = [skeleton.sides.L, skeleton.sides.R].map((side) =>
        Math.min(...footOutline(side).map((point) => point[1])),
      )
      expect(Math.abs(Math.min(...soles))).toBeLessThan(0.02)
      highestSwing = Math.max(highestSwing, skeleton.sides.L.ankle[1], skeleton.sides.R.ankle[1])
    }
    // The other foot still leaves the floor to step through.
    expect(highestSwing).toBeGreaterThan(0.15)
  })

  it.each([
    ['split-squat', 0.5],
    ['reverse-lunge', 0.5],
    ['walking-lunge', 0.24],
    ['jump-lunge', 0],
    ['half-kneeling-dumbbell-press', 0],
  ])('puts the back foot of %s on its toes', (id, t) => {
    const back = skeletonAt(animationFor(id), t).sides.R
    expect(back.footTip[1]).toBeCloseTo(0.04, 1)
    expect(back.ankle[1] - back.footTip[1]).toBeGreaterThan(0.1)
  })

  it('walks the inchworm out to a plank without sinking a knee through the floor', () => {
    const inchworm = animationFor('inchworm')
    for (let frame = 0; frame <= inchworm.frames; frame += 1) {
      const skeleton = skeletonAt(inchworm, frame / inchworm.frames)
      // The feet stay planted, so the knees must never dip below the ground.
      expect(skeleton.sides.L.knee[1]).toBeGreaterThan(0)
      expect(skeleton.sides.R.knee[1]).toBeGreaterThan(0)
    }

    // At the plank pause the arms are straight and the legs nearly extended.
    const plank = skeletonAt(inchworm, 0.48)
    const armReach = MANNEQUIN.upperArm + MANNEQUIN.forearm
    const legReach = MANNEQUIN.thigh + MANNEQUIN.shin
    for (const side of ['L', 'R'] as const) {
      const limb = plank.sides[side]
      const arm = Math.hypot(
        limb.wrist[0] - plank.shoulders[side][0],
        limb.wrist[1] - plank.shoulders[side][1],
      )
      const leg = Math.hypot(limb.ankle[0] - plank.hip[0], limb.ankle[1] - plank.hip[1])
      expect(arm).toBeCloseTo(armReach, 2)
      expect(leg).toBeGreaterThan(legReach * 0.9)
      // Up on the toes, heels raised.
      expect(limb.ankle[1]).toBeCloseTo(0.19, 3)
    }
  })

  it('seats the leg press and drives the sled from folded knees', () => {
    const press = animationFor('leg-press')
    const start = skeletonAt(press, 0)
    const extended = skeletonAt(press, 0.45)
    const legReach = (skeleton: typeof start) =>
      Math.hypot(
        skeleton.sides.R.ankle[0] - skeleton.hip[0],
        skeleton.sides.R.ankle[1] - skeleton.hip[1],
      )
    const full = MANNEQUIN.thigh + MANNEQUIN.shin

    // Seated: the hips stay at seat height and the back reclines behind them.
    expect(start.hip[1]).toBeGreaterThan(0.3)
    expect(start.hip[1]).toBeLessThan(0.5)
    for (let frame = 0; frame <= press.frames; frame += 1) {
      expect(skeletonAt(press, frame / press.frames).hip[1]).toBeCloseTo(start.hip[1], 6)
    }
    expect(start.shoulder[0]).toBeGreaterThan(start.hip[0])

    // Knees deeply folded at the start, nearly straight as the sled presses.
    expect(legReach(start)).toBeLessThan(full * 0.7)
    expect(legReach(extended)).toBeGreaterThan(full * 0.95)
    expect(start.sides.R.knee[1]).toBeGreaterThan(start.hip[1] + 0.2)
    expect(extended.sides.R.ankle[0]).toBeLessThan(start.sides.R.ankle[0] - 0.2)

    // The feet stay in front of the body, toes up so the sole faces the plate.
    for (let frame = 0; frame <= press.frames; frame += 1) {
      const side = skeletonAt(press, frame / press.frames).sides.R
      expect(side.ankle[0]).toBeLessThan(start.hip[0] - 0.3)
      expect(side.footTip[1]).toBeGreaterThan(side.ankle[1] + 0.1)
    }
  })

  it('raises the heels in the seated calf raise with the hips on the seat', () => {
    const animation = findExerciseAnimation('seated-calf-raise')!
    const bottom = skeletonAt(animation, 0)
    const top = skeletonAt(animation, 0.45)

    expect(top.hip).toEqual(bottom.hip)
    // Heels go from below the balls of the feet to above them.
    expect(bottom.sides.L.ankle[1]).toBeLessThan(bottom.sides.L.footTip[1])
    expect(top.sides.L.ankle[1]).toBeGreaterThan(top.sides.L.footTip[1])
    expect(top.sides.L.knee[1]).toBeGreaterThan(bottom.sides.L.knee[1] + 0.1)
    // The balls of the feet stay on the platform.
    expect(top.sides.L.footTip[0]).toBeCloseTo(bottom.sides.L.footTip[0], 1)
    expect(top.sides.L.footTip[1]).toBeCloseTo(bottom.sides.L.footTip[1], 1)
  })

  it('pitches each foot on its own', () => {
    const side = skeletonAt(animationFor('quad-stretch'), 0).sides
    expect(side.L.footTip[1]).toBeCloseTo(side.L.ankle[1])
    expect(side.R.footTip[1]).not.toBeCloseTo(side.R.ankle[1])
  })

  it.each([
    ['push-up', 0],
    ['diamond-push-up', 0],
    ['archer-push-up', 0],
    ['pseudo-planche-push-up', 0],
    ['scapular-push-up', 0],
    ['incline-push-up', 0],
    ['plank', 0],
    ['inchworm', 0.48],
    ['burpee', 0.38],
    ['burpee-pull-up', 0.58],
    ['devil-press', 0.3],
    ['man-maker', 0.24],
  ])('holds %s up on tucked toes with straight legs', (catalogId, t) => {
    const skeleton = skeletonAt(animationFor(catalogId), t)
    for (const side of [skeleton.sides.L, skeleton.sides.R]) {
      expect(side.footTip[1]).toBeCloseTo(0.04, 1)
      expect(side.ankle[1]).toBeGreaterThan(side.footTip[1] + 0.1)
      const reach = Math.hypot(side.ankle[0] - skeleton.hip[0], side.ankle[1] - skeleton.hip[1])
      expect(reach).toBeGreaterThan((MANNEQUIN.thigh + MANNEQUIN.shin) * 0.97)
    }
  })

  it('has no animation for ids outside the catalog', () => {
    expect(findExerciseAnimation('not-an-exercise')).toBeUndefined()
  })

  it('projects frontal-plane motion into the front view', () => {
    const raise = animationFor('lateral-raise')
    const rest = frontSkeletonAt(raise, 0)
    const top = frontSkeletonAt(raise, 0.5)
    expect(Math.abs(top.sides.L.wrist[0])).toBeGreaterThan(Math.abs(rest.sides.L.wrist[0]))
    expect(top.sides.L.wrist[0]).toBeCloseTo(-top.sides.R.wrist[0])
  })

  it('separates the shoulders when the chest twists', () => {
    const rotation = animationFor('thoracic-rotation')
    const closed = skeletonAt(rotation, 0)
    const open = skeletonAt(rotation, 0.6)

    // The pelvis stays square while the ribcage turns: in a quadruped the
    // shoulder line tips from nearly level to clearly stacked.
    expect(open.hip).toEqual(closed.hip)
    expect(closed.shoulders.L[1]).toBeLessThan(closed.shoulders.R[1])
    expect(open.shoulders.L[1] - open.shoulders.R[1]).toBeGreaterThan(0.15)
  })

  it('foreshortens a twisted chest in the front view', () => {
    const twist: ExerciseAnimation = {
      catalogId: 'twist-fixture',
      frames: 1,
      keys: [
        { t: 0, hip: [0, 0.92], lean: [0, 0], hands: [-0.3, 1.3] },
        { t: 1, twist: 60 },
      ],
    }
    const upright = skeletonAt(twist, 1)
    // An upright chest turned to the left swings its left shoulder back.
    expect(upright.shoulders.L[0]).toBeGreaterThan(upright.shoulder[0])
    expect(upright.shoulders.R[0]).toBeLessThan(upright.shoulder[0])

    const width = (t: number) => {
      const front = frontSkeletonAt(twist, t)
      return Math.abs(front.sides.L.armRoot[0] - front.sides.R.armRoot[0])
    }
    expect(width(1)).toBeLessThan(width(0))
  })

  it('leans the torso sideways for the front-view side plank', () => {
    const sidePlank = animationFor('side-plank')
    const front = frontSkeletonAt(sidePlank, 0)
    expect(front.shoulder[0]).toBeLessThan(front.hip[0] - 0.2)
    // One arm props on the floor while the other reaches up.
    expect(front.sides.R.wrist[1]).toBeCloseTo(0, 1)
    expect(front.sides.L.wrist[1]).toBeGreaterThan(1)
    // Both legs stack toward the same side.
    expect(front.sides.L.ankle[0]).toBeGreaterThan(0.3)
    expect(front.sides.R.ankle[0]).toBeGreaterThan(0.3)
  })

  it('keeps every bodyweight figure above the floor with its targets in reach', () => {
    // Collect violations and assert once: one expect per frame is an order of
    // magnitude more matcher work than the skeleton math it checks.
    const failures: string[] = []
    const check = (condition: boolean, where: string) => {
      if (!condition) {
        failures.push(where)
      }
    }

    const bodyweight = exerciseCatalog.filter(
      (exercise) => exercise.equipment.length === 1 && exercise.equipment[0] === 'bodyweight',
    )
    for (const exercise of bodyweight) {
      const animation = animationFor(exercise.id)
      for (let frame = 0; frame <= 96; frame += 1) {
        const t = frame / 96
        const skeleton = skeletonAt(animation, t)
        const front = animation.view === 'front' ? frontSkeletonAt(animation, t) : null
        const pose = poseAt(animation, t)
        const where = `${exercise.id} at ${t}`

        const head = front ? front.head : skeleton.head
        check(head[1] - 0.078 >= -0.01, `${where} head`)
        for (const side of ['L', 'R'] as const) {
          const limb = skeleton.sides[side]
          const drawn = front ? front.sides[side] : limb
          for (const [name, joint] of [
            ['elbow', drawn.elbow],
            ['wrist', drawn.wrist],
            ['hand', drawn.handTip],
            ['knee', drawn.knee],
            ['ankle', drawn.ankle],
          ] as const) {
            check(joint[1] >= -0.01, `${where} ${side} ${name}`)
          }
          if (!front) {
            check(limb.footTip[1] >= -0.01, `${where} ${side} foot`)
          }
          if (pose.hands) {
            const target = pose.hands[side]
            check(
              Math.hypot(target[0] - limb.wrist[0], target[1] - limb.wrist[1]) <= 0.01,
              `${where} ${side} hand target`,
            )
          }
          if (pose.feet) {
            const target = pose.feet[side]
            check(
              Math.hypot(target[0] - limb.ankle[0], target[1] - limb.ankle[1]) <= 0.01,
              `${where} ${side} foot target`,
            )
          }
        }
      }
    }

    expect(failures).toEqual([])
  })

  it('extends the arms at the top of the push-up', () => {
    const pushUp = animationFor('push-up')
    const reach = MANNEQUIN.upperArm + MANNEQUIN.forearm
    const top = skeletonAt(pushUp, 0)
    for (const side of ['L', 'R'] as const) {
      const arm = Math.hypot(
        top.sides[side].wrist[0] - top.shoulders[side][0],
        top.sides[side].wrist[1] - top.shoulders[side][1],
      )
      expect(arm).toBeGreaterThan(reach * 0.97)
    }
  })

  it('swings straight arms from the shoulder in the straight-arm pulldown', () => {
    const pulldown = animationFor('straight-arm-pulldown')
    for (let step = 0; step <= 20; step += 1) {
      const { shoulders, sides } = skeletonAt(pulldown, step / 20)
      const reach = Math.hypot(sides.L.wrist[0] - shoulders.L[0], sides.L.wrist[1] - shoulders.L[1])
      expect(reach).toBeGreaterThan(0.53)
    }
    const top = skeletonAt(pulldown, 0)
    const bottom = skeletonAt(pulldown, 0.5)
    expect(top.sides.L.wrist[1]).toBeGreaterThan(top.shoulder[1])
    expect(bottom.sides.L.wrist[1]).toBeLessThan(bottom.hip[1])
  })

  it('keeps the scapular push-up on straight arms', () => {
    const scapular = animationFor('scapular-push-up')
    const reach = MANNEQUIN.upperArm + MANNEQUIN.forearm
    for (let frame = 0; frame <= scapular.frames; frame += 1) {
      const skeleton = skeletonAt(scapular, frame / scapular.frames)
      for (const side of ['L', 'R'] as const) {
        const arm = Math.hypot(
          skeleton.sides[side].wrist[0] - skeleton.shoulders[side][0],
          skeleton.sides[side].wrist[1] - skeleton.shoulders[side][1],
        )
        expect(arm, `${side} at frame ${frame}`).toBeGreaterThan(reach * 0.95)
      }
    }
  })

  it('moves the ribcage between still shoulders in the scapular push-up', () => {
    const scapular = animationFor('scapular-push-up')
    const rounded = skeletonAt(scapular, 0.3)
    const sunk = skeletonAt(scapular, 0.75)
    expect(rounded.shoulder[1] - sunk.shoulder[1]).toBeGreaterThan(0.06)
    expect(Math.abs(rounded.shoulders.L[1] - sunk.shoulders.L[1])).toBeLessThan(0.02)
    expect(rounded.hip).toEqual(sunk.hip)
  })

  it('keeps the walking lunge front knee over the foot', () => {
    const lunge = animationFor('walking-lunge')
    const bottom = skeletonAt(lunge, 0.24)
    expect(Math.abs(bottom.sides.L.knee[0] - bottom.sides.L.ankle[0])).toBeLessThan(0.08)
  })

  it('kneels the back leg in the hip flexor stretch', () => {
    const stretch = animationFor('hip-flexor-stretch')
    for (let frame = 0; frame <= stretch.frames; frame += 1) {
      const knee = skeletonAt(stretch, frame / stretch.frames).sides.R.knee
      expect(knee[1], `frame ${frame}`).toBeLessThan(0.12)
    }
  })

  it('pushes the hips forward past the back knee in the hip flexor stretch', () => {
    const stretch = animationFor('hip-flexor-stretch')
    const start = skeletonAt(stretch, 0)
    const held = skeletonAt(stretch, 0.5)
    // Forward is -x: the hip travels ahead of the planted knee to extend it.
    expect(held.hip[0]).toBeLessThan(start.hip[0] - 0.1)
    expect(held.sides.R.knee[0] - held.hip[0]).toBeGreaterThan(0.12)
  })

  it('lifts the glute bridge hips without lifting the shoulders', () => {
    const bridge = animationFor('glute-bridge')
    const bottom = skeletonAt(bridge, 0)
    const top = skeletonAt(bridge, 0.5)
    expect(top.hip[1]).toBeGreaterThan(bottom.hip[1] + 0.15)
    expect(top.shoulder[1]).toBeLessThan(0.16)
    expect(top.head[1] - 0.078).toBeGreaterThan(-0.01)
  })

  it('keeps both hands on the bar while the archer pull-up shifts side to side', () => {
    const archer = animationFor('archer-pull-up')
    for (let frame = 0; frame <= archer.frames; frame += 1) {
      const { sides } = frontSkeletonAt(archer, frame / archer.frames)
      for (const [side, x] of [
        ['L', 0.54],
        ['R', -0.54],
      ] as const) {
        expect(sides[side].wrist[0], `${side} at frame ${frame}`).toBeCloseTo(x, 2)
        expect(sides[side].wrist[1], `${side} at frame ${frame}`).toBeCloseTo(2.05, 2)
      }
    }
  })

  it('pulls toward one hand with the other arm long in the archer pull-up', () => {
    const archer = animationFor('archer-pull-up')
    const reach = MANNEQUIN.upperArm + MANNEQUIN.forearm
    for (const [t, near, far] of [
      [0.25, 'L', 'R'],
      [0.75, 'R', 'L'],
    ] as const) {
      const { sides } = frontSkeletonAt(archer, t)
      const length = (side: 'L' | 'R') =>
        Math.hypot(
          sides[side].wrist[0] - sides[side].armRoot[0],
          sides[side].wrist[1] - sides[side].armRoot[1],
        )
      expect(length(far)).toBeGreaterThan(reach * 0.95)
      expect(length(near)).toBeLessThan(reach * 0.5)
    }
  })

  it('animates every catalog exercise', () => {
    const missing = exerciseCatalog.filter((exercise) => !findExerciseAnimation(exercise.id))
    expect(missing.map((exercise) => exercise.id)).toEqual([])
  })

  it('only animates exercises that exist in the catalog', () => {
    const catalogIds = new Set(exerciseCatalog.map((exercise) => exercise.id))
    for (const animation of exerciseAnimations) {
      expect(catalogIds.has(animation.catalogId)).toBe(true)
    }
  })

  it('registers each animation once', () => {
    const ids = exerciseAnimations.map((animation) => animation.catalogId)
    expect(new Set(ids).size).toBe(ids.length)
  })
})

describe('deadlift animations', () => {
  const deadlifts = exerciseAnimations.filter(({ catalogId }) =>
    /deadlift|rack-pull/.test(catalogId),
  )

  it.each(deadlifts.map((animation) => [animation.catalogId, animation] as const))(
    'keeps the arms straight in %s',
    (_, animation) => {
      for (let frame = 0; frame <= animation.frames; frame += 1) {
        const { shoulders, sides, bar } = skeletonAt(animation, frame / animation.frames)
        for (const side of ['L', 'R'] as const) {
          const [from, to] = [shoulders[side], sides[side].wrist]
          const reach = Math.hypot(to[0] - from[0], to[1] - from[1])
          expect(reach).toBeCloseTo(MANNEQUIN.upperArm + MANNEQUIN.forearm, 5)
        }
        if (bar) {
          expect(bar).toEqual(sides.L.wrist)
        }
      }
    },
  )
})

/** Side views driven by leg angles whose figure faces +x instead of the usual -x. */
const ANGLE_DRIVEN_FACING_RIGHT = new Set(['hollow-hold', 'hollow-body-rock', 'triceps-dip'])

describe('feet', () => {
  const sideViews = exerciseAnimations.filter((a) => !a.view || a.view === 'side')

  // With IK legs, `legBend` says which way the figure faces: -1 toward -x, 1
  // toward +x. The toes belong on that side of the shin, neither behind it nor
  // folded up against it.
  it.each(sideViews.map((a) => [a.catalogId, a] as const))(
    'keeps the toes in front of the shins in %s',
    (id, animation) => {
      for (let frame = 0; frame < 100; frame += 1) {
        const pose = poseAt(animation, frame / 100)
        const skeleton = skeletonAt(animation, frame / 100)
        const facing = pose.feet ? pose.legBend : ANGLE_DRIVEN_FACING_RIGHT.has(id) ? 1 : -1
        // Skip the instant where a pose turns round.
        if (Math.abs(facing) < 1) continue
        for (const side of [skeleton.sides.L, skeleton.sides.R]) {
          const shin = [side.knee[0] - side.ankle[0], side.knee[1] - side.ankle[1]] as const
          const foot = [side.footTip[0] - side.ankle[0], side.footTip[1] - side.ankle[1]] as const
          const turn = Math.atan2(
            shin[0] * foot[1] - shin[1] * foot[0],
            shin[0] * foot[0] + shin[1] * foot[1],
          )
          // 90 is a flat standing foot, 180 a pointed one.
          const angle = ((((-facing * turn * 180) / Math.PI) % 360) + 360) % 360
          expect(angle, `frame ${frame}`).toBeGreaterThan(15)
          expect(angle, `frame ${frame}`).toBeLessThan(230)
        }
      }
    },
  )
})

describe('leg poses', () => {
  const lowest = (id: string, joint: 'knee' | 'ankle', side: 'L' | 'R') =>
    Math.min(
      ...Array.from(
        { length: 100 },
        (_, i) => skeletonAt(animationFor(id), i / 100).sides[side][joint][1],
      ),
    )

  it.each(['burpee', 'burpee-pull-up', 'devil-press', 'man-maker'])(
    'keeps the knees off the floor while %s jumps back and in',
    (id) => {
      expect(lowest(id, 'knee', 'L')).toBeGreaterThan(0.12)
    },
  )

  it('lands each foot when running', () => {
    for (const side of ['L', 'R'] as const) {
      expect(lowest('running', 'ankle', side)).toBeCloseTo(0.09, 2)
    }
  })

  it('walks the inchworm on nearly straight legs', () => {
    const inchworm = animationFor('inchworm')
    for (let i = 0; i < 100; i += 1) {
      const { hip, sides } = skeletonAt(inchworm, i / 100)
      const reach = Math.hypot(hip[0] - sides.L.ankle[0], hip[1] - sides.L.ankle[1])
      expect(reach / (MANNEQUIN.thigh + MANNEQUIN.shin)).toBeGreaterThan(0.93)
    }
  })

  it('brings the soles together in the butterfly stretch', () => {
    const { sides } = frontSkeletonAt(animationFor('butterfly-stretch'), 0)
    expect(sides.L.ankle[0] - sides.R.ankle[0]).toBeLessThan(0.2)
    expect(sides.L.knee[0] - sides.R.knee[0]).toBeGreaterThan(0.8)
  })
})

describe('hands', () => {
  const skeletonOf = (catalogId: string, t: number) => {
    const animation = findExerciseAnimation(catalogId)
    if (!animation) throw new Error(`no animation for ${catalogId}`)
    return skeletonAt(animation, t)
  }

  it('carries a followed hand on from the forearm', () => {
    const { elbow, wrist, handTip } = skeletonOf('arm-circles', 0).sides.L
    const scale = MANNEQUIN.hand / MANNEQUIN.forearm
    expect(handTip[0]).toBeCloseTo(wrist[0] + (wrist[0] - elbow[0]) * scale)
    expect(handTip[1]).toBeCloseTo(wrist[1] + (wrist[1] - elbow[1]) * scale)
  })

  it.each(exerciseAnimations.filter((a) => a.view === undefined))(
    'keeps the hands of $catalogId above the floor',
    ({ catalogId }) => {
      for (let step = 0; step <= 48; step += 1) {
        const { sides } = skeletonOf(catalogId, step / 48)
        expect(sides.L.handTip[1]).toBeGreaterThanOrEqual(0)
        expect(sides.R.handTip[1]).toBeGreaterThanOrEqual(0)
      }
    },
  )

  it.each([
    'glute-bridge',
    'single-leg-glute-bridge',
    'cobra-press-up',
    'calf-stretch',
    'wall-chest-stretch',
  ])('keeps the hands of %s planted', (catalogId) => {
    const start = skeletonOf(catalogId, 0).sides.L.wrist
    for (let step = 1; step <= 48; step += 1) {
      const { wrist } = skeletonOf(catalogId, step / 48).sides.L
      expect(Math.hypot(wrist[0] - start[0], wrist[1] - start[1])).toBeLessThan(0.02)
    }
  })
})
