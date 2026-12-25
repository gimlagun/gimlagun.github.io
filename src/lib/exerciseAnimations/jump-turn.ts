import type { ExerciseAnimation } from '../exerciseAnimation'

// Jump, turn half a circle in the air and land facing the other way, then back.
// The legs are straight while the figure turns round, so the knees never flip.
export const jumpTurn: ExerciseAnimation = {
  catalogId: 'jump-turn',
  frames: 132,
  keys: [
    // Loaded, facing -x.
    {
      t: 0.0,
      hip: [0.16, 0.58],
      lean: [26, 8],
      feet: [0, 0.09],
      foot: 0,
      legBend: -1,
      armAngle: 50,
      elbowAngle: -20,
    },
    { t: 0.07, hip: [-0.02, 1.0], lean: [4, 0], feet: [0, 0.18], foot: 50, armAngle: -60 },
    { t: 0.12, hip: [0, 1.2], lean: [0, 0], feet: [0, 0.372], foot: 70, armAngle: -20 },
    // Facing +x before coming down.
    { t: 0.18, foot: 110, legBend: 1, armAngle: 20, elbowAngle: 20 },
    { t: 0.22, hip: [0.02, 1.0], lean: [-4, 0], feet: [0, 0.18], foot: 130 },
    // Land softly on both feet, hold and stand.
    {
      t: 0.28,
      hip: [-0.16, 0.58],
      lean: [-26, -8],
      feet: [0, 0.09],
      foot: 180,
      armAngle: 40,
    },
    { t: 0.36 },
    { t: 0.44, hip: [0, 0.92], lean: [0, 0], armAngle: 0 },
    // The same, back to the start.
    { t: 0.5, hip: [-0.16, 0.58], lean: [-26, -8], armAngle: -50 },
    { t: 0.57, hip: [0.02, 1.0], lean: [-4, 0], feet: [0, 0.18], foot: 130, armAngle: 60 },
    { t: 0.62, hip: [0, 1.2], lean: [0, 0], feet: [0, 0.372], foot: 110, armAngle: 20 },
    { t: 0.68, foot: 70, legBend: -1, armAngle: -20, elbowAngle: -20 },
    { t: 0.72, hip: [-0.02, 1.0], lean: [4, 0], feet: [0, 0.18], foot: 50 },
    { t: 0.78, hip: [0.16, 0.58], lean: [26, 8], feet: [0, 0.09], foot: 0, armAngle: -40 },
    { t: 0.86 },
    { t: 0.94, hip: [0, 0.92], lean: [0, 0], armAngle: 0 },
  ],
}
