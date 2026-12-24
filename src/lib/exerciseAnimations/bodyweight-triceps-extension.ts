import type { ExerciseAnimation } from '../exerciseAnimation'

export const bodyweightTricepsExtension: ExerciseAnimation = {
  catalogId: 'bodyweight-triceps-extension',
  frames: 60,
  props: [{ kind: 'wall', at: [-0.68, 0] }],
  keys: [
    // Leaning into the wall on straight arms, the body in one line.
    {
      t: 0.0,
      hip: [0.1355, 0.908],
      lean: [30, 0],
      hands: [-0.62, 1.28],
      feet: [0.55, 0.19],
      foot: 70,
      wrist: -90,
    },
    // The hips stay on the circle around the feet so the legs never buckle.
    { t: 0.22, hip: [0.0396, 0.843], lean: [38, 0] },
    // The elbows bend and the body lowers toward the wall, then pushes back.
    { t: 0.45, hip: [-0.046, 0.766], lean: [46, 0] },
    { t: 0.55 },
    { t: 0.78, hip: [0.0396, 0.843], lean: [38, 0] },
  ],
}
