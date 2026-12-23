import type { ExerciseAnimation } from '../exerciseAnimation'

export const walkingLunge: ExerciseAnimation = {
  catalogId: 'walking-lunge',
  frames: 72,
  keys: [
    { t: 0.0, hip: [0, 0.8], lean: [6, 2], feet: { L: [-0.28, 0.09], R: [0.32, 0.09] } },
    { t: 0.2, hip: [0, 0.52] },
    { t: 0.35, hip: [0, 0.8] },
    { t: 0.42, hip: [-0.04, 0.84], feet: { L: [0.12, 0.2], R: [-0.12, 0.2] } },
    { t: 0.5, hip: [0, 0.8], feet: { L: [0.32, 0.09], R: [-0.28, 0.09] } },
    { t: 0.7, hip: [0, 0.52] },
    { t: 0.85, hip: [0, 0.8] },
    { t: 0.92, hip: [-0.04, 0.84], feet: { L: [-0.12, 0.2], R: [0.12, 0.2] } },
  ],
}
