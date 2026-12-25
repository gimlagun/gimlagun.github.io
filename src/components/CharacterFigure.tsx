import { useMemo } from 'react'
import { useLoopTime } from '@/hooks/useLoopTime'
import { draw, projector, type Shape } from '@/lib/character/draw'
import type { CharacterScene } from '@/lib/character/scene'
import { sceneBox } from '@/lib/character/scenes'
import type { ExerciseAnimation } from '@/lib/exerciseAnimation'

/** Works out every frame of a loop once, the first time it is shown. */
function frameCache({ body, camera }: CharacterScene) {
  const frames = new Map<number, Shape[]>()
  return (t: number): Shape[] => {
    let shapes = frames.get(t)
    if (!shapes) {
      shapes = draw(body(t), camera)
      frames.set(t, shapes)
    }
    return shapes
  }
}

/** An exercise performed by the coloured character, seen from the scene's own camera. */
export function CharacterFigure({
  scene,
  animation,
  label,
  time,
  className,
}: {
  scene: CharacterScene
  /** The mannequin's animation of the same exercise, which sets the length of the loop. */
  animation: ExerciseAnimation
  label: string
  /** Static loop time in [0, 1]. When omitted the figure animates. */
  time?: number
  className?: string
}) {
  const t = useLoopTime(animation.frames, time, scene.still)
  const shapesAt = useMemo(() => frameCache(scene), [scene])
  const viewBox = useMemo(() => sceneBox(scene), [scene])
  const floor = useMemo(() => projector(scene.camera).to([0, 0, 0]), [scene])
  // The shadow stays whole when the figure is near an edge of the picture.
  const shadow = Math.min(0.6, floor.x - viewBox[0], viewBox[0] + viewBox[2] - floor.x)

  return (
    <svg
      viewBox={viewBox.join(' ')}
      className={className}
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
      data-figure="character"
    >
      <ellipse cx={floor.x} cy={floor.y} rx={shadow} ry={0.08} fill="var(--figure-ground)" />
      {scene.wall === undefined ? null : (
        <rect
          data-part="wall"
          x={scene.wall - 0.05}
          y={viewBox[1]}
          width={0.05}
          height={-viewBox[1]}
          fill="var(--figure-ground)"
        />
      )}
      {shapesAt(t).map(({ id, d, fill, stroke }) => (
        <path
          key={id}
          data-part={id}
          d={d}
          fill={fill}
          stroke={stroke ? fill : undefined}
          strokeWidth={stroke}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}
