import { CARRY_CAMERA, carried, carryChecks } from '../carries'
import { heldDumbbell } from '../overhead'
import { atSides } from '../poses'

// A dumbbell in each hand, hanging still beside the thighs while the legs take short steps.
export const scene = carried({
  ...atSides(0, 0.29),
  gear: (body) =>
    (['L', 'R'] as const).flatMap((k) => heldDumbbell(CARRY_CAMERA, body, k, [1, 0, 0])),
})

export const checks = carryChecks([
  { hand: 'L', what: 'dumbbellL' },
  { hand: 'R', what: 'dumbbellR' },
])
