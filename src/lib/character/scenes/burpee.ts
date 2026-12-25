import type { ExerciseAnimation } from '@/lib/exerciseAnimation'
import type { SceneChecks } from '../checks/types'
import { animationOf, converted } from '../scene'

type Pose = ExerciseAnimation['keys'][number]

// The mannequin's burpee with the hands going down in front of the shins, and up and down in front of
// the face, instead of through them.
const burpee = animationOf('burpee')
const stand = { hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09] } satisfies Partial<Pose>
const replaced = [0.08, 0.75, 0.85]
const keys: Pose[] = [
  ...burpee.keys.filter(({ t }) => !replaced.includes(t)),
  { t: 0.08, hip: [0.04, 0.584], lean: [52, 6], hands: [-0.325, 0.614] },
  { t: 0.115, hip: [0.05, 0.517], lean: [62, 7], hands: [-0.452, 0.32] },
  // Up off the floor and into the jump.
  { t: 0.635, hands: [-0.479, 0.398] },
  { t: 0.7, hip: [0.03, 0.75], lean: [32, 4], hands: [-0.5, 1.15], feet: [0.04, 0.1] },
  { t: 0.78, hip: [0, 0.98], lean: [0, 0], hands: [-0.12, 1.9], feet: [0, 0.18] },
  // Down again, and the arms after it.
  { ...stand, t: 0.86, hands: [-0.5, 1.37] },
  { ...stand, t: 0.91, hands: [-0.315, 0.944] },
  { ...stand, t: 0.96, hands: [0.02, 0.86] },
]
export const scene = converted(
  { ...burpee, keys: keys.sort((a, b) => a.t - b.t) },
  { camera: { yaw: 30, pitch: 8 }, still: 0.38, hints: { kneesOut: 0.093 } },
)

export const checks: SceneChecks = {
  planted: [
    { point: 'footL', from: 0.94, to: 0.15 },
    { point: 'footR', from: 0.94, to: 0.15 },
    { point: 'handL', from: 0.15, to: 0.6 },
    { point: 'handR', from: 0.15, to: 0.6 },
    { point: 'toeL', from: 0.3, to: 0.48 },
    { point: 'toeR', from: 0.3, to: 0.48 },
  ],
  holds: [],
  quick: 34,
}
