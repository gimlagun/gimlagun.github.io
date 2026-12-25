import type { ExerciseAnimation } from '../exerciseAnimation'

export const pogoJump: ExerciseAnimation = {
  catalogId: 'pogo-jump',
  frames: 14,
  keys: [
    // Brief contact on the balls of the feet, the knees barely bent.
    {
      t: 0.0,
      hip: [0.01, 0.92],
      lean: [2, 0],
      feet: [0, 0.12],
      foot: 15,
      armAngle: 8,
      elbowAngle: -70,
    },
    // Push off through the ankles.
    { t: 0.2, hip: [0, 1.0], feet: [0, 0.18], foot: 40, armAngle: -6 },
    // Airborne with straight legs and the toes pulled up again.
    { t: 0.55, hip: [0, 1.12], feet: [-0.01, 0.3], foot: 5, armAngle: -14 },
    { t: 0.85, hip: [0, 1.0], feet: [0, 0.18], foot: 10, armAngle: 0 },
  ],
}
