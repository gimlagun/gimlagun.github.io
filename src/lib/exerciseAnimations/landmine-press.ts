import type { ExerciseAnimation } from '../exerciseAnimation'

export const landminePress: ExerciseAnimation = {
  catalogId: 'landmine-press',
  frames: 60,
  props: [{ kind: 'anchoredBar', at: [-1.6, 0.03], gripEnd: true }],
  keys: [
    {
      // Split stance facing the anchor, bar end at the near shoulder, other arm relaxed.
      t: 0.0,
      hip: [0, 0.88],
      lean: [8, 3],
      feet: { L: [0.25, 0.09], R: [-0.25, 0.09] },
      hands: { L: [-0.2, 1.3], R: [-0.1, 0.84] },
    },
    // Pressed up and forward along the arc of the bar.
    { t: 0.5, hands: { L: [-0.54, 1.595], R: [-0.1, 0.84] } },
    { t: 0.6, hands: { L: [-0.54, 1.595], R: [-0.1, 0.84] } },
  ],
}
