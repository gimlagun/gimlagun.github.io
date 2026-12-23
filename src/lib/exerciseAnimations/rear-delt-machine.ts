import type { ExerciseAnimation } from '../exerciseAnimation'

export const rearDeltMachine: ExerciseAnimation = {
  catalogId: 'rear-delt-machine',
  frames: 48,
  view: 'front',
  keys: [
    // Chest to the pad, arms reaching forward at shoulder height.
    { t: 0.0, hip: [0, 0.92], lean: [0, 0], feet: [0, 0.09], hands: [-0.3, 1.3], armAbduct: 15 },
    // Arms sweep wide and back at shoulder height.
    { t: 0.45, hands: [0.05, 1.3], armAbduct: 85 },
    { t: 0.55, hands: [0.05, 1.3], armAbduct: 85 },
  ],
}
