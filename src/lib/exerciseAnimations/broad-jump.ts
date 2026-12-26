import type { ExerciseAnimation } from '../exerciseAnimation'

export const broadJump: ExerciseAnimation = {
  catalogId: 'broad-jump',
  frames: 180,
  keys: [
    {
      t: 0.0,
      hip: [0.4, 0.92],
      lean: [0, 0],
      feet: [0.4, 0.09],
      foot: 0,
      armAngle: 0,
      elbowAngle: -10,
    },
    // Load: hips back, arms swung behind.
    { t: 0.13, hip: [0.52, 0.62], lean: [38, 8], armAngle: 60 },
    // Drive forward off the toes, arms thrown ahead.
    { t: 0.2, hip: [0.12, 0.88], lean: [30, 4], feet: [0.38, 0.16], foot: 55, armAngle: -110 },
    // Flight: the knees come through.
    { t: 0.27, hip: [-0.15, 0.98], lean: [28, 6], feet: [-0.12, 0.36], foot: 15, armAngle: -100 },
    // Land with the feet ahead of the hips, then sink.
    { t: 0.34, hip: [-0.26, 0.76], lean: [32, 8], feet: [-0.45, 0.09], foot: 0, armAngle: -75 },
    { t: 0.4, hip: [-0.31, 0.62], lean: [38, 8], armAngle: -60 },
    { t: 0.5 },
    { t: 0.6, hip: [-0.45, 0.92], lean: [0, 0], armAngle: 0 },
    // Walk back in two steps.
    { t: 0.67, hip: [-0.27, 0.88], feet: { L: [-0.45, 0.09], R: [-0.2, 0.2] } },
    { t: 0.73, hip: [-0.17, 0.86], feet: { L: [-0.45, 0.09], R: [0.08, 0.09] } },
    { t: 0.8, hip: [0.08, 0.91], feet: { L: [0.06, 0.22], R: [0.08, 0.09] } },
    { t: 0.87, hip: [0.24, 0.87], feet: { L: [0.4, 0.09], R: [0.08, 0.09] } },
    { t: 0.94, hip: [0.4, 0.91], feet: { L: [0.4, 0.09], R: [0.3, 0.18] } },
  ],
}
