import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellClean: ExerciseAnimation = {
  catalogId: 'dumbbell-clean',
  frames: 60,
  load: 'dumbbell',
  keys: [
    { t: 0.0, hip: [0.12, 0.55], lean: [50, 15], feet: [0, 0.09], hands: [-0.15, 0.25] },
    // Pull and extend, then rack the dumbbells on the shoulders.
    { t: 0.25, hip: [0, 0.92], lean: [0, 0], hands: [-0.12, 1.05] },
    { t: 0.4, hip: [0.08, 0.7], lean: [8, 4], hands: [-0.18, 1.32] },
    { t: 0.55, hip: [0, 0.92], lean: [0, 0], hands: [-0.18, 1.32] },
    { t: 0.7, hip: [0, 0.92], lean: [0, 0], hands: [-0.18, 1.32] },
    // Lower back down to the floor.
    { t: 0.85, hip: [0.1, 0.7], lean: [30, 10], hands: [-0.12, 0.7] },
  ],
}
