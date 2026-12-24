import type { ExerciseAnimation } from '../exerciseAnimation'

export const gluteBridge: ExerciseAnimation = {
  catalogId: 'glute-bridge',
  frames: 60,
  keys: [
    {
      t: 0.0,
      hip: [0, 0.18],
      // Lying on the back: the torso is nearly flat so the head rests clear
      // of the floor, and the hands lie beside the hips.
      lean: [95, 0],
      hands: [0.04, 0.05],
      feet: [0.18, 0.09],
      foot: 180,
      wrist: 180,
      legBend: 1,
    },
    // The hips lift while the upper back, head and arms stay put: the
    // lower spine points steeply down from the raised pelvis and the chest
    // turns back toward the floor instead of following the hips up.
    { t: 0.5, hip: [-0.17, 0.4], lean: [165, -63] },
    { t: 0.6, hip: [-0.17, 0.4], lean: [165, -63] },
  ],
}
