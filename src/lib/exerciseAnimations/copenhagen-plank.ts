import type { ExerciseAnimation } from '../exerciseAnimation'

// Side plank seen from the lifter's side: forearm on the floor, the top leg straight on the bench,
// the bottom leg tucked under it, and the hips lifted into a straight line, then lowered a little.
export const copenhagenPlank: ExerciseAnimation = {
  catalogId: 'copenhagen-plank',
  frames: 96,
  props: [{ kind: 'bench', at: [1.0, 0.45], length: 0.4 }],
  keys: [
    {
      t: 0.0,
      hip: [0.05, 0.4],
      lean: [88, 0],
      hands: [-0.66, 0.06],
      feet: { L: [0.66, 0.3], R: [0.88, 0.48] },
      wrist: 0,
    },
    { t: 0.4, hip: [0.05, 0.36] },
    { t: 0.55, hip: [0.05, 0.36] },
  ],
}
