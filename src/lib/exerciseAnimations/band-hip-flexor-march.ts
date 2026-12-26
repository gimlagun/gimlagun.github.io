import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandHipFlexorMarch: ExerciseAnimation = {
  catalogId: 'band-hip-flexor-march',
  frames: 144,
  props: [{ kind: 'footBand' }],
  keys: [
    // Standing tall, hands on the hips.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], foot: 0, hands: [0.06, 0.99] },
    // One knee up to hip height against the band, and hold.
    { t: 0.18, feet: { L: [-0.32, 0.5], R: [0, 0.09] } },
    { t: 0.3 },
    { t: 0.5, feet: [0, 0.09] },
    { t: 0.68, feet: { L: [0, 0.09], R: [-0.32, 0.5] } },
    { t: 0.8 },
  ],
}
