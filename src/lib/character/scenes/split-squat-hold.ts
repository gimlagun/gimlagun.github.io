import { stoppedAt } from '../stretches'
import { checks, scene as splitSquat } from './split-squat'

// The split squat, stopped at the bottom with the back knee off the floor.
export const scene = stoppedAt(splitSquat, 0.47, 0.12)

export { checks }
