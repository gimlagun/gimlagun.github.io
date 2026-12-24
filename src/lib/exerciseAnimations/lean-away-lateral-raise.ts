import type { ExerciseAnimation } from '../exerciseAnimation'

export const leanAwayLateralRaise: ExerciseAnimation = {
  catalogId: 'lean-away-lateral-raise',
  frames: 60,
  view: 'front',
  load: 'dumbbell-end',
  loadSide: 'L',
  // The post the free hand holds.
  props: [{ kind: 'wall', at: [-0.7, 0] }],
  keys: [
    {
      // Straight legs from feet near the post, the whole body tilted away from it, the
      // supporting arm straight and the dumbbell hanging clear of the thigh.
      t: 0.0,
      hip: [0, 0.88],
      hipSide: -0.08,
      lean: [0, 0],
      leanSide: -14,
      frontFeet: { L: [-0.224, 0.09], R: [-0.444, 0.09] },
      armAngle: 0,
      elbowAngle: 0,
      armAbduct: { L: 4, R: 86 },
    },
    // The working arm sweeps out to just above shoulder height.
    { t: 0.45, armAbduct: { L: 96, R: 86 } },
    { t: 0.55, armAbduct: { L: 96, R: 86 } },
  ],
}
