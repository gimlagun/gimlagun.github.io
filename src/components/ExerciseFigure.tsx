import type { Performance } from '@/lib/character/performance'
import { findCharacterScene } from '@/lib/character/scenes'
import { findExerciseAnimation } from '@/lib/exerciseAnimation'
import { CharacterFigure } from './CharacterFigure'

/** The moving picture of a catalog exercise, or nothing when it has none. */
export function ExerciseFigure({
  className = 'h-40 w-full',
  still = false,
  ...props
}: {
  catalogId: string
  /** Accessible name, usually the exercise name. */
  label: string
  /** Static loop time in [0, 1]. When omitted the figure animates. */
  time?: number
  /** Draws the pose the exercise is known by, without animating. */
  still?: boolean
  /** The set to perform. Without it, or when the scene cannot, the figure loops. */
  performance?: Performance
  className?: string
}) {
  const animation = findExerciseAnimation(props.catalogId)
  const scene = findCharacterScene(props.catalogId)
  if (!animation || !scene) {
    return null
  }

  return (
    <CharacterFigure
      key={props.catalogId}
      {...props}
      time={still ? scene.still : props.time}
      scene={scene}
      animation={animation}
      className={className}
    />
  )
}
