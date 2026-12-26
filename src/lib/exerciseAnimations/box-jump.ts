import type { ExerciseAnimation } from '../exerciseAnimation'

// The box top is at 0.45, so an ankle standing on it sits at 0.54.
export const boxJump: ExerciseAnimation = {
  catalogId: 'box-jump',
  frames: 120,
  props: [{ kind: 'box', at: [-0.5, 0], height: 0.45 }],
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], armAngle: 0, elbowAngle: -10 },
    // Load: hips back, arms swung behind.
    { t: 0.13, hip: [0.1, 0.62], lean: [32, 10], armAngle: 55 },
    // Explode onto the toes as the arms swing up.
    {
      t: 0.21,
      hip: [-0.05, 0.99],
      lean: [10, 2],
      feet: [-0.01, 0.15],
      foot: 50,
      armAngle: -125,
    },
    // Tuck the knees to clear the box.
    { t: 0.31, hip: [-0.27, 1.32], lean: [22, 8], feet: [-0.33, 0.76], foot: 10, armAngle: -110 },
    // Land on the whole foot and absorb.
    { t: 0.41, hip: [-0.43, 1.16], lean: [28, 8], feet: [-0.47, 0.54], foot: 0, armAngle: -85 },
    { t: 0.48, hip: [-0.39, 1.02], lean: [36, 10], armAngle: -75 },
    // Stand all the way up on the box.
    { t: 0.6, hip: [-0.47, 1.37], lean: [0, 0], armAngle: 0 },
    { t: 0.67 },
    // Step down one foot at a time.
    {
      t: 0.75,
      hip: [-0.35, 1.27],
      lean: [10, 4],
      feet: { L: [-0.47, 0.54], R: [-0.1, 0.6] },
    },
    { t: 0.83, hip: [-0.17, 0.94], lean: [16, 4], feet: { L: [-0.47, 0.54], R: [0, 0.09] } },
    { t: 0.9, hip: [-0.03, 0.89], lean: [8, 2], feet: { L: [-0.24, 0.66], R: [0, 0.09] } },
    { t: 0.97, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09] },
  ],
}
