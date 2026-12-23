import type { ExerciseAnimation } from '../exerciseAnimation'

export const pecDeck: ExerciseAnimation = {
  catalogId: 'pec-deck',
  frames: 60,
  view: 'front',
  limbsInFront: true,
  hand: 'fist',
  props: [{ kind: 'bench', at: [0, 0.45], length: 0.3 }],
  keys: [
    {
      // Seated, arms open wide at chest height with soft elbows. With the arms
      // abducted 90 degrees, armAngle swings them in the horizontal plane.
      t: 0.0,
      hip: [0, 0.52],
      feet: [-0.4, 0.09],
      armAbduct: 90,
      armAngle: 0,
      elbowAngle: -15,
    },
    // Arms sweep forward until the hands meet in front of the chest.
    { t: 0.45, armAngle: -80, elbowAngle: -70 },
    { t: 0.6, armAngle: -80, elbowAngle: -70 },
  ],
}
