import { CARRY_CAMERA, carried, carryChecks } from '../carries'
import { heldDumbbell } from '../overhead'

// One dumbbell in the near hand. The shoulders stay level, as if it weighed nothing, and the free arm swings.
export const scene = carried({
  shows: 'left',
  hands: { L: [0, 0.29, -0.51] },
  elbows: { L: [1, -0.4, 0] },
  gear: (body) => heldDumbbell(CARRY_CAMERA, body, 'L', [1, 0, 0]),
})

export const checks = carryChecks([{ hand: 'L', what: 'dumbbellL' }])
