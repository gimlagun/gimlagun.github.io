import type { ExerciseAnimation } from '../exerciseAnimation'

export const landminePress: ExerciseAnimation = {
  catalogId: 'landmine-press',
  frames: 60,
  keys: [
    {
      // Split stance, bar end at the shoulder.
      t: 0.0,
      hip: [0, 0.9],
      lean: [8, 3],
      feet: { L: [0.3, 0.09], R: [-0.25, 0.09] },
      hands: [0.2, 1.38],
      bar: [0.18, 1.38],
      armBend: -1,
    },
    // Pressed up and forward along the arc of the bar.
    { t: 0.5, hands: [0.45, 1.8], bar: [0.45, 1.8], lean: [0, 0] },
    { t: 0.6, hands: [0.45, 1.8], bar: [0.45, 1.8], lean: [0, 0] },
  ],
}
