import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandAssistedPullUp: ExerciseAnimation = {
  catalogId: 'band-assisted-pull-up',
  frames: 72,
  props: [{ kind: 'pullupBar' }, { kind: 'bandAnchor', at: [0, 2.05], to: 'foot' }],
  keys: [
    // Hanging with one foot in the band, a little forward so the band clears.
    { t: 0.0, hip: [0, 1.05], hands: [0, 2.05], thighAngle: -12, kneeAngle: 15 },
    { t: 0.5, hip: [0.04, 1.45], lean: [-6, 0], thighAngle: -18, kneeAngle: 25 },
    { t: 0.6, hip: [0.04, 1.45], lean: [-6, 0], thighAngle: -18, kneeAngle: 25 },
  ],
}
