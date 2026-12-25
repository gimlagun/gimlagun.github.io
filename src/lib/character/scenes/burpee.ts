import type { ExerciseAnimation } from '@/lib/exerciseAnimation'
import type { SceneChecks } from '../checks/types'
import { animationOf, converted } from '../scene'

// The mannequin's burpee with the arms going up and down in front of the face, not through it.
const burpee = animationOf('burpee')
const keys: ExerciseAnimation['keys'] = [
  ...burpee.keys.map((key) => (key.t === 0.85 ? { ...key, t: 0.94 } : key)),
  { t: 0.68, hip: [0.03, 0.76], lean: [28, 4], hands: [-0.52, 1.15], feet: [0.04, 0.1] },
  { t: 0.84, hip: [0, 0.92], lean: [0, 0], hands: [-0.52, 1.3], feet: [0, 0.09] },
]
export const scene = converted(
  { ...burpee, keys: keys.sort((a, b) => a.t - b.t) },
  { camera: { yaw: 30, pitch: 8 }, still: 0.38 },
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
  accepted: [
    {
      rule: 'through',
      parts: [
        'foreL-thighL',
        'foreR-thighR',
        'handL-thighL',
        'handR-thighR',
        'upperL-shinL',
        'upperL-thighL',
        'upperR-shinR',
        'upperR-thighR',
      ],
      upTo: 5,
      why: 'The arms brush the folded legs.',
      todo: true,
    },
    {
      rule: 'jump',
      parts: ['elbowL', 'elbowR', 'handL', 'handR'],
      upTo: 24,
      why: 'The arms turn round at once at the top of the jump, as in the mannequin.',
      todo: true,
    },
  ],
}
