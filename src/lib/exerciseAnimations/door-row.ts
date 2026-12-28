import type { ExerciseAnimation } from '../exerciseAnimation'

export const doorRow: ExerciseAnimation = {
  catalogId: 'door-row',
  frames: 60,
  props: [{ kind: 'bandAnchor', at: [-0.62, 2.02], to: 'hands' }],
  keys: [
    // Leaning back on long arms, one line from the feet to the head.
    { t: 0.0, hip: [0.5, 0.75], lean: [-37, 0], feet: [0, 0.09], hands: [0.33, 1.27] },
    // The chest comes toward the door as the elbows go back.
    { t: 0.45, hip: [0.2, 0.89], lean: [-14, 0], hands: [0.09, 1.21] },
    { t: 0.55, hip: [0.2, 0.89], lean: [-14, 0], hands: [0.09, 1.21] },
  ],
}
