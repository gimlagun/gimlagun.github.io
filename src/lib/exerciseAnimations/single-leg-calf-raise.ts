import type { ExerciseAnimation } from '../exerciseAnimation'

export const singleLegCalfRaise: ExerciseAnimation = {
  catalogId: 'single-leg-calf-raise',
  frames: 60,
  props: [{ kind: 'box', at: [-0.21, 0], height: 0.135, width: 0.18 }],
  keys: [
    // The ball of the left foot on the step, heel dropped for a full stretch;
    // the other knee is bent so that foot hangs behind.
    {
      t: 0.0,
      hip: [-0.012, 0.98],
      lean: [0, 0],
      feet: { L: [-0.012, 0.15], R: [0.3, 0.5] },
      foot: { L: -22, R: 70 },
    },
    { t: 0.1 },
    // Rise as high as possible onto the ball of the foot.
    {
      t: 0.45,
      hip: [-0.047, 1.153],
      feet: { L: [-0.047, 0.323], R: [0.27, 0.67] },
      foot: { L: 45, R: 70 },
    },
    { t: 0.6 },
  ],
}
