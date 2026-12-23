import type { ExerciseAnimation } from '../exerciseAnimation'

export const handstandPushUp: ExerciseAnimation = {
  catalogId: 'handstand-push-up',
  frames: 72,
  props: [{ kind: 'wall', at: [0.2, 0] }],
  keys: [
    {
      // Wall handstand on straight arms.
      t: 0.0,
      hip: [0, 1.06],
      lean: [178, 2],
      hands: [0, 0.06],
      thighAngle: 175,
      kneeAngle: 8,
      foot: 'follow',
      wrist: 0,
    },
    // Lower until the head touches the floor just behind the hands, so head
    // and hands make a tripod. The hips drift off the wall, the feet stay on it.
    { t: 0.45, hip: [-0.11, 0.69], lean: [165, 5], thighAngle: 160, kneeAngle: 18 },
    { t: 0.55, hip: [-0.11, 0.69], lean: [165, 5], thighAngle: 160, kneeAngle: 18 },
  ],
}
