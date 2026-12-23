import type { ExerciseAnimation } from '../exerciseAnimation'

export const latPulldown: ExerciseAnimation = {
  catalogId: 'lat-pulldown',
  frames: 60,
  props: [{ kind: 'latPulldown', at: [0.02, 1.62] }, { kind: 'barEnd' }],
  keys: [
    // Seated with the bar overhead, feet planted in front of the seat.
    { t: 0.0, hip: [0, 0.5], lean: [-6, 0], feet: [-0.38, 0.09], hands: [0, 1.47] },
    // The elbows drive down and back, bringing the bar to the upper chest.
    { t: 0.45, lean: [-10, 0], hands: [-0.18, 0.93] },
    { t: 0.55, lean: [-10, 0], hands: [-0.18, 0.93] },
  ],
}
