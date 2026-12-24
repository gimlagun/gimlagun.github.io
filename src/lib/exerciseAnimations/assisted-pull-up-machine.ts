import type { ExerciseAnimation } from '../exerciseAnimation'

export const assistedPullUpMachine: ExerciseAnimation = {
  catalogId: 'assisted-pull-up-machine',
  frames: 72,
  props: [{ kind: 'pullupBar' }, { kind: 'kneePad' }],
  keys: [
    // Hanging with the knees on the pad.
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: -8, kneeAngle: 90, foot: 'follow' },
    // The pad rises with the body until the chin clears the bar.
    { t: 0.45, hip: [0.04, 1.45], lean: [-6, 0] },
    { t: 0.55, hip: [0.04, 1.45], lean: [-6, 0] },
  ],
}
