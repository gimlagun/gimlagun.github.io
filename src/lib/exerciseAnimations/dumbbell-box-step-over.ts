import type { ExerciseAnimation } from '../exerciseAnimation'

// The box top is at 0.3, so an ankle standing on it sits at 0.39. The side view walks over the box
// and back; the character goes sideways, as the text says.
export const dumbbellBoxStepOver: ExerciseAnimation = {
  catalogId: 'dumbbell-box-step-over',
  frames: 192,
  load: 'dumbbell-end',
  props: [{ kind: 'box', at: [0, 0], height: 0.3 }],
  keys: [
    { t: 0, hip: [0.45, 0.92], lean: [0, 0], feet: [0.45, 0.09], armAngle: 0, elbowAngle: -6 },
    { t: 0.12, hip: [0.3, 0.95], lean: [12, 2], feet: { L: [0.02, 0.39], R: [0.45, 0.09] } },
    { t: 0.24, hip: [0, 1.2], lean: [2, 0], feet: [0, 0.39] },
    { t: 0.36, hip: [-0.25, 0.95], lean: [8, 2], feet: { L: [-0.45, 0.09], R: [0, 0.39] } },
    { t: 0.48, hip: [-0.45, 0.92], lean: [0, 0], feet: [-0.45, 0.09] },
    { t: 0.62, hip: [-0.3, 0.95], lean: [-4, 0], feet: { L: [-0.45, 0.09], R: [-0.02, 0.39] } },
    { t: 0.74, hip: [0, 1.2], lean: [2, 0], feet: [0, 0.39] },
    { t: 0.86, hip: [0.25, 0.95], lean: [2, 0], feet: { L: [0, 0.39], R: [0.45, 0.09] } },
  ],
}
