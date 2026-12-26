import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellCleanAndJerk: ExerciseAnimation = {
  catalogId: 'kettlebell-clean-and-jerk',
  frames: 132,
  load: 'kettlebell',
  keys: [
    // Swing back between the legs.
    { t: 0.0, hip: [0.12, 0.6], lean: [50, 15], feet: [0, 0.09], hands: [-0.1, 0.4] },
    // Clean to the rack.
    { t: 0.2, hip: [0, 0.92], lean: [0, 0], hands: [-0.15, 1.2] },
    { t: 0.32, hip: [0, 0.92], lean: [0, 0], hands: [-0.18, 1.32] },
    // Dip, drive and punch overhead, then split-dip under the weight.
    { t: 0.45, hip: [0, 0.8], hands: [-0.18, 1.32] },
    { t: 0.55, hip: [0, 0.96], lean: [-3, 0], feet: [0, 0.14], hands: [-0.1, 1.7] },
    { t: 0.65, hip: [0, 0.82], lean: [-3, 0], feet: [0, 0.09], hands: [-0.03, 1.86] },
    { t: 0.78, hip: [0, 0.92], lean: [-3, 0], hands: [-0.03, 1.86] },
    // Drop the bell to the rack and swing it down.
    { t: 0.9, hip: [0.04, 0.8], lean: [15, 5], hands: [-0.15, 1.1] },
  ],
}
