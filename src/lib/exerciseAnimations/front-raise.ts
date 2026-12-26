import type { ExerciseAnimation } from '../exerciseAnimation'

export const frontRaise: ExerciseAnimation = {
  catalogId: 'front-raise',
  frames: 84,
  load: 'dumbbell-end',
  keys: [
    // Angles rather than hand targets, so the straight arms swing on an arc.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: -4, elbowAngle: 0 },
    { t: 0.45, armAngle: -92 },
    { t: 0.55, armAngle: -92 },
  ],
}
