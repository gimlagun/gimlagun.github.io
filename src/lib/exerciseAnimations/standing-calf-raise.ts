import type { ExerciseAnimation } from '../exerciseAnimation'

export const standingCalfRaise: ExerciseAnimation = {
  catalogId: 'standing-calf-raise',
  frames: 60,
  props: [{ kind: 'box', at: [-0.21, 0], height: 0.135, width: 0.18 }],
  keys: [
    // Balls of the feet on the step, heels dropped below the edge for a full
    // calf stretch. The toes stay put while the ankles travel around them.
    { t: 0.0, hip: [-0.012, 0.98], lean: [0, 0], feet: [-0.012, 0.15], foot: -22 },
    { t: 0.1, hip: [-0.012, 0.98], feet: [-0.012, 0.15], foot: -22 },
    // Rise as high as possible onto the balls of the feet.
    { t: 0.45, hip: [-0.047, 1.153], feet: [-0.047, 0.323], foot: 45 },
    { t: 0.6, hip: [-0.047, 1.153], feet: [-0.047, 0.323], foot: 45 },
  ],
}
