import type { ExerciseAnimation } from '../exerciseAnimation'

// The box top is at 0.3, so an ankle standing on it sits at 0.39.
export const depthDrop: ExerciseAnimation = {
  catalogId: 'depth-drop',
  frames: 240,
  props: [{ kind: 'box', at: [0.45, 0], height: 0.3 }],
  keys: [
    {
      t: 0,
      hip: [0.38, 1.22],
      lean: [0, 0],
      feet: [0.38, 0.39],
      foot: 0,
      armAngle: 0,
      elbowAngle: -10,
    },
    // Step off, one foot out in front.
    { t: 0.1, hip: [0.26, 1.19], lean: [3, 0], feet: { L: [0.04, 0.42], R: [0.38, 0.39] } },
    // Land on both feet, sink a little and hold it.
    { t: 0.15, hip: [-0.02, 0.86], lean: [12, 4], feet: [-0.08, 0.12], foot: 12, armAngle: 15 },
    { t: 0.2, hip: [0.02, 0.62], lean: [20, 8], feet: [-0.09, 0.09], foot: 0, armAngle: -35 },
    { t: 0.45, hip: [0.02, 0.62] },
    { t: 0.52, hip: [-0.09, 0.92], lean: [0, 0], armAngle: 0 },
    // Back up onto the box, one foot at a time.
    {
      t: 0.66,
      hip: [0.0, 0.9],
      lean: [10, 2],
      feet: { L: [-0.09, 0.09], R: [0.26, 0.46] },
      foot: { L: 0, R: 25 },
    },
    {
      t: 0.72,
      hip: [0.14, 0.92],
      lean: [16, 2],
      feet: { L: [-0.09, 0.09], R: [0.38, 0.39] },
      foot: 0,
    },
    { t: 0.85, hip: [0.32, 1.16], lean: [8, 2], feet: { L: [0.16, 0.52], R: [0.38, 0.39] } },
    { t: 0.95, hip: [0.38, 1.22], lean: [0, 0], feet: [0.38, 0.39] },
  ],
}
