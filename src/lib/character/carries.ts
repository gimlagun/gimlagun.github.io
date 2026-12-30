// Walking with a weight. Figures face -x and the left hand is the one nearest to the viewer.
import { add, cross, sub, unit, type Body, type Gear, type Side, type V3 } from './body'
import type { SceneChecks } from './checks/types'
import type { Camera } from './draw'
import { kettlebell } from './equipment/weights'
import { flowing, strider, WALK, type Gait, type Step } from './gait'
import { layers, palm } from './overhead'
import type { Pose } from './poses'
import type { CharacterScene } from './scene'

const step = WALK.steps[0] as Step
/** Short, steady steps with a tall trunk that hardly turns. */
export const CARRY: Gait = {
  ...WALK,
  stride: 0.84,
  steps: [
    {
      ...step,
      to: 0.63,
      ahead: 0.21,
      land: -14,
      push: 42,
      knee: { most: 54, at: 0.38 },
      thigh: { most: 25, at: 0.72 },
    },
  ],
  bounce: 0.01,
  lean: 1,
  pelvis: 1,
  face: 0,
  pelvisTurns: 4,
  chestTurns: 1.5,
  arms: { ...WALK.arms, shoulder: { back: -15, front: 11 }, elbow: { back: 12, front: 20 } },
}

export const CARRY_CAMERA = { yaw: 32, pitch: 8 }

type Load = {
  /** Hands that hold a weight, from the neck along the chest. A hand left out swings with the walk. */
  hands: Partial<Record<Side, V3>>
  elbows?: Pose['elbows'] | Partial<Record<Side, V3>>
  face?: Pose['face']
  gear: (body: Body) => Gear[]
  camera?: Camera
  /** The side of the weight, for a carry in one hand. */
  shows?: CharacterScene['shows']
}
export function carried({
  hands,
  elbows,
  face,
  gear,
  camera = CARRY_CAMERA,
  shows,
}: Load): CharacterScene {
  const walk = strider(CARRY)
  const body = flowing(
    (t) => {
      const pose = walk(t)
      return {
        ...pose,
        hands: { ...pose.hands, ...hands },
        elbows: { ...(pose.elbows as Record<Side, V3>), ...elbows },
        ...(face && { face }),
      }
    },
    { grips: true },
  )
  return {
    body: (t) => {
      const now = body(t)
      return { ...now, gear: gear(now) }
    },
    camera,
    still: 0.04,
    shows,
  }
}

/** A kettlebell in the left hand, with the bell on the side of the fist that `way` finds from the forearm. */
export const bellInHand =
  (way: (fore: V3, body: Body) => V3, camera: Camera = CARRY_CAMERA) =>
  (body: Body): Gear[] => {
    const { mid, end } = body.arms.L
    const toBell = unit(way(unit(sub(end, mid)), body))
    const across = unit(cross(body.pelvis.l, toBell))
    return kettlebell(palm(body, 'L'), toBell, across).map((item) => ({
      ...layers(camera).inHand(body, 'L', item),
      name: 'kettlebell',
    }))
  }
/** Racked: the bell lies on the outside of the forearm. */
export const onForearm = (fore: V3, { chest }: Body): V3 => add(chest.l, fore, -0.75)

export const carryChecks = (holds: SceneChecks['holds']): SceneChecks => ({
  planted: [],
  holds,
  quick: 22,
})
