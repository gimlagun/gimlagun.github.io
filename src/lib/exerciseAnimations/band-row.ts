import type { ExerciseAnimation } from '../exerciseAnimation'

export const bandRow: ExerciseAnimation = {
  catalogId: 'band-row',
  frames: 48,
  band: true,
  keys: [
    // Standing, arms extended forward holding the band at chest height.
    { t: 0.0, hip: [0, 0.92], lean: [8, 0], feet: [0, 0.09], hands: [-0.55, 1.3] },
    // Elbows drive back, squeezing the shoulder blades.
    { t: 0.45, lean: [4, 0], hands: [-0.2, 1.22] },
    { t: 0.55, lean: [4, 0], hands: [-0.2, 1.22] },
  ],
}
