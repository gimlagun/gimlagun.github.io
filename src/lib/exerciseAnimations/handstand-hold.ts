import type { ExerciseAnimation } from '../exerciseAnimation'

export const handstandHold: ExerciseAnimation = {
  catalogId: 'handstand-hold',
  frames: 60,
  props: [{ kind: 'wall', at: [0.2, 0] }],
  keys: [
    {
      t: 0.0,
      hip: [0, 1.06],
      lean: [178, 2],
      hands: [0, 0.06],
      thighAngle: 175,
      kneeAngle: 8,
      foot: 'follow',
      wrist: 0,
    },
    { t: 0.5, hip: [0.03, 1.07], lean: [176, 4], kneeAngle: 12 },
    { t: 0.6, hip: [0.03, 1.07], lean: [176, 4], kneeAngle: 12 },
  ],
}
