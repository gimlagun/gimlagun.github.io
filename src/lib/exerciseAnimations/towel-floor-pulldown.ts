import type { ExerciseAnimation } from '../exerciseAnimation'

export const towelFloorPulldown: ExerciseAnimation = {
  catalogId: 'towel-floor-pulldown',
  frames: 72,
  keys: [
    {
      // Face down, legs flat on the floor, arms stretched ahead on the towel.
      // The hands stay planted while the whole body glides over them.
      t: 0.0,
      hip: [0.43, 0.16],
      lean: [88, 0],
      hands: [-0.55, 0.06],
      wrist: 0,
      armBend: -1,
      feet: [1.25, 0.09],
      foot: 180,
    },
    // Elbows pulled in beside the ribs, the hands under the shoulders.
    { t: 0.45, hip: [0.0, 0.16], feet: [0.82, 0.09] },
    { t: 0.55 },
  ],
}
