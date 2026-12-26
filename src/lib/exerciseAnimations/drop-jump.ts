import type { ExerciseAnimation } from '../exerciseAnimation'

// The box top is at 0.3, so an ankle standing on it sits at 0.39.
export const dropJump: ExerciseAnimation = {
  catalogId: 'drop-jump',
  frames: 192,
  props: [{ kind: 'box', at: [0.45, 0], height: 0.3 }],
  keys: [
    {
      t: 0.0,
      hip: [0.38, 1.22],
      lean: [0, 0],
      feet: [0.38, 0.39],
      foot: 0,
      armAngle: 0,
      elbowAngle: -10,
    },
    // Step off, one foot out in front.
    { t: 0.12, hip: [0.26, 1.19], lean: [3, 0], feet: { L: [0.04, 0.42], R: [0.38, 0.39] } },
    {
      t: 0.19,
      hip: [-0.02, 1.06],
      lean: [6, 2],
      feet: { L: [-0.1, 0.3], R: [0.06, 0.36] },
      foot: 15,
      armAngle: 40,
    },
    // Land on both feet with the knees slightly bent...
    { t: 0.24, hip: [-0.02, 0.8], lean: [16, 4], feet: [-0.08, 0.12], foot: 12, armAngle: 50 },
    // ...and rebound at once.
    { t: 0.3, hip: [-0.1, 1.0], lean: [4, 0], feet: [-0.09, 0.19], foot: 50, armAngle: -110 },
    { t: 0.4, hip: [-0.1, 1.32], lean: [0, 0], feet: [-0.09, 0.51], foot: 40, armAngle: -155 },
    // Soft landing.
    { t: 0.5, hip: [0.0, 0.7], lean: [26, 6], feet: [-0.09, 0.09], foot: 0, armAngle: -40 },
    { t: 0.62, hip: [-0.09, 0.92], lean: [0, 0], armAngle: 0 },
    // Back up onto the box, one foot at a time.
    {
      t: 0.72,
      hip: [0.0, 0.9],
      lean: [10, 2],
      feet: { L: [-0.09, 0.09], R: [0.26, 0.46] },
      foot: { L: 0, R: 25 },
    },
    {
      t: 0.79,
      hip: [0.14, 0.92],
      lean: [16, 2],
      feet: { L: [-0.09, 0.09], R: [0.38, 0.39] },
      foot: 0,
    },
    { t: 0.88, hip: [0.32, 1.16], lean: [8, 2], feet: { L: [0.16, 0.52], R: [0.38, 0.39] } },
    { t: 0.95, hip: [0.38, 1.22], lean: [0, 0], feet: [0.38, 0.39] },
  ],
}
