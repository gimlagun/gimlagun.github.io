import { useEffect, useMemo, useState } from 'react'
import {
  findExerciseAnimation,
  skeletonAt,
  type ExerciseAnimation,
  type SideSkeleton,
  type Skeleton,
  type Vec2,
} from '../lib/exerciseAnimation'

const FRAMES_PER_SECOND = 24
const PADDING = 0.12

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return reduced
}

function loopTime(animation: ExerciseAnimation, elapsedMs: number): number {
  const duration = (animation.frames / FRAMES_PER_SECOND) * 1000
  const frame = Math.floor(((elapsedMs % duration) / duration) * animation.frames)
  return frame / animation.frames
}

function boundsFor(animation: ExerciseAnimation): [number, number, number, number] {
  const points: Vec2[] = []
  for (let step = 0; step < 8; step += 1) {
    const skeleton = skeletonAt(animation, step / 8)
    points.push(skeleton.hip, skeleton.spine, skeleton.shoulder, skeleton.head)
    if (skeleton.bar) {
      points.push(
        [skeleton.bar[0], skeleton.bar[1] + 0.24],
        [skeleton.bar[0], skeleton.bar[1] - 0.24],
      )
    }
    for (const side of [skeleton.sides.L, skeleton.sides.R]) {
      points.push(side.elbow, side.wrist, side.knee, side.ankle, side.footTip)
    }
  }

  const ys = points.map((point) => point[0])
  const zs = points.map((point) => point[1])
  const minY = Math.min(...ys) - PADDING
  const maxY = Math.max(...ys) + PADDING
  const minZ = Math.min(0, Math.min(...zs)) - 0.05
  const maxZ = Math.max(...zs) + PADDING
  const width = Math.max(maxY - minY, 0.6)
  const height = Math.max(maxZ - minZ, 0.8)
  return [minY, -maxZ, width, height]
}

function Segment({
  from,
  to,
  width,
  color,
  opacity,
}: {
  from: Vec2
  to: Vec2
  width: number
  color: string
  opacity?: number
}) {
  return (
    <line
      x1={from[0]}
      y1={-from[1]}
      x2={to[0]}
      y2={-to[1]}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={opacity}
    />
  )
}

function Joint({
  at,
  radius,
  color,
  opacity,
}: {
  at: Vec2
  radius: number
  color: string
  opacity?: number
}) {
  return <circle cx={at[0]} cy={-at[1]} r={radius} fill={color} opacity={opacity} />
}

/** Stylized kettlebell: handle from the gripping hand up to the ball. */
function Kettlebell({ at }: { at: Vec2 }) {
  const ball: Vec2 = [at[0], at[1] + 0.17]
  return (
    <g data-part="kettlebell">
      <line
        x1={at[0]}
        y1={-at[1]}
        x2={ball[0]}
        y2={-ball[1]}
        stroke={JOINT}
        strokeWidth={0.035}
        strokeLinecap="round"
      />
      <circle cx={ball[0]} cy={-ball[1]} r={0.065} fill={JOINT} />
      <circle cx={ball[0]} cy={-ball[1]} r={0.028} fill="var(--accent-soft)" opacity={0.7} />
    </g>
  )
}

const BODY = 'var(--accent)'
const JOINT = 'var(--ink)'

function Side({
  skeleton,
  side,
  opacity,
}: {
  skeleton: Skeleton
  side: SideSkeleton
  opacity?: number
}) {
  return (
    <g opacity={opacity}>
      <Segment from={skeleton.shoulder} to={side.elbow} width={0.075} color={BODY} />
      <Segment from={side.elbow} to={side.wrist} width={0.06} color={BODY} />
      <Segment from={skeleton.hip} to={side.knee} width={0.11} color={BODY} />
      <Segment from={side.knee} to={side.ankle} width={0.09} color={BODY} />
      <Segment from={side.ankle} to={side.footTip} width={0.06} color={BODY} />
      <Joint at={side.elbow} radius={0.04} color={JOINT} />
      <Joint at={side.knee} radius={0.045} color={JOINT} />
      <Joint at={side.ankle} radius={0.035} color={JOINT} />
    </g>
  )
}

export function ExerciseFigure({
  catalogId,
  label,
  time,
  className = 'h-40 w-full',
}: {
  catalogId: string
  /** Accessible name, usually the exercise name. */
  label: string
  /** Static loop time in [0, 1]. When omitted the figure animates. */
  time?: number
  className?: string
}) {
  const animation = findExerciseAnimation(catalogId)
  const reduced = usePrefersReducedMotion()
  const [clock, setClock] = useState(0)

  useEffect(() => {
    if (!animation || time !== undefined || reduced) {
      return
    }

    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      setClock(loopTime(animation, now - start))
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [animation, time, reduced])

  const viewBox = useMemo(() => (animation ? boundsFor(animation) : null), [animation])

  if (!animation || !viewBox) {
    return null
  }

  const t = time ?? (reduced ? 0 : clock)
  const skeleton = skeletonAt(animation, t)

  return (
    <svg
      viewBox={viewBox.join(' ')}
      className={className}
      role="img"
      aria-label={label}
      preserveAspectRatio="xMidYMid meet"
    >
      <line
        x1={viewBox[0]}
        y1={0}
        x2={viewBox[0] + viewBox[2]}
        y2={0}
        stroke="var(--line)"
        strokeWidth={0.015}
      />
      <Side skeleton={skeleton} side={skeleton.sides.R} opacity={0.3} />
      <Segment from={skeleton.hip} to={skeleton.spine} width={0.13} color={BODY} />
      <Segment from={skeleton.spine} to={skeleton.shoulder} width={0.13} color={BODY} />
      <circle cx={skeleton.head[0]} cy={-skeleton.head[1]} r={0.1} fill={BODY} />
      <Joint at={skeleton.shoulder} radius={0.05} color={JOINT} />
      <Joint at={skeleton.hip} radius={0.055} color={JOINT} />
      {skeleton.bar ? (
        <g>
          <rect
            x={skeleton.bar[0] - 0.03}
            y={-skeleton.bar[1] - 0.225}
            width={0.06}
            height={0.45}
            rx={0.03}
            fill={JOINT}
          />
          <circle cx={skeleton.bar[0]} cy={-skeleton.bar[1]} r={0.045} fill="var(--accent-soft)" />
        </g>
      ) : null}
      <Side skeleton={skeleton} side={skeleton.sides.L} />
      {animation.load === 'kettlebell' ? <Kettlebell at={skeleton.sides.R.wrist} /> : null}
    </svg>
  )
}
