import { CARRY_CAMERA, carried, carryChecks } from '../carries'
import { heldDumbbell, pressing } from '../overhead'

// Both arms locked, with the hands above the shoulders the palms facing each other and the ribs down.
export const scene = carried({
  ...pressing([0, 0.21, 0.535], [0.3, 1, -0.4]),
  gear: (body) =>
    (['L', 'R'] as const).flatMap((k) => heldDumbbell(CARRY_CAMERA, body, k, [1, 0, 0])),
})

export const checks = carryChecks([
  { hand: 'L', what: 'dumbbellL' },
  { hand: 'R', what: 'dumbbellR' },
])
