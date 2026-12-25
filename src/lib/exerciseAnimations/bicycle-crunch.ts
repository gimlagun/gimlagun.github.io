import type { ExerciseAnimation } from '../exerciseAnimation'

export const bicycleCrunch: ExerciseAnimation = {
  catalogId: 'bicycle-crunch',
  frames: 60,
  keys: [
    // Shoulder blades off the floor, hands by the ears; the left knee comes in.
    {
      t: 0.0,
      hip: [0, 0.14],
      lean: [82, -22],
      twist: 28,
      armAngle: { L: -165, R: -165 },
      elbowAngle: 140,
      feet: { L: [0.12, 0.47], R: [0.79, 0.28] },
      legBend: 1,
      foot: 180,
    },
    { t: 0.12 },
    // The other side.
    { t: 0.5, twist: -28, feet: { L: [0.79, 0.28], R: [0.12, 0.47] } },
    { t: 0.62 },
  ],
}
