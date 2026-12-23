import { useEffect, useMemo, useState } from 'react'
import {
  findExerciseAnimation,
  frontSkeletonAt,
  skeletonAt,
  type ExerciseAnimation,
  type ExerciseProp,
  type FrontSkeleton,
  type SideSkeleton,
  type Skeleton,
  type Vec2,
} from '@/lib/exerciseAnimation'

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
  if (animation.view === 'front') {
    return frontBoundsFor(animation)
  }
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
      points.push(...loadPoints(animation.load, side))
    }
    for (const prop of animation.props ?? []) {
      points.push(...propPoints(prop, skeleton))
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

/** Where a drawn weight reaches past the wrist, so the viewBox can contain it. */
function loadPoints(load: ExerciseAnimation['load'], side: SideSkeleton): Vec2[] {
  if (!load) {
    return []
  }
  const dx = side.wrist[0] - side.elbow[0]
  const dz = side.wrist[1] - side.elbow[1]
  const length = Math.hypot(dx, dz) || 1
  const along: Vec2 = [dx / length, dz / length]
  const across: Vec2 = [-along[1], along[0]]
  if (load === 'kettlebell') {
    return [[side.wrist[0] + along[0] * 0.24, side.wrist[1] + along[1] * 0.24]]
  }
  return [
    [side.wrist[0] + across[0] * 0.1, side.wrist[1] + across[1] * 0.1],
    [side.wrist[0] - across[0] * 0.1, side.wrist[1] - across[1] * 0.1],
  ]
}

/** Extreme points of a prop, so the viewBox contains it. */
function propPoints(prop: ExerciseProp, skeleton: Skeleton): Vec2[] {
  switch (prop.kind) {
    case 'pullupBar':
      return []
    case 'parallelBars':
      return [
        [skeleton.sides.R.wrist[0] - 0.3, 0],
        [skeleton.sides.R.wrist[0] + 0.3, 0],
      ]
    case 'wall':
      return [prop.at]
    case 'bench': {
      const angle = ((prop.angle ?? 0) * Math.PI) / 180
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const [x, y] = prop.at
      const corners: Vec2[] = []
      for (const dx of [-0.62, 0.3]) {
        for (const dy of [0, -0.1]) {
          corners.push([x + dx * cos + dy * sin, y - dx * sin + dy * cos])
        }
      }
      return corners
    }
    case 'box': {
      const half = (prop.width ?? 0.5) / 2
      return [
        [prop.at[0] - half, prop.at[1]],
        [prop.at[0] + half, prop.at[1] + prop.height],
      ]
    }
    case 'rope':
      return [[skeleton.sides.R.wrist[0], 0]]
    case 'ball':
      return [[skeleton.sides.R.wrist[0], skeleton.sides.R.wrist[1] + 0.13]]
    case 'barEnd':
      return [skeleton.sides.R.wrist]
  }
}

function frontBoundsFor(animation: ExerciseAnimation): [number, number, number, number] {
  const points: Vec2[] = []
  for (let step = 0; step < 8; step += 1) {
    const skeleton = frontSkeletonAt(animation, step / 8)
    points.push(skeleton.hip, skeleton.shoulder, skeleton.head)
    for (const side of [skeleton.sides.L, skeleton.sides.R]) {
      points.push(side.elbow, side.wrist, side.knee, side.ankle)
    }
  }

  const xs = points.map((point) => point[0])
  const zs = points.map((point) => point[1])
  const minX = Math.min(...xs) - PADDING
  const maxX = Math.max(...xs) + PADDING
  const minZ = Math.min(0, Math.min(...zs)) - 0.05
  const maxZ = Math.max(...zs) + PADDING
  const width = Math.max(maxX - minX, 0.6)
  const height = Math.max(maxZ - minZ, 0.8)
  return [minX, -maxZ, width, height]
}

/** Tapered capsule between two joints, filled as one path. */
function Limb({
  from,
  to,
  fromWidth,
  toWidth,
  color,
  opacity,
}: {
  from: Vec2
  to: Vec2
  fromWidth: number
  toWidth: number
  color: string
  opacity?: number
}) {
  const a: Vec2 = [from[0], -from[1]]
  const b: Vec2 = [to[0], -to[1]]
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const length = Math.hypot(dx, dy) || 1
  const nx = -dy / length
  const ny = dx / length
  const ra = fromWidth / 2
  const rb = toWidth / 2
  const path = [
    `M ${a[0] + nx * ra} ${a[1] + ny * ra}`,
    `L ${b[0] + nx * rb} ${b[1] + ny * rb}`,
    `A ${rb} ${rb} 0 0 0 ${b[0] - nx * rb} ${b[1] - ny * rb}`,
    `L ${a[0] - nx * ra} ${a[1] - ny * ra}`,
    `A ${ra} ${ra} 0 0 0 ${a[0] + nx * ra} ${a[1] + ny * ra}`,
    'Z',
  ].join(' ')
  return <path d={path} fill={color} opacity={opacity} />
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

/** Stylized kettlebell: handle from the gripping hand out to the ball.
 * Drawn hanging below the hand, then rotated to stay in line with the forearm. */
function Kettlebell({ at, angle }: { at: Vec2; angle: number }) {
  const x = at[0]
  const y = -at[1]
  const ballY = y + 0.17
  return (
    <g data-part="kettlebell" transform={`rotate(${angle} ${x} ${y})`}>
      <line
        x1={x}
        y1={y}
        x2={x}
        y2={ballY}
        stroke={JOINT}
        strokeWidth={0.035}
        strokeLinecap="round"
      />
      <circle cx={x} cy={ballY} r={0.065} fill={JOINT} />
      <circle cx={x} cy={ballY} r={0.028} fill="var(--accent-soft)" opacity={0.7} />
    </g>
  )
}

/** Dumbbell seen along its axis grip: handle plus a weight at each end.
 * Rotated to stay perpendicular to the forearm. */
function Dumbbell({ at, angle }: { at: Vec2; angle: number }) {
  const x = at[0]
  const y = -at[1]
  return (
    <g data-part="dumbbell" transform={`rotate(${angle} ${x} ${y})`}>
      <line
        x1={x - 0.075}
        y1={y}
        x2={x + 0.075}
        y2={y}
        stroke={JOINT}
        strokeWidth={0.022}
        strokeLinecap="round"
      />
      {[-1, 1].map((side) => (
        <g key={side}>
          <rect
            x={x + side * 0.075 - 0.022}
            y={y - 0.045}
            width={0.044}
            height={0.09}
            rx={0.02}
            fill={JOINT}
          />
          <circle cx={x + side * 0.075} cy={y} r={0.012} fill="var(--accent-soft)" opacity={0.8} />
        </g>
      ))}
    </g>
  )
}

/** Dumbbell seen end-on (lateral grip): just the weight face. */
function DumbbellEnd({ at }: { at: Vec2 }) {
  return (
    <g data-part="dumbbell">
      <circle cx={at[0]} cy={-at[1]} r={0.05} fill={JOINT} />
      <circle cx={at[0]} cy={-at[1]} r={0.02} fill="var(--accent-soft)" opacity={0.8} />
    </g>
  )
}

/** Barbell seen end-on from the side: plate discs and the shaft end. */
function Barbell({ at }: { at: Vec2 }) {
  const x = at[0]
  const y = -at[1]
  return (
    <g data-part="barbell">
      <circle cx={x} cy={y} r={0.21} fill={JOINT} />
      <circle cx={x} cy={y} r={0.155} fill="var(--surface)" opacity={0.28} />
      <circle cx={x} cy={y} r={0.05} fill="var(--accent-soft)" />
      <circle cx={x} cy={y} r={0.018} fill={JOINT} opacity={0.6} />
    </g>
  )
}

/** Wall-mounted pull-up bar: wall, bracket and the bar end at the grip. */
function PullupBar({ at, viewBox }: { at: Vec2; viewBox: [number, number, number, number] }) {
  const gripX = at[0]
  const gripY = -at[1]
  const wallX = viewBox[0] + viewBox[2] - 0.02
  return (
    <g data-part="pullup-bar">
      <line x1={wallX} y1={0} x2={wallX} y2={viewBox[1]} stroke="var(--line)" strokeWidth={0.03} />
      <line
        x1={gripX}
        y1={gripY}
        x2={wallX}
        y2={gripY}
        stroke={JOINT}
        strokeWidth={0.03}
        strokeLinecap="round"
      />
      <line
        x1={wallX - 0.06}
        y1={gripY - 0.09}
        x2={wallX - 0.06}
        y2={gripY + 0.09}
        stroke={JOINT}
        strokeWidth={0.035}
        strokeLinecap="round"
      />
      <circle cx={gripX} cy={gripY} r={0.045} fill={JOINT} />
      <circle cx={gripX} cy={gripY} r={0.018} fill="var(--surface)" opacity={0.45} />
    </g>
  )
}

/** Parallel bars for dips: the gripped bar on two posts, seen from the side. */
function ParallelBars({ at }: { at: Vec2 }) {
  const gripX = at[0]
  const gripY = -at[1]
  return (
    <g data-part="parallel-bars">
      <line
        x1={gripX - 0.3}
        y1={gripY}
        x2={gripX + 0.3}
        y2={gripY}
        stroke={JOINT}
        strokeWidth={0.035}
        strokeLinecap="round"
      />
      <line
        x1={gripX - 0.24}
        y1={gripY}
        x2={gripX - 0.24}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.03}
      />
      <line
        x1={gripX + 0.24}
        y1={gripY}
        x2={gripX + 0.24}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.03}
      />
    </g>
  )
}

/** Wall behind the body, up to the top of the frame. */
function Wall({ at, viewBox }: { at: Vec2; viewBox: [number, number, number, number] }) {
  return (
    <line
      data-part="wall"
      x1={at[0]}
      y1={-at[1]}
      x2={at[0]}
      y2={viewBox[1]}
      stroke="var(--line)"
      strokeWidth={0.03}
    />
  )
}

/** Bench pad under a lying body, with legs down to the floor. A positive
 * `angle` raises the head end for an incline bench. */
function Bench({ at, angle = 0 }: { at: Vec2; angle?: number }) {
  const [x, top] = at
  const x0 = x - 0.62
  const x1 = x + 0.3
  return (
    <g data-part="bench" transform={`rotate(${angle} ${x} ${-top})`}>
      <rect x={x0} y={-top} width={x1 - x0} height={0.07} rx={0.035} fill={JOINT} opacity={0.9} />
      <line
        x1={x0 + 0.12}
        y1={-top + 0.07}
        x2={x0 + 0.12}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.03}
      />
      <line
        x1={x1 - 0.12}
        y1={-top + 0.07}
        x2={x1 - 0.12}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.03}
      />
    </g>
  )
}

/** Plyometric box standing on the floor, with a lit top edge. */
function Box({ at, height, width = 0.5 }: { at: Vec2; height: number; width?: number }) {
  const x0 = at[0] - width / 2
  return (
    <g data-part="box">
      <rect
        x={x0}
        y={-(at[1] + height)}
        width={width}
        height={height}
        rx={0.02}
        fill={JOINT}
        opacity={0.85}
      />
      <rect
        x={x0 + 0.04}
        y={-(at[1] + height) + 0.03}
        width={width - 0.08}
        height={0.05}
        rx={0.015}
        fill="var(--surface)"
        opacity={0.3}
      />
    </g>
  )
}

/** Jump rope looping from the hands under the feet. */
function Rope({ skeleton }: { skeleton: Skeleton }) {
  const hand = skeleton.sides.R.wrist
  const foot = skeleton.sides.L.footTip
  const lowX = Math.min(hand[0], foot[0]) - 0.06
  const control: Vec2 = [2 * lowX - hand[0], 0.01 - hand[1]]
  return (
    <path
      data-part="jump-rope"
      d={`M ${hand[0]} ${-hand[1]} Q ${control[0]} ${-control[1]} ${hand[0]} ${-hand[1]}`}
      fill="none"
      stroke={JOINT}
      strokeWidth={0.012}
      strokeLinecap="round"
      opacity={0.55}
    />
  )
}

/** Medicine ball held in the hands. */
function Ball({ at }: { at: Vec2 }) {
  return (
    <g data-part="medicine-ball">
      <circle cx={at[0]} cy={-at[1]} r={0.13} fill={JOINT} />
      <circle
        cx={at[0] - 0.04}
        cy={-at[1] - 0.04}
        r={0.035}
        fill="var(--accent-soft)"
        opacity={0.6}
      />
    </g>
  )
}

/** Bar seen end-on: the gripped end of a cable bar. */
function BarEnd({ at }: { at: Vec2 }) {
  return (
    <g data-part="bar-end">
      <circle cx={at[0]} cy={-at[1]} r={0.05} fill={JOINT} />
      <circle cx={at[0]} cy={-at[1]} r={0.018} fill="var(--accent-soft)" opacity={0.8} />
    </g>
  )
}

/** One prop, drawn behind the figure. `first` is the skeleton of frame 0, for
 * props that stay put while the body moves. */
function Prop({
  prop,
  skeleton,
  first,
  viewBox,
}: {
  prop: ExerciseProp
  skeleton: Skeleton
  first: Skeleton
  viewBox: [number, number, number, number]
}) {
  switch (prop.kind) {
    case 'pullupBar':
      return <PullupBar at={first.sides.R.wrist} viewBox={viewBox} />
    case 'parallelBars':
      return <ParallelBars at={first.sides.R.wrist} />
    case 'wall':
      return <Wall at={prop.at} viewBox={viewBox} />
    case 'bench':
      return <Bench at={prop.at} angle={prop.angle} />
    case 'box':
      return <Box at={prop.at} height={prop.height} width={prop.width} />
    case 'rope':
      return <Rope skeleton={skeleton} />
    case 'ball':
      return <Ball at={skeleton.sides.R.wrist} />
    case 'barEnd':
      return <BarEnd at={skeleton.sides.R.wrist} />
  }
}

const BODY = 'var(--accent)'
const JOINT = 'var(--ink)'

/** Screen-space angle of the forearm in degrees: 0 points right, 90 points down. */
function forearmAngle(elbow: Vec2, wrist: Vec2): number {
  const dx = wrist[0] - elbow[0]
  const dy = -(wrist[1] - elbow[1])
  return (Math.atan2(dy, dx) * 180) / Math.PI
}

/** Screen-space angle of the dumbbell axis: perpendicular to the forearm. */
function dumbbellAngle(elbow: Vec2, wrist: Vec2): number {
  return forearmAngle(elbow, wrist) + 90
}

function Side({
  skeleton,
  side,
  opacity,
  load,
  band,
}: {
  skeleton: Skeleton
  side: SideSkeleton
  opacity?: number
  load?: ExerciseAnimation['load']
  band?: boolean
}) {
  return (
    <g opacity={opacity}>
      <Limb from={skeleton.hip} to={side.knee} fromWidth={0.14} toWidth={0.1} color={BODY} />
      <Limb from={side.knee} to={side.ankle} fromWidth={0.1} toWidth={0.055} color={BODY} />
      <Limb from={side.ankle} to={side.footTip} fromWidth={0.06} toWidth={0.04} color={BODY} />
      <Limb
        from={skeleton.shoulder}
        to={side.elbow}
        fromWidth={0.085}
        toWidth={0.06}
        color={BODY}
      />
      <Limb from={side.elbow} to={side.wrist} fromWidth={0.06} toWidth={0.042} color={BODY} />
      <circle cx={side.wrist[0]} cy={-side.wrist[1]} r={0.04} fill={BODY} />
      {load === 'dumbbell' ? (
        <Dumbbell at={side.wrist} angle={dumbbellAngle(side.elbow, side.wrist)} />
      ) : null}
      {load === 'dumbbell-end' ? <DumbbellEnd at={side.wrist} /> : null}
      <Joint at={side.knee} radius={0.032} color={JOINT} />
      <Joint at={side.ankle} radius={0.026} color={JOINT} />
      <Joint at={side.elbow} radius={0.026} color={JOINT} />
      {band ? (
        <g data-part="band">
          <line
            x1={side.ankle[0]}
            y1={-side.ankle[1]}
            x2={side.wrist[0]}
            y2={-side.wrist[1]}
            stroke={JOINT}
            strokeWidth={0.017}
            strokeLinecap="round"
            opacity={0.55}
          />
        </g>
      ) : null}
    </g>
  )
}

function FrontFigure({
  skeleton,
  load,
}: {
  skeleton: FrontSkeleton
  load?: ExerciseAnimation['load']
}) {
  const hipZ = skeleton.hip[1]
  const shoulderZ = skeleton.shoulder[1]
  const drawSide = (s: 'L' | 'R') => {
    const sx = s === 'L' ? 1 : -1
    const limb = skeleton.sides[s]
    return (
      <g key={s}>
        <Limb from={[0.11 * sx, hipZ]} to={limb.knee} fromWidth={0.15} toWidth={0.1} color={BODY} />
        <Limb from={limb.knee} to={limb.ankle} fromWidth={0.1} toWidth={0.055} color={BODY} />
        <Joint at={limb.knee} radius={0.032} color={JOINT} />
        <Limb
          from={[0.2 * sx, shoulderZ]}
          to={limb.elbow}
          fromWidth={0.09}
          toWidth={0.06}
          color={BODY}
        />
        <Limb from={limb.elbow} to={limb.wrist} fromWidth={0.06} toWidth={0.042} color={BODY} />
        <Joint at={limb.elbow} radius={0.026} color={JOINT} />
      </g>
    )
  }

  return (
    <>
      {drawSide('R')}
      <Limb from={[0, hipZ]} to={[0, shoulderZ]} fromWidth={0.26} toWidth={0.34} color={BODY} />
      <circle cx={0} cy={-skeleton.head[1]} r={0.09} fill={BODY} />
      {drawSide('L')}
      {load === 'dumbbell-end'
        ? (['L', 'R'] as const).map((s) => (
            <Dumbbell
              key={s}
              at={skeleton.sides[s].wrist}
              angle={dumbbellAngle(skeleton.sides[s].elbow, skeleton.sides[s].wrist)}
            />
          ))
        : load === 'dumbbell'
          ? (['L', 'R'] as const).map((s) => <DumbbellEnd key={s} at={skeleton.sides[s].wrist} />)
          : null}
    </>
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
  const first = useMemo(() => (animation ? skeletonAt(animation, 0) : null), [animation])

  if (!animation || !viewBox) {
    return null
  }

  const t = time ?? (reduced ? 0 : clock)

  if (animation.view === 'front') {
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
        <ellipse cx={0} cy={0} rx={0.45} ry={0.05} fill={JOINT} opacity={0.08} />
        <FrontFigure skeleton={frontSkeletonAt(animation, t)} load={animation.load} />
      </svg>
    )
  }

  const skeleton = skeletonAt(animation, t)
  const shadowX = (skeleton.hip[0] + skeleton.sides.L.ankle[0] + skeleton.sides.R.ankle[0]) / 3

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
      <ellipse cx={shadowX} cy={0} rx={0.4} ry={0.05} fill={JOINT} opacity={0.08} />
      {animation.props?.map((prop, index) => (
        <Prop
          key={index}
          prop={prop}
          skeleton={skeleton}
          first={first ?? skeleton}
          viewBox={viewBox}
        />
      ))}
      <Side
        skeleton={skeleton}
        side={skeleton.sides.R}
        opacity={0.3}
        load={animation.load}
        band={animation.band}
      />
      <Limb from={skeleton.hip} to={skeleton.spine} fromWidth={0.16} toWidth={0.14} color={BODY} />
      <Limb
        from={skeleton.spine}
        to={skeleton.shoulder}
        fromWidth={0.15}
        toWidth={0.2}
        color={BODY}
      />
      <Limb
        from={skeleton.shoulder}
        to={skeleton.head}
        fromWidth={0.06}
        toWidth={0.048}
        color={BODY}
      />
      <circle cx={skeleton.head[0]} cy={-skeleton.head[1]} r={0.078} fill={BODY} />
      <Joint at={skeleton.shoulder} radius={0.032} color={JOINT} />
      <Joint at={skeleton.hip} radius={0.04} color={JOINT} />
      <Side
        skeleton={skeleton}
        side={skeleton.sides.L}
        load={animation.load}
        band={animation.band}
      />
      {skeleton.bar !== null ? <Barbell at={skeleton.bar} /> : null}
      {animation.load === 'kettlebell' ? (
        <Kettlebell
          at={skeleton.sides.R.wrist}
          angle={forearmAngle(skeleton.sides.R.elbow, skeleton.sides.R.wrist) - 90}
        />
      ) : null}
    </svg>
  )
}
