import { MANNEQUIN } from '@/lib/exerciseAnimation'
import { add, frameOf, RAD } from '../body'
import type { SceneChecks } from '../checks/types'
import { mat } from '../equipment/furniture'
import { dense } from '../keys'
import type { Movement } from '../perform'
import { kneeling, SPINE } from '../poses'
import { authored } from '../scene'
import { ARM, both, repetition, WRIST } from './push-up'

// The push-up with the body as one line from the knees, which stay on the mat with the shins.
const WIDTH = 0.5
/** Degrees between the upper arms and the ribs. */
const FLARE = 45
const KNEE = kneeling().hip[2] - MANNEQUIN.thigh
const LINE = MANNEQUIN.thigh + SPINE
/** Heights of the neck, on straight arms and just above the floor. */
const TOP = WRIST + ARM * 0.985
const LOW = 0.185
/** Degrees that the line leans forward for a height of the neck. */
const leanAt = (neck: number) => Math.acos((neck - KNEE) / LINE) / RAD
const wrist = -LINE * Math.sin(leanAt(TOP) * RAD) - 0.03

const movement: Movement = {
  fingers: [-1, 0, 0],
  keys: dense(24, (t) => {
    const lean = leanAt(TOP + (LOW - TOP) * repetition(t))
    const pose = kneeling(lean)
    const { u, f } = frameOf(pose.chest)
    const elbow = add(add([0, 0, 0], u, -Math.cos(FLARE * RAD)), f, -0.2)
    return {
      ...pose,
      face: { pitch: lean - 18 },
      hands: both((side) => [wrist, (side * WIDTH) / 2, WRIST]),
      elbows: both((side) => add(elbow, [0, side, 0], Math.sin(FLARE * RAD))),
    }
  }),
  gear: () => [mat],
}

export const scene = authored(movement, { camera: { yaw: 35, pitch: 12 }, still: 0.54, reps: 1 })

export const checks: SceneChecks = {
  planted: [
    { point: 'handL' },
    { point: 'handR' },
    { point: 'kneeL', on: 'mat' },
    { point: 'kneeR', on: 'mat' },
    { point: 'ankleL', on: 'mat' },
    { point: 'ankleR', on: 'mat' },
  ],
  holds: [],
}
