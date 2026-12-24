import type { ExerciseAnimation } from '../exerciseAnimation'

export const rearDeltMachine: ExerciseAnimation = {
  catalogId: 'rear-delt-machine',
  frames: 60,
  view: 'front',
  limbsInFront: true,
  hand: 'fist',
  props: [{ kind: 'pecDeck', seat: 0.45, chestPad: true }],
  keys: [
    {
      // Chest to the pad, arms reaching forward at shoulder height. With the
      // arms abducted 90 degrees, armAngle swings them in the horizontal plane.
      t: 0.0,
      hip: [0, 0.52],
      feet: [-0.4, 0.09],
      armAbduct: 90,
      armAngle: -78,
      elbowAngle: -20,
    },
    // Arms sweep wide, in line with the shoulders.
    { t: 0.45, armAngle: 0, elbowAngle: -10 },
    { t: 0.6, armAngle: 0, elbowAngle: -10 },
  ],
}
