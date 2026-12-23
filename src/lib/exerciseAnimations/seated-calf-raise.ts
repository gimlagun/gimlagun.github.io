import type { ExerciseAnimation } from '../exerciseAnimation'

export const seatedCalfRaise: ExerciseAnimation = {
  catalogId: 'seated-calf-raise',
  frames: 60,
  props: [
    { kind: 'box', at: [-0.5, 0], height: 0.12, width: 0.3 },
    { kind: 'bench', at: [0.2, 0.45], length: 0.3 },
  ],
  keys: [
    // Seated, knees at 90 degrees, weight on the knees, heels dropped.
    {
      t: 0.0,
      hip: [0, 0.63],
      lean: [0, 0],
      feet: [-0.4, 0.2],
      hands: [-0.35, 0.75],
      foot: -10,
    },
    { t: 0.4, hip: [0, 0.73], feet: [-0.4, 0.3], hands: [-0.35, 0.85], foot: -35 },
    { t: 0.55, hip: [0, 0.73], feet: [-0.4, 0.3], hands: [-0.35, 0.85], foot: -35 },
  ],
}
