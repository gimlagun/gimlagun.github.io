import type { ExerciseAnimation } from '@/lib/exerciseAnimation'
import { pieces } from '../equipment'

/** What the conversion would leave out of the picture. The one definition of it: the tests, the
 * coverage report and the conversion itself all follow `pieces`. */
export function lostInConversion(animation: ExerciseAnimation): string[] {
  const { view = 'side' } = animation
  if (view === 'top') return ['top view: author it']
  return pieces(animation, view)
    .filter(({ draw }) => !draw)
    .map(({ name }) => name)
}

/** Whether the mannequin shows any equipment. */
export const usesEquipment = (animation: ExerciseAnimation) => pieces(animation, 'side').length > 0
