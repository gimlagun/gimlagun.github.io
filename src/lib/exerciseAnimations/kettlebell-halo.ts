import type { ExerciseAnimation } from '../exerciseAnimation'

export const kettlebellHalo: ExerciseAnimation = {
  catalogId: 'kettlebell-halo',
  frames: 192,
  load: 'kettlebell',
  loadSide: 'L',
  loadUpright: true,
  // Both hands hold the one bell. From the side the circle reads as chest, past the
  // head, behind the neck and back round.
  keys: [
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.2, 1.26] },
    { t: 0.25, hands: [-0.12, 1.66] },
    { t: 0.45, hands: [0.14, 1.56] },
    { t: 0.55 },
    { t: 0.75, hands: [-0.12, 1.66] },
  ],
}
