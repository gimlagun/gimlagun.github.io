import type { ExerciseAnimation } from '../exerciseAnimation'

export const dumbbellRomanianDeadlift: ExerciseAnimation = {
  catalogId: 'dumbbell-romanian-deadlift',
  frames: 72,
  load: 'dumbbell-end',
  keys: [
    // Standing tall, dumbbells resting on the front of the thighs. The arms are
    // driven by angle so they stay straight through the whole hinge.
    { t: 0.0, hip: [0, 0.92], lean: [2, 0], feet: [0, 0.09], armAngle: -7, elbowAngle: -4 },
    // Hips back with soft knees, weights down the legs to knee height.
    { t: 0.45, hip: [0.22, 0.86], lean: [55, 15], armAngle: 12 },
    { t: 0.55, hip: [0.22, 0.86], lean: [55, 15], armAngle: 12 },
  ],
}
