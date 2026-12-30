import { useEffect, useMemo, useRef } from 'react'
import { useFigurePose } from '@/hooks/useLoopTime'
import { draw, projector, type Shape } from '@/lib/character/draw'
import type { Performance } from '@/lib/character/performance'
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

const SIDE_FADE_MS = 300

/** An exercise performed by the coloured character, seen from the scene's own camera. */
export function CharacterFigure({
  scene,
  animation,
  label,
  time,
  performance,
  className,
}: {
  scene: CharacterScene
  /** The movement data of the same exercise, which sets the length of the loop. */
  animation: ExerciseAnimation
  label: string
  /** Static loop time in [0, 1]. When omitted the figure animates. */
  time?: number
  /** The set to perform. When omitted the figure loops. */
  performance?: Performance
  className?: string
}) {
  const { t, flipped } = useFigurePose(scene, animation.frames, { fixed: time, performance })
  const shapesAt = useMemo(() => frameCache(scene), [scene])
  const viewBox = useMemo(() => sceneBox(scene), [scene])
  const floor = useMemo(() => projector(scene.camera).to([0, 0, 0]), [scene])
  // The shadow stays whole when the figure is near an edge of the picture.
  const shadow = Math.min(0.6, floor.x - viewBox[0], viewBox[0] + viewBox[2] - floor.x)

  // The other side is the mirror image. It fades in, so that the change is seen and does not jump.
  const picture = useRef<SVGGElement>(null)
  const shown = useRef(flipped)
  useEffect(() => {
    if (shown.current !== flipped) {
      shown.current = flipped
      picture.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], SIDE_FADE_MS)
    }
  }, [flipped])

  return (
    <svg
      viewBox={viewBox.join(' ')}
      className={className}
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
      data-figure="character"
      data-flipped={flipped || undefined}
    >
      <g
        ref={picture}
        transform={flipped ? `translate(${2 * viewBox[0] + viewBox[2]} 0) scale(-1 1)` : undefined}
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
      </g>
    </svg>
  )
}
