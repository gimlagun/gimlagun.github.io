import { useEffect, useMemo, useState } from 'react'
import {
  findExerciseAnimation,
  footOutline,
  frontSkeletonAt,
  handShape,
  loadFor,
  poseAt,
  skeletonAt,
  type ExerciseAnimation,
  type ExerciseProp,
  type FrontSkeleton,
  type HandShape,
  type SideSkeleton,
  type Skeleton,
  type Vec2,
} from '@/lib/exerciseAnimation'
import {
  AIR_BIKE_FAN,
  AIR_BIKE_LEVER_PIVOT,
  BIKE_CRANK,
  BIKE_CRANK_RADIUS,
} from '@/lib/exerciseAnimations/pedalling'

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
    points.push(skeleton.shoulders.L, skeleton.shoulders.R)
    if (skeleton.bar) {
      points.push(
        [skeleton.bar[0], skeleton.bar[1] + 0.24],
        [skeleton.bar[0], skeleton.bar[1] - 0.24],
      )
    }
    for (const name of ['L', 'R'] as const) {
      const side = skeleton.sides[name]
      points.push(side.elbow, side.wrist, side.handTip, side.knee, side.ankle, side.footTip)
      points.push(...loadPoints(loadFor(animation, name), side))
    }
    for (const prop of animation.props ?? []) {
      points.push(...propPoints(prop, skeleton))
    }
  }

  const ys = points.map((point) => point[0])
  const zs = points.map((point) => point[1])
  const minY = Math.min(...ys) - PADDING
  const maxY = Math.max(...ys) + PADDING
  // A top view has no floor to keep in frame.
  const minZ =
    animation.view === 'top' ? Math.min(...zs) - PADDING : Math.min(0, Math.min(...zs)) - 0.05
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

/** Where the rear column of the chest press stands. */
const CHEST_PRESS_BACK = -0.48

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
    case 'cable':
      return [prop.at, [prop.at[0], 0]]
    case 'chestPress':
      return [
        [CHEST_PRESS_BACK, 0],
        [CHEST_PRESS_BACK, prop.pivot[1]],
        [prop.pivot[0], prop.pivot[1]],
      ]
    case 'stairs':
      return [
        [prop.at[0] + STAIR_TREAD, prop.at[1]],
        [prop.at[0] - STAIR_STEPS * STAIR_TREAD, prop.at[1] + STAIR_STEPS * STAIR_RISE],
      ]
    case 'legPress': {
      const sled = legPressSled(skeleton)
      return [
        [prop.at[0] - 0.98, 0],
        [prop.at[0] + 0.46, 0],
        [prop.at[0] + 0.4, skeleton.shoulder[1] + 0.12],
        [sled.center[0] - 0.28, sled.center[1] - 0.28],
        [sled.center[0] + 0.28, sled.center[1] + 0.28],
      ]
    }
    case 'legExtension': {
      const { pad } = legExtensionLever(skeleton)
      return [
        [skeleton.hip[0] + 0.32, 0],
        [skeleton.hip[0] + 0.24, skeleton.shoulder[1] + 0.08],
        [pad[0] - 0.06, pad[1] - 0.06],
        [pad[0] + 0.06, pad[1] + 0.06],
      ]
    }
    case 'calfRaise': {
      const { pivot, pad, plate } = calfRaiseLever(skeleton)
      return [
        [pivot[0] - 0.08, 0],
        [pad[0] + 0.07, pad[1] + 0.05],
        [plate[0], plate[1] + CALF_PLATE_RADIUS],
      ]
    }
    case 'wheel':
      return [skeleton.sides.R.wrist]
    case 'pecDeck':
      return [
        [0, 0],
        [0, skeleton.shoulder[1] + PEC_DECK_RISE + 0.05],
      ]
    case 'rower':
      return [
        [-0.93, 0],
        [0.83, 0],
        [ROWER_MONITOR[0], ROWER_MONITOR[1] + 0.09],
        [skeleton.hip[0] + 0.13, skeleton.hip[1]],
      ]
    case 'rowStation': {
      const { sole } = rowStationLayout(skeleton)
      return [...sole, [skeleton.hip[0] + 0.22, 0]]
    }
    case 'latPulldown': {
      const knee = skeleton.sides.R.knee
      return [
        prop.at,
        [prop.at[0] + 0.38, prop.at[1] + 0.06],
        [prop.at[0] + 0.58, 0],
        [skeleton.hip[0] - 0.2, skeleton.hip[1] - 0.09],
        [knee[0] + 0.02, knee[1] + 0.1],
        [knee[0] + 0.36, knee[1] + 0.1],
      ]
    }
    case 'legRoller': {
      const [x, y] = legRollerCenter(skeleton)
      return [
        [x - LEG_ROLLER_RADIUS, y - LEG_ROLLER_RADIUS],
        [x + LEG_ROLLER_RADIUS, y + LEG_ROLLER_RADIUS],
      ]
    }
    case 'elliptical':
      return [
        [-0.85, 0],
        [0.6, 0],
      ]
    case 'rowMachine':
      return [
        [ROW_MACHINE_COLUMN, 0],
        [ROW_MACHINE_COLUMN, 1.25],
        [skeleton.hip[0] + 0.2, 0],
      ]
    case 'kneePad':
      return [[skeleton.sides.L.knee[0] + 0.55, 0]]
    case 'anklePad':
      return [[skeleton.sides.L.ankle[0] + 0.2, 0]]
    case 'hipMachine':
      return []
    case 'bike':
    case 'airBike':
      return [
        [-0.9, 0],
        [prop.kind === 'bike' ? 0.8 : 0.65, 0],
        [skeleton.hip[0] + 0.12, skeleton.hip[1]],
      ]
    case 'band':
      return [skeleton.sides.L.wrist, skeleton.sides.R.wrist]
    case 'bandAnchor':
      return [prop.at]
    case 'legBand':
    case 'footBand':
      return []
    case 'bench': {
      const angle = ((prop.angle ?? 0) * Math.PI) / 180
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      const [x, y] = prop.at
      const corners: Vec2[] = []
      for (const dx of [-(prop.length ?? 0.62), 0.3]) {
        for (const dy of [0, -0.1]) {
          corners.push([x + dx * cos + dy * sin, y - dx * sin + dy * cos])
        }
      }
      return corners
    }
    case 'preacherBench': {
      const { top, bottom, seatY } = preacherBenchLayout(skeleton)
      return [top, bottom, [skeleton.hip[0] + 0.16, seatY], [bottom[0], 0]]
    }
    case 'box': {
      const half = (prop.width ?? 0.5) / 2
      return [
        [prop.at[0] - half, prop.at[1]],
        [prop.at[0] + half, prop.at[1] + prop.height],
      ]
    }
    case 'table':
      return [
        [prop.at[0], 0],
        [prop.at[0] + (prop.width ?? 0.9), prop.at[1]],
      ]
    case 'rope':
      return [
        [skeleton.sides.R.wrist[0] - 0.55, 0],
        [skeleton.sides.R.wrist[0] + 0.55, 0],
        [skeleton.sides.R.wrist[0], skeleton.head[1] + 0.5],
      ]
    case 'ball':
      return [skeleton.ball ?? skeleton.sides.R.wrist]
    case 'barEnd':
      return [skeleton.sides.R.wrist]
    case 'anchoredBar': {
      const { end, plate } = anchoredBarLayout(prop.at, skeleton, prop.gripEnd)
      return [[prop.at[0] - 0.08, 0], [prop.at[0] + 0.08, 0], end, ...plate]
    }
  }
}

function frontBoundsFor(animation: ExerciseAnimation): [number, number, number, number] {
  const points: Vec2[] = []
  for (let step = 0; step < 8; step += 1) {
    const skeleton = frontSkeletonAt(animation, step / 8)
    points.push(skeleton.hip, skeleton.shoulder, skeleton.head)
    for (const side of [skeleton.sides.L, skeleton.sides.R]) {
      points.push(side.elbow, side.wrist, side.handTip, side.knee, side.ankle)
    }
  }
  for (const prop of animation.props ?? []) {
    if (prop.kind === 'bench') {
      const [x, top] = prop.at
      points.push([x - (prop.length ?? 0.62), top], [x + 0.3, 0])
    }
  }
  for (const prop of animation.props ?? []) {
    if (prop.kind === 'pecDeck') {
      const { shoulder } = frontSkeletonAt(animation, 0)
      points.push([0, shoulder[1] + PEC_DECK_RISE + 0.05])
    }
  }
  for (const prop of animation.props ?? []) {
    if (prop.kind === 'cable' || prop.kind === 'bandAnchor' || prop.kind === 'wall') {
      points.push(prop.at, [prop.at[0], 0])
    }
  }
  const bar = frontBarFor(animation)
  if (bar) {
    points.push([-bar.grip, bar.height], [bar.grip, bar.height])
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

/** The front view draws a pull-up bar only for hands pinned in that plane, at
 * the height of the first frame's grip and wide enough to clear it. */
function frontBarFor(animation: ExerciseAnimation): { grip: number; height: number } | null {
  if (!animation.props?.some((prop) => prop.kind === 'pullupBar')) {
    return null
  }
  const hands = poseAt(animation, 0).frontHands
  if (!hands) {
    return null
  }
  const grip = Math.max(Math.abs(hands.L[0]), Math.abs(hands.R[0]))
  return { grip: grip + 0.22, height: hands.L[1] }
}

/** A pull-up bar seen face on, between two uprights. */
function FrontPullupBar({ grip, height }: { grip: number; height: number }) {
  return (
    <g data-part="pullup-bar">
      {[-grip, grip].map((x) => (
        <line key={x} x1={x} y1={0} x2={x} y2={-height} stroke="var(--line)" strokeWidth={0.03} />
      ))}
      <line
        x1={-grip}
        y1={-height}
        x2={grip}
        y2={-height}
        stroke={JOINT}
        strokeWidth={0.03}
        strokeLinecap="round"
      />
    </g>
  )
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

/** Cable stack: a column with a pulley at `at`, and the cable out to the hands. */
function Cable({ at, hand }: { at: Vec2; hand: Vec2 }) {
  return (
    <g data-part="cable">
      <line
        x1={at[0]}
        y1={-at[1]}
        x2={at[0]}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.025}
        opacity={0.4}
      />
      <circle cx={at[0]} cy={-at[1]} r={0.04} fill={JOINT} opacity={0.8} />
      <circle cx={at[0]} cy={-at[1]} r={0.015} fill="var(--surface)" opacity={0.5} />
      <line
        x1={at[0]}
        y1={-at[1]}
        x2={hand[0]}
        y2={-hand[1]}
        stroke={JOINT}
        strokeWidth={0.012}
        opacity={0.55}
      />
    </g>
  )
}

/** Bench pad under a lying body, with legs down to the floor. A positive
 * `angle` raises the head end for an incline bench. */
function Bench({ at, angle = 0, length = 0.62 }: { at: Vec2; angle?: number; length?: number }) {
  const [x, top] = at
  const x0 = x - length
  const x1 = x + 0.3
  const cos = Math.cos((angle * Math.PI) / 180)
  const sin = Math.sin((angle * Math.PI) / 180)
  return (
    <g data-part="bench">
      {/* Legs stay vertical under the tilted pad, from its underside to the floor. */}
      {[x0 + 0.12, x1 - 0.12].map((legX) => {
        const footX = x + (legX - x) * cos - 0.07 * sin
        const underside = -top + (legX - x) * sin + 0.07 * cos
        return (
          <line
            key={legX}
            x1={footX}
            y1={underside}
            x2={footX}
            y2={0}
            stroke={JOINT}
            strokeWidth={0.03}
          />
        )
      })}
      <rect
        x={x0}
        y={-top}
        width={x1 - x0}
        height={0.07}
        rx={0.035}
        fill={JOINT}
        opacity={0.9}
        transform={`rotate(${angle} ${x} ${-top})`}
      />
    </g>
  )
}

/** Where the preacher bench sits, from a skeleton with its upper arms on it. */
function preacherBenchLayout(skeleton: Skeleton) {
  const shoulder = skeleton.shoulders.R
  const elbow = skeleton.sides.R.elbow
  const dx = elbow[0] - shoulder[0]
  const dy = elbow[1] - shoulder[1]
  const length = Math.hypot(dx, dy) || 1
  const along: Vec2 = [dx / length, dy / length]
  // Half the pad plus the arm, toward the underside of the upper arm.
  const under: Vec2 = [-along[1] * 0.07, along[0] * 0.07]
  if (under[1] > 0) {
    under[0] = -under[0]
    under[1] = -under[1]
  }
  const top: Vec2 = [
    shoulder[0] + along[0] * 0.07 + under[0],
    shoulder[1] + along[1] * 0.07 + under[1],
  ]
  const bottom: Vec2 = [
    elbow[0] + along[0] * 0.04 + under[0],
    elbow[1] + along[1] * 0.04 + under[1],
  ]
  return { top, bottom, seatY: skeleton.hip[1] - 0.09 }
}

/** Preacher bench: the slanted arm pad and the seat, joined by a floor frame. */
function PreacherBench({ skeleton }: { skeleton: Skeleton }) {
  const { top, bottom, seatY } = preacherBenchLayout(skeleton)
  const hipX = skeleton.hip[0]
  const postX = (top[0] + bottom[0]) / 2
  const postTop = (top[1] + bottom[1]) / 2
  const frame = { stroke: JOINT, strokeWidth: 0.03, opacity: 0.65 }
  return (
    <g data-part="preacher-bench">
      <line x1={postX} y1={0} x2={hipX} y2={0} {...frame} />
      <line x1={postX} y1={-postTop} x2={postX} y2={0} {...frame} />
      <line x1={hipX} y1={-seatY} x2={hipX} y2={0} {...frame} />
      <line
        x1={hipX - 0.12}
        y1={-seatY}
        x2={hipX + 0.12}
        y2={-seatY}
        stroke={JOINT}
        strokeWidth={0.07}
        strokeLinecap="round"
        opacity={0.9}
      />
      <line
        x1={top[0]}
        y1={-top[1]}
        x2={bottom[0]}
        y2={-bottom[1]}
        stroke={JOINT}
        strokeWidth={0.07}
        strokeLinecap="round"
        opacity={0.9}
      />
    </g>
  )
}

/** Plyometric box standing on the floor, with a lit top edge. */
function Table({ at, width = 0.9 }: { at: Vec2; width?: number }) {
  const [x, top] = at
  return (
    <g data-part="table">
      {[x + 0.05, x + width - 0.05].map((legX) => (
        <line key={legX} x1={legX} y1={-top} x2={legX} y2={0} stroke={JOINT} strokeWidth={0.04} />
      ))}
      <rect x={x} y={-top} width={width} height={0.05} rx={0.02} fill={JOINT} opacity={0.9} />
    </g>
  )
}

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

/** Footplate center and its long axis for the leg press. The plate sits just
 * in front of the foot and stays perpendicular to the press direction. */
function legPressSled(skeleton: Skeleton): { center: Vec2; across: Vec2 } {
  const ankle = skeleton.sides.R.ankle
  const footTip = skeleton.sides.R.footTip
  const dx = ankle[0] - skeleton.hip[0]
  const dy = ankle[1] - skeleton.hip[1]
  const length = Math.hypot(dx, dy) || 1
  const forward: Vec2 = [dx / length, dy / length]
  const foot: Vec2 = [(ankle[0] + footTip[0]) / 2, (ankle[1] + footTip[1]) / 2]
  return {
    // Clear of the sole, which reaches 9 cm past the ankle.
    center: [foot[0] + forward[0] * 0.115, foot[1] + forward[1] * 0.115],
    across: [-forward[1], forward[0]],
  }
}

/** Leg press machine: a seat under the hips, a backrest behind the torso, a
 * footplate on a sled at the feet and a rail frame on the floor. `at` is the
 * top of the seat. */
function LegPressMachine({ at, skeleton }: { at: Vec2; skeleton: Skeleton }) {
  const hip = skeleton.hip
  const shoulder = skeleton.shoulder
  const sled = legPressSled(skeleton)

  // The backrest runs parallel to the torso, just behind it.
  const torso: Vec2 = [shoulder[0] - hip[0], shoulder[1] - hip[1]]
  const torsoLength = Math.hypot(torso[0], torso[1]) || 1
  const up: Vec2 = [torso[0] / torsoLength, torso[1] / torsoLength]
  const back: Vec2 = [up[1], -up[0]]
  const backrestStart: Vec2 = [hip[0] + back[0] * 0.12, hip[1] + back[1] * 0.12]
  const backrestEnd: Vec2 = [
    shoulder[0] + back[0] * 0.12 + up[0] * 0.08,
    shoulder[1] + back[1] * 0.12 + up[1] * 0.08,
  ]
  const backrestMid: Vec2 = [
    (backrestStart[0] + backrestEnd[0]) / 2,
    (backrestStart[1] + backrestEnd[1]) / 2,
  ]

  const rail = 0.15
  const railFront = at[0] - 0.92
  const railBack = at[0] + 0.1
  const slider: Vec2 = [sled.center[0] + 0.12, rail]
  const frame = { stroke: JOINT, strokeWidth: 0.025, opacity: 0.6 }
  return (
    <g data-part="leg-press">
      {/* Floor frame and the sled rail. */}
      <line
        x1={railFront - 0.06}
        y1={0}
        x2={at[0] + 0.44}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.05}
        strokeLinecap="round"
      />
      <line x1={railFront} y1={-rail} x2={railBack} y2={-rail} {...frame} />
      <line x1={railFront} y1={-rail} x2={railFront} y2={0} {...frame} />
      <line x1={railBack} y1={-rail} x2={railBack} y2={0} {...frame} />
      {/* Seat pad under the hips, on its post. */}
      <rect
        x={hip[0] - 0.24}
        y={-at[1]}
        width={0.44}
        height={0.07}
        rx={0.03}
        fill={JOINT}
        opacity={0.9}
      />
      <line x1={hip[0] + 0.09} y1={-at[1] + 0.07} x2={hip[0] + 0.09} y2={0} {...frame} />
      {/* Backrest behind the torso, on its own post. */}
      <line
        x1={backrestStart[0]}
        y1={-backrestStart[1]}
        x2={backrestEnd[0]}
        y2={-backrestEnd[1]}
        stroke={JOINT}
        strokeWidth={0.09}
        strokeLinecap="round"
      />
      <line x1={backrestMid[0]} y1={-backrestMid[1]} x2={backrestMid[0]} y2={0} {...frame} />
      {/* Sled carriage and the footplate. */}
      <line x1={sled.center[0]} y1={-sled.center[1]} x2={slider[0]} y2={-slider[1]} {...frame} />
      <rect
        x={slider[0] - 0.05}
        y={-rail - 0.03}
        width={0.1}
        height={0.06}
        rx={0.015}
        fill={JOINT}
        opacity={0.75}
      />
      <line
        data-part="leg-press-platform"
        x1={sled.center[0] - sled.across[0] * 0.2}
        y1={-(sled.center[1] - sled.across[1] * 0.2)}
        x2={sled.center[0] + sled.across[0] * 0.2}
        y2={-(sled.center[1] + sled.across[1] * 0.2)}
        stroke={JOINT}
        strokeWidth={0.055}
        strokeLinecap="round"
      />
    </g>
  )
}

/** Roller pad of the leg extension lever, resting on the front of the shin just
 * above the ankle. */
function legExtensionLever(skeleton: Skeleton): { pivot: Vec2; pad: Vec2 } {
  const pivot = skeleton.sides.R.knee
  const ankle = skeleton.sides.R.ankle
  const dx = ankle[0] - pivot[0]
  const dy = ankle[1] - pivot[1]
  const length = Math.hypot(dx, dy) || 1
  const along: Vec2 = [dx / length, dy / length]
  const front: Vec2 = [along[1], -along[0]]
  const reach = length - 0.07
  return {
    pivot,
    pad: [
      pivot[0] + along[0] * reach + front[0] * 0.085,
      pivot[1] + along[1] * reach + front[1] * 0.085,
    ],
  }
}

/** Leg extension machine: a seat and backrest on a floor frame, a handle beside
 * the seat and the lever that swings with the shins. */
function LegExtensionMachine({ skeleton }: { skeleton: Skeleton }) {
  const hip = skeleton.hip
  const shoulder = skeleton.shoulder
  const hand = skeleton.sides.R.wrist
  const { pivot, pad } = legExtensionLever(skeleton)
  const seatTop = hip[1] - 0.09
  const seatFront = hip[0] - 0.3
  const seatBack = hip[0] + 0.14

  // The backrest runs parallel to the torso, just behind it.
  const torso: Vec2 = [shoulder[0] - hip[0], shoulder[1] - hip[1]]
  const torsoLength = Math.hypot(torso[0], torso[1]) || 1
  const up: Vec2 = [torso[0] / torsoLength, torso[1] / torsoLength]
  const back: Vec2 = [up[1], -up[0]]
  const behind = (from: Vec2, rise: number): Vec2 => [
    from[0] + back[0] * 0.13 + up[0] * rise,
    from[1] + back[1] * 0.13 + up[1] * rise,
  ]
  const restStart = behind(hip, 0.06)
  const restEnd = behind(shoulder, 0)
  const frame = { stroke: JOINT, strokeWidth: 0.03, opacity: 0.6 }
  return (
    <g data-part="leg-extension">
      <line
        x1={seatFront}
        y1={0}
        x2={hip[0] + 0.32}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.05}
        strokeLinecap="round"
      />
      <line x1={seatFront + 0.08} y1={-seatTop} x2={seatFront + 0.08} y2={0} {...frame} />
      <line x1={hip[0] + 0.1} y1={-seatTop} x2={hip[0] + 0.1} y2={0} {...frame} />
      <line x1={restStart[0]} y1={-restStart[1]} x2={hip[0] + 0.26} y2={0} {...frame} />
      <rect
        x={seatFront}
        y={-seatTop}
        width={seatBack - seatFront}
        height={0.07}
        rx={0.03}
        fill={JOINT}
        opacity={0.9}
      />
      <line
        x1={restStart[0]}
        y1={-restStart[1]}
        x2={restEnd[0]}
        y2={-restEnd[1]}
        stroke={JOINT}
        strokeWidth={0.09}
        strokeLinecap="round"
        opacity={0.9}
      />
      <line x1={hand[0]} y1={-hand[1]} x2={hand[0]} y2={-seatTop} {...frame} />
      <line x1={pivot[0]} y1={-pivot[1]} x2={pad[0]} y2={-pad[1]} {...frame} />
      <circle cx={pivot[0]} cy={-pivot[1]} r={0.05} fill={JOINT} opacity={0.5} />
      <circle data-part="leg-extension-pad" cx={pad[0]} cy={-pad[1]} r={0.055} fill={JOINT} />
    </g>
  )
}

const CALF_PLATE_RADIUS = 0.1

/** Pad resting on the thigh just behind the knee, and its lever. */
function calfRaiseLever(skeleton: Skeleton): { pivot: Vec2; pad: Vec2; plate: Vec2 } {
  const knee = skeleton.sides.R.knee
  const pad: Vec2 = [knee[0] + 0.07, knee[1] + 0.09]
  const pivot: Vec2 = [skeleton.hip[0] - 0.8, skeleton.hip[1]]
  const plate: Vec2 = [(pivot[0] + pad[0]) / 2, (pivot[1] + pad[1]) / 2]
  return { pivot, pad, plate }
}

/** Seated calf raise machine: the thigh pad and the weighted lever. */
function CalfRaiseMachine({ skeleton }: { skeleton: Skeleton }) {
  const { pivot, pad, plate } = calfRaiseLever(skeleton)
  return (
    <g data-part="calf-raise">
      <line x1={pivot[0]} y1={-pivot[1]} x2={pivot[0]} y2={0} stroke={JOINT} strokeWidth={0.03} />
      <line
        x1={pivot[0]}
        y1={-pivot[1]}
        x2={pad[0]}
        y2={-pad[1]}
        stroke={JOINT}
        strokeWidth={0.03}
      />
      <circle cx={pivot[0]} cy={-pivot[1]} r={0.035} fill={JOINT} stroke="none" />
      <circle cx={plate[0]} cy={-plate[1]} r={CALF_PLATE_RADIUS} fill={JOINT} opacity={0.6} />
      <circle cx={plate[0]} cy={-plate[1]} r={0.025} fill="var(--accent-soft)" />
      <rect
        x={pad[0] - 0.07}
        y={-pad[1] - 0.035}
        width={0.14}
        height={0.07}
        rx={0.035}
        fill={JOINT}
      />
    </g>
  )
}

/** Jump rope seen from the side. The strand is held at the hands and its loose
 * loop pivots around them once per turn, riding around the body: above the
 * head, in front, under the feet and behind. */
function Rope({ skeleton, t }: { skeleton: Skeleton; t: number }) {
  const turn = t * Math.PI * 2
  const hand: Vec2 = [
    (skeleton.sides.L.wrist[0] + skeleton.sides.R.wrist[0]) / 2,
    (skeleton.sides.L.wrist[1] + skeleton.sides.R.wrist[1]) / 2,
  ]
  const headTop = skeleton.head[1] + 0.09
  const top = headTop + 0.2
  const bottom = 0.2
  const center: Vec2 = [0, (top + bottom) / 2]
  // The far end of the loop travels around the figure, so the loop is above the
  // head at contact, in front, then under the feet at the apex, then behind.
  const far: Vec2 = [
    center[0] + 0.35 * Math.cos(turn + Math.PI / 2),
    center[1] + ((top - bottom) / 2) * Math.sin(turn + Math.PI / 2),
  ]

  const axis: Vec2 = [far[0] - hand[0], far[1] - hand[1]]
  const length = Math.hypot(axis[0], axis[1]) || 1
  const along: Vec2 = [axis[0] / length, axis[1] / length]
  const across: Vec2 = [-along[1], along[0]]
  const width = Math.min(0.2, 0.1 + length * 0.1)
  const point = (distance: number, side: number): Vec2 => [
    hand[0] + along[0] * length * distance + across[0] * width * side,
    hand[1] + along[1] * length * distance + across[1] * width * side,
  ]
  const c1 = point(0.25, 1)
  const c2 = point(0.7, 1)
  const c3 = point(0.7, -1)
  const c4 = point(0.25, -1)
  // Round the far end with a semicircle instead of letting the two sides meet
  // at a point.
  const side: Vec2 = [across[0] * width, across[1] * width]
  const cap: Vec2 = [along[0] * width * (4 / 3), along[1] * width * (4 / 3)]
  const farUp: Vec2 = [far[0] + side[0], far[1] + side[1]]
  const farDown: Vec2 = [far[0] - side[0], far[1] - side[1]]
  const capUp: Vec2 = [farUp[0] + cap[0], farUp[1] + cap[1]]
  const capDown: Vec2 = [farDown[0] + cap[0], farDown[1] + cap[1]]
  // A short tail past the grip, so the hand sits on the rope rather than at its end.
  const tail: Vec2 = [hand[0] - along[0] * 0.13, hand[1] - along[1] * 0.13]
  return (
    <path
      data-part="jump-rope"
      d={`M ${tail[0]} ${-tail[1]} L ${hand[0]} ${-hand[1]} C ${c1[0]} ${-c1[1]} ${c2[0]} ${-c2[1]} ${farUp[0]} ${-farUp[1]} C ${capUp[0]} ${-capUp[1]} ${capDown[0]} ${-capDown[1]} ${farDown[0]} ${-farDown[1]} C ${c3[0]} ${-c3[1]} ${c4[0]} ${-c4[1]} ${hand[0]} ${-hand[1]}`}
      fill="none"
      stroke={JOINT}
      strokeWidth={0.018}
      strokeLinecap="round"
      opacity={0.5}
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

/** Selectorized chest press: a weight stack in the rear column, a seat and
 * backrest fitted to the first frame, and a lever hanging from the top arm to
 * the handle in the hands. Pressing lifts the top of the stack. */
function ChestPressMachine({
  pivot,
  skeleton,
  first,
}: {
  pivot: Vec2
  skeleton: Skeleton
  first: Skeleton
}) {
  const hand = skeleton.sides.R.wrist
  const start = first.sides.R.wrist
  const lift = Math.hypot(hand[0] - start[0], hand[1] - start[1]) * 0.4
  const seat = first.hip[1] - 0.1
  const low: Vec2 = [first.hip[0] - 0.12, first.hip[1]]
  const high: Vec2 = [first.shoulder[0] - 0.13, first.shoulder[1]]
  return (
    <g data-part="chest-press" stroke={JOINT} strokeLinecap="round">
      <g opacity={0.5} strokeWidth={0.045} fill="none">
        <path d={`M ${CHEST_PRESS_BACK} 0 V ${-pivot[1]} H ${pivot[0]}`} strokeLinejoin="round" />
        <path d={`M ${CHEST_PRESS_BACK} -0.02 H ${first.hip[0] + 0.25}`} />
        <path d={`M ${CHEST_PRESS_BACK} ${-high[1] + 0.1} L ${high[0]} ${-high[1] + 0.1}`} />
      </g>
      {/* The cable that lifts the stack, hanging from the top arm. */}
      <path
        d={`M ${CHEST_PRESS_BACK + 0.135} ${-pivot[1]} V ${-0.385 - lift}`}
        strokeWidth={0.012}
        opacity={0.55}
      />
      {[0, 1, 2, 3, 4, 5].map((plate) => (
        <rect
          key={plate}
          x={CHEST_PRESS_BACK + 0.05}
          y={-0.11 - plate * 0.065 - (plate > 2 ? lift : 0)}
          width={0.17}
          height={0.05}
          rx={0.01}
          fill={JOINT}
          stroke="none"
        />
      ))}
      <path d={`M ${first.hip[0]} ${-seat} V 0`} strokeWidth={0.04} />
      <path d={`M ${low[0]} ${-seat} H ${first.hip[0] + 0.2}`} strokeWidth={0.07} />
      <path d={`M ${low[0]} ${-low[1]} L ${high[0]} ${-high[1]}`} strokeWidth={0.07} />
      <path d={`M ${pivot[0]} ${-pivot[1]} L ${hand[0]} ${-hand[1]}`} strokeWidth={0.035} />
      <circle cx={pivot[0]} cy={-pivot[1]} r={0.035} fill={JOINT} stroke="none" />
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

/** Plate radius of an anchored bar, shared by both of its drawings. */
const ANCHORED_PLATE_RADIUS = 0.16

/** Loaded end of an anchored bar and the two rims of its plate across the bar.
 * The bar runs from the pivot to the near hand. */
function anchoredBarLayout(
  at: Vec2,
  skeleton: Skeleton,
  gripEnd = false,
): { end: Vec2; plate: [Vec2, Vec2] } {
  const hand = skeleton.sides.L.wrist
  const dx = hand[0] - at[0]
  const dz = hand[1] - at[1]
  const length = Math.hypot(dx, dz) || 1
  const along: Vec2 = [dx / length, dz / length]
  const past = (distance: number, across: number): Vec2 => [
    hand[0] + along[0] * distance - along[1] * across,
    hand[1] + along[1] * distance + along[0] * across,
  ]
  const plateAt = gripEnd ? -0.22 : 0.18
  return {
    end: past(gripEnd ? 0.05 : 0.27, 0),
    plate: [past(plateAt, ANCHORED_PLATE_RADIUS), past(plateAt, -ANCHORED_PLATE_RADIUS)],
  }
}

/** Plate of a landmine bar, turned a little toward the viewer so it reads as a
 * disc threaded on the sleeve rather than as a crossbar. The sleeve is drawn
 * over it, up to the hand holding its end. */
function LandminePlate({ plate, end }: { plate: [Vec2, Vec2]; end: Vec2 }) {
  const center: Vec2 = [(plate[0][0] + plate[1][0]) / 2, (plate[0][1] + plate[1][1]) / 2]
  const dx = end[0] - center[0]
  const dz = end[1] - center[1]
  const length = Math.hypot(dx, dz) || 1
  const along: Vec2 = [dx / length, dz / length]
  const angle = (-Math.atan2(along[1], along[0]) * 180) / Math.PI
  const shifted = (distance: number): Vec2 => [
    center[0] + along[0] * distance,
    center[1] + along[1] * distance,
  ]
  const disc = (distance: number) => {
    const [x, z] = shifted(distance)
    return {
      cx: x,
      cy: -z,
      rx: ANCHORED_PLATE_RADIUS * 0.42,
      ry: ANCHORED_PLATE_RADIUS,
      transform: `rotate(${angle} ${x} ${-z})`,
    }
  }
  const sleeve = shifted(-0.14)
  return (
    <g data-part="landmine-plate">
      {/* The far face and the rim give the plate its thickness. */}
      <ellipse {...disc(-0.045)} fill={JOINT} />
      <ellipse {...disc(0)} fill={JOINT} stroke="var(--surface)" strokeWidth={0.012} />
      <ellipse
        {...disc(0)}
        rx={ANCHORED_PLATE_RADIUS * 0.2}
        ry={ANCHORED_PLATE_RADIUS * 0.48}
        fill="none"
        stroke="var(--surface)"
        strokeWidth={0.012}
        opacity={0.6}
      />
      {/* Collar and sleeve: thicker than the shaft. */}
      <line
        x1={sleeve[0]}
        y1={-sleeve[1]}
        x2={shifted(-0.09)[0]}
        y2={-shifted(-0.09)[1]}
        stroke={JOINT}
        strokeWidth={0.085}
      />
      <line
        x1={center[0]}
        y1={-center[1]}
        x2={end[0]}
        y2={-end[1]}
        stroke={JOINT}
        strokeWidth={0.05}
        strokeLinecap="round"
      />
    </g>
  )
}

/** Barbell pivoting on the floor at one end, with a plate next to the hands. */
function AnchoredBar({
  at,
  gripEnd,
  skeleton,
}: {
  at: Vec2
  gripEnd?: boolean
  skeleton: Skeleton
}) {
  const { end, plate } = anchoredBarLayout(at, skeleton, gripEnd)
  return (
    <g data-part="anchored-bar">
      <path
        d={`M ${at[0] - 0.08} 0 L ${at[0]} ${-at[1] - 0.05} L ${at[0] + 0.08} 0 Z`}
        fill={JOINT}
        opacity={0.6}
      />
      <line
        x1={at[0]}
        y1={-at[1]}
        x2={end[0]}
        y2={-end[1]}
        stroke={JOINT}
        strokeWidth={0.03}
        strokeLinecap="round"
      />
      {gripEnd ? (
        <LandminePlate plate={plate} end={end} />
      ) : (
        <line
          x1={plate[0][0]}
          y1={-plate[0][1]}
          x2={plate[1][0]}
          y2={-plate[1][1]}
          stroke={JOINT}
          strokeWidth={0.07}
          strokeLinecap="round"
        />
      )}
    </g>
  )
}

const LEG_ROLLER_RADIUS = 0.055

/** The roller rests on the back of the leg, just above the ankle. */
function legRollerCenter(skeleton: Skeleton): Vec2 {
  const { knee, ankle } = skeleton.sides.L
  const dx = ankle[0] - knee[0]
  const dy = ankle[1] - knee[1]
  const length = Math.hypot(dx, dy) || 1
  const along: Vec2 = [dx / length, dy / length]
  const behind: Vec2 = [-along[1], along[0]]
  return [
    ankle[0] - along[0] * 0.05 + behind[0] * 0.08,
    ankle[1] - along[1] * 0.05 + behind[1] * 0.08,
  ]
}

/** Leg curl lever from the knee pivot out to the padded roller. */
function LegRoller({ skeleton }: { skeleton: Skeleton }) {
  const knee = skeleton.sides.L.knee
  const [x, y] = legRollerCenter(skeleton)
  return (
    <g data-part="leg-roller">
      <line x1={knee[0]} y1={-knee[1]} x2={x} y2={-y} stroke={JOINT} strokeWidth={0.025} />
      <circle cx={x} cy={-y} r={LEG_ROLLER_RADIUS} fill={JOINT} />
      <circle cx={x} cy={-y} r={0.018} fill="var(--accent-soft)" opacity={0.8} />
    </g>
  )
}

/** Elliptical trainer: flywheel in front, a pedal bar under each foot and a
 * handle on each side swinging on a pivot at the column. */
function Elliptical({ skeleton }: { skeleton: Skeleton }) {
  const wheel: Vec2 = [-0.6, 0.3]
  const pivot: Vec2 = [-0.5, 0.72]
  return (
    <g data-part="elliptical">
      <BikeWheel at={wheel} radius={0.24} />
      <Tubes
        tubes={[
          [
            [-0.8, 0.03],
            [0.5, 0.03],
          ],
          [wheel, pivot],
          [pivot, [-0.52, 1.12]],
        ]}
      />
      {(['R', 'L'] as const).map((name) => {
        const { ankle, wrist } = skeleton.sides[name]
        const pedal: Vec2 = [ankle[0] - 0.05, ankle[1] - 0.115]
        return (
          <g key={name} opacity={name === 'R' ? 0.45 : 1}>
            <Tubes
              tubes={[
                [wheel, pedal],
                [pivot, wrist],
              ]}
            />
            <line
              x1={pedal[0] - 0.15}
              y1={-pedal[1]}
              x2={pedal[0] + 0.13}
              y2={-pedal[1]}
              stroke={JOINT}
              strokeWidth={0.04}
              strokeLinecap="round"
            />
          </g>
        )
      })}
    </g>
  )
}

/** Where the weight column of the row machine stands. */
const ROW_MACHINE_COLUMN = -0.75

/** Row machine: seat and chest pad on a floor frame, and a lever hanging from
 * the column's arm to the handle. */
function RowMachine({ skeleton, first }: { skeleton: Skeleton; first: Skeleton }) {
  const hand = skeleton.sides.R.wrist
  const seat = first.hip[1] - 0.1
  const x = first.hip[0]
  // Clear of the front of the ribcage.
  const chest: Vec2 = [first.shoulder[0] - 0.14, first.shoulder[1] - 0.06]
  const pivot: Vec2 = [-0.45, 1.25]
  return (
    <g data-part="row-machine" stroke={JOINT} strokeLinecap="round" fill="none">
      <g opacity={0.5} strokeWidth={0.045}>
        <path d={`M ${ROW_MACHINE_COLUMN} 0 V ${-pivot[1]} H ${pivot[0]}`} strokeLinejoin="round" />
        <path d={`M ${ROW_MACHINE_COLUMN} -0.02 H ${x + 0.15}`} />
        <path d={`M ${chest[0]} ${-chest[1] + 0.13} V -0.02`} strokeWidth={0.03} />
      </g>
      <path d={`M ${x} ${-seat} V 0`} strokeWidth={0.04} />
      <path d={`M ${x - 0.14} ${-seat} H ${x + 0.16}`} strokeWidth={0.07} />
      <path d={`M ${chest[0]} ${-chest[1]} V ${-chest[1] + 0.2}`} strokeWidth={0.07} />
      <path d={`M ${pivot[0]} ${-pivot[1]} L ${hand[0]} ${-hand[1]}`} strokeWidth={0.03} />
      <circle cx={pivot[0]} cy={-pivot[1]} r={0.035} fill={JOINT} stroke="none" />
    </g>
  )
}

/** Counterweighted pad under the knees, on an arm sliding on a rear column. */
function KneePad({
  skeleton,
  viewBox,
}: {
  skeleton: Skeleton
  viewBox: [number, number, number, number]
}) {
  const { knee } = skeleton.sides.L
  const y = knee[1] - 0.085
  const column = viewBox[0] + viewBox[2] - 0.02
  return (
    <g data-part="knee-pad" stroke={JOINT} strokeLinecap="round">
      <line
        x1={knee[0]}
        y1={-y + 0.03}
        x2={column}
        y2={-y + 0.03}
        strokeWidth={0.03}
        opacity={0.5}
      />
      <line x1={knee[0] - 0.08} y1={-y} x2={knee[0] + 0.26} y2={-y} strokeWidth={0.06} />
    </g>
  )
}

/** Padded bar over the ankles, on a short post behind them. */
function AnklePad({ skeleton }: { skeleton: Skeleton }) {
  const { ankle } = skeleton.sides.L
  const at: Vec2 = [ankle[0] - 0.03, ankle[1] + 0.09]
  return (
    <g data-part="ankle-pad">
      <path
        d={`M ${at[0]} ${-at[1]} H ${at[0] + 0.2} V 0`}
        fill="none"
        stroke={JOINT}
        strokeWidth={0.03}
        strokeLinejoin="round"
        opacity={0.6}
      />
      <circle cx={at[0]} cy={-at[1]} r={0.055} fill={JOINT} />
      <circle cx={at[0]} cy={-at[1]} r={0.018} fill="var(--accent-soft)" opacity={0.8} />
    </g>
  )
}

/** Hip abduction or adduction machine seen face on: backrest, seat and side
 * handles. Its pads are drawn over the knees by `HipMachinePads`. */
function HipMachine({ seat, skeleton }: { seat: number; skeleton: FrontSkeleton }) {
  const { shoulder, sides } = skeleton
  return (
    <g data-part="hip-machine">
      <line x1={0} y1={-seat} x2={0} y2={0} stroke={JOINT} strokeWidth={0.06} opacity={0.5} />
      <line
        x1={-0.3}
        y1={-0.02}
        x2={0.3}
        y2={-0.02}
        stroke={JOINT}
        strokeWidth={0.045}
        strokeLinecap="round"
      />
      <rect
        x={-0.2}
        y={-shoulder[1] - 0.06}
        width={0.4}
        height={shoulder[1] - seat}
        rx={0.06}
        fill={JOINT}
        opacity={0.35}
      />
      <rect x={-0.26} y={-seat} width={0.52} height={0.07} rx={0.03} fill={JOINT} />
      {[sides.L, sides.R].map(({ wrist }, index) => (
        <line
          key={index}
          x1={wrist[0]}
          y1={-wrist[1]}
          x2={wrist[0] > 0 ? 0.24 : -0.24}
          y2={-seat + 0.035}
          stroke={JOINT}
          strokeWidth={0.03}
          strokeLinecap="round"
        />
      ))}
    </g>
  )
}

/** The pads the knees push against, on the outside or the inside. */
function HipMachinePads({
  pads,
  skeleton,
}: {
  pads: 'outside' | 'inside'
  skeleton: FrontSkeleton
}) {
  return (['L', 'R'] as const).map((side) => {
    const [x, y] = skeleton.sides[side].knee
    const out = (side === 'L' ? 1 : -1) * (pads === 'outside' ? 1 : -1)
    return (
      <rect
        key={side}
        data-part="hip-machine-pad"
        x={x + out * 0.085 - 0.03}
        y={-y - 0.09}
        width={0.06}
        height={0.18}
        rx={0.025}
        fill={JOINT}
      />
    )
  })
}

/** Ab wheel seen edge-on, gripped by the hands. */
function Wheel({ at }: { at: Vec2 }) {
  return (
    <g data-part="ab-wheel">
      <circle cx={at[0]} cy={-at[1]} r={0.07} fill={JOINT} opacity={0.85} />
      <circle cx={at[0]} cy={-at[1]} r={0.025} fill="var(--accent-soft)" opacity={0.8} />
    </g>
  )
}

const BIKE_FRAME = {
  stroke: 'var(--ink)',
  strokeWidth: 0.025,
  opacity: 0.6,
  strokeLinecap: 'round',
} as const

/** Straight frame tubes, each from one point to another. */
function Tubes({ tubes }: { tubes: [Vec2, Vec2][] }) {
  return tubes.map(([from, to], index) => (
    <line key={index} x1={from[0]} y1={-from[1]} x2={to[0]} y2={-to[1]} {...BIKE_FRAME} />
  ))
}

function BikeWheel({ at, radius }: { at: Vec2; radius: number }) {
  return <circle cx={at[0]} cy={-at[1]} r={radius} fill="none" {...BIKE_FRAME} strokeWidth={0.03} />
}

/** Saddle just under the hips. */
function Saddle({ at }: { at: Vec2 }) {
  return (
    <line
      x1={at[0] - 0.12}
      y1={-at[1]}
      x2={at[0] + 0.08}
      y2={-at[1]}
      stroke={JOINT}
      strokeWidth={0.045}
      strokeLinecap="round"
    />
  )
}

/** Both crank arms, with a pedal under the ball of each foot. */
function Cranks({ skeleton }: { skeleton: Skeleton }) {
  return (['L', 'R'] as const).map((side) => {
    const { ankle, footTip } = skeleton.sides[side]
    const length = Math.hypot(footTip[0] - ankle[0], footTip[1] - ankle[1]) || 1
    const along: Vec2 = [(footTip[0] - ankle[0]) / length, (footTip[1] - ankle[1]) / length]
    // The sole faces down: the ball of the foot is forward of and below the ankle.
    const ball: Vec2 = [
      ankle[0] + along[0] * 0.11 - along[1] * 0.09,
      ankle[1] + along[1] * 0.11 + along[0] * 0.09,
    ]
    const angle = Math.atan2(ball[1] - BIKE_CRANK[1], ball[0] - BIKE_CRANK[0])
    const pedal: Vec2 = [
      BIKE_CRANK[0] + BIKE_CRANK_RADIUS * Math.cos(angle),
      BIKE_CRANK[1] + BIKE_CRANK_RADIUS * Math.sin(angle),
    ]
    return (
      <g key={side} data-part="crank">
        <Tubes tubes={[[BIKE_CRANK, pedal]]} />
        <line
          x1={pedal[0] - 0.06}
          y1={-pedal[1]}
          x2={pedal[0] + 0.06}
          y2={-pedal[1]}
          stroke={JOINT}
          strokeWidth={0.035}
          strokeLinecap="round"
        />
      </g>
    )
  })
}

function Grips({ skeleton }: { skeleton: Skeleton }) {
  return [skeleton.sides.L.wrist, skeleton.sides.R.wrist].map((hand, index) => (
    <line
      key={index}
      x1={hand[0] - 0.05}
      y1={-hand[1]}
      x2={hand[0] + 0.05}
      y2={-hand[1]}
      stroke={JOINT}
      strokeWidth={0.035}
      strokeLinecap="round"
    />
  ))
}

/** Road or spin bike with the wheels on the floor. */
function Bike({ skeleton }: { skeleton: Skeleton }) {
  const front: Vec2 = [-0.55, 0.33]
  const rear: Vec2 = [0.46, 0.33]
  const headTop: Vec2 = [-0.36, 0.88]
  const headBottom: Vec2 = [-0.4, 0.72]
  const cluster: Vec2 = [0.22, 0.82]
  const seat: Vec2 = [skeleton.hip[0], skeleton.hip[1] - 0.1]
  return (
    <g data-part="bike">
      <BikeWheel at={front} radius={0.32} />
      <BikeWheel at={rear} radius={0.32} />
      <Tubes
        tubes={[
          [rear, BIKE_CRANK],
          [rear, cluster],
          [BIKE_CRANK, seat],
          [cluster, headTop],
          [BIKE_CRANK, headBottom],
          [headTop, front],
          [headTop, [-0.42, 0.98]],
        ]}
      />
      <Saddle at={seat} />
      <Cranks skeleton={skeleton} />
      <Grips skeleton={skeleton} />
    </g>
  )
}

const FAN_RADIUS = 0.3
const FAN_BLADES = 8

/** Air bike: a fan in front that turns with the cranks, and two levers. */
function AirBike({ skeleton, t }: { skeleton: Skeleton; t: number }) {
  const seat: Vec2 = [skeleton.hip[0], skeleton.hip[1] - 0.1]
  const rear: Vec2 = [0.46, 0.04]
  const front: Vec2 = [-0.55, 0.04]
  return (
    <g data-part="air-bike">
      <BikeWheel at={AIR_BIKE_FAN} radius={FAN_RADIUS} />
      <Tubes
        tubes={[
          ...Array.from({ length: FAN_BLADES }, (_, blade): [Vec2, Vec2] => {
            const angle = (t + blade / FAN_BLADES) * 2 * Math.PI
            return [
              AIR_BIKE_FAN,
              [
                AIR_BIKE_FAN[0] + FAN_RADIUS * Math.cos(angle),
                AIR_BIKE_FAN[1] + FAN_RADIUS * Math.sin(angle),
              ],
            ]
          }),
          [
            [front[0] - 0.2, front[1]],
            [front[0] + 0.2, front[1]],
          ],
          [
            [rear[0] - 0.15, rear[1]],
            [rear[0] + 0.15, rear[1]],
          ],
          [front, AIR_BIKE_FAN],
          [AIR_BIKE_FAN, BIKE_CRANK],
          [BIKE_CRANK, rear],
          [BIKE_CRANK, seat],
          [AIR_BIKE_LEVER_PIVOT, skeleton.sides.L.wrist],
          [AIR_BIKE_LEVER_PIVOT, skeleton.sides.R.wrist],
        ]}
      />
      <Saddle at={seat} />
      <Cranks skeleton={skeleton} />
      <Grips skeleton={skeleton} />
    </g>
  )
}

/** Seat top and the two ends of the footplate of the seated cable row. */
function rowStationLayout(skeleton: Skeleton): { seatTop: number; sole: [Vec2, Vec2] } {
  const outline = footOutline(skeleton.sides.R)
  // The toe and heel ends of the sole.
  const toe = outline[2] ?? skeleton.sides.R.footTip
  const heel = outline[3] ?? skeleton.sides.R.ankle
  const length = Math.hypot(toe[0] - heel[0], toe[1] - heel[1]) || 1
  const along: Vec2 = [(toe[0] - heel[0]) / length, (toe[1] - heel[1]) / length]
  // Clear of the rounded edge the foot is stroked with.
  const away: Vec2 = [along[1], -along[0]]
  const side = away[0] > 0 ? -1 : 1
  const at = (from: Vec2, reach: number): Vec2 => [
    from[0] + along[0] * reach + away[0] * side * 0.035,
    from[1] + along[1] * reach + away[1] * side * 0.035,
  ]
  return { seatTop: skeleton.hip[1] - 0.09, sole: [at(heel, -0.04), at(toe, 0.05)] }
}

/** Seated cable row: seat, footplate and the floor rail between them. */
function RowStation({ skeleton }: { skeleton: Skeleton }) {
  const { seatTop, sole } = rowStationLayout(skeleton)
  const [low, high] = sole
  const x = skeleton.hip[0]
  const middle: Vec2 = [(low[0] + high[0]) / 2, (low[1] + high[1]) / 2]
  return (
    <g data-part="row-station" stroke={JOINT}>
      <line x1={-1} y1={-0.02} x2={x + 0.18} y2={-0.02} strokeWidth={0.035} opacity={0.5} />
      <line x1={x} y1={-seatTop} x2={x} y2={0} strokeWidth={0.04} />
      <line x1={middle[0]} y1={-middle[1]} x2={middle[0]} y2={0} strokeWidth={0.03} />
      <line
        x1={x - 0.16}
        y1={-seatTop + 0.035}
        x2={x + 0.18}
        y2={-seatTop + 0.035}
        strokeWidth={0.07}
        strokeLinecap="round"
      />
      <line
        x1={low[0]}
        y1={-low[1]}
        x2={high[0]}
        y2={-high[1]}
        strokeWidth={0.04}
        strokeLinecap="round"
      />
    </g>
  )
}

/** Height of the pec deck's lever pivots above the shoulders. */
const PEC_DECK_RISE = 0.36

/** Pec deck seen face on: a rear column carrying the backrest, the seat and a
 * crossbeam, with a lever from each pivot holding the handle in that hand. */
function PecDeckMachine({ seat, skeleton }: { seat: number; skeleton: FrontSkeleton }) {
  const top = skeleton.shoulder[1] + PEC_DECK_RISE
  const frame = { stroke: JOINT, strokeLinecap: 'round' } as const
  return (
    <g data-part="pec-deck">
      <line x1={0} y1={0} x2={0} y2={-top} strokeWidth={0.06} {...frame} opacity={0.5} />
      <line x1={-0.34} y1={-0.02} x2={0.34} y2={-0.02} strokeWidth={0.045} {...frame} />
      <line x1={-0.22} y1={-top} x2={0.22} y2={-top} strokeWidth={0.05} {...frame} />
      {/* Backrest and seat pads. */}
      <rect
        x={-0.2}
        y={-skeleton.shoulder[1] - 0.04}
        width={0.4}
        height={skeleton.shoulder[1] - seat - 0.04}
        rx={0.06}
        fill={JOINT}
        opacity={0.35}
      />
      <rect x={-0.24} y={-seat} width={0.48} height={0.07} rx={0.03} fill={JOINT} />
      {(['L', 'R'] as const).map((side) => {
        const x = side === 'L' ? 0.22 : -0.22
        const [handX, handY] = skeleton.sides[side].wrist
        return (
          <g key={side}>
            <line x1={x} y1={-top} x2={handX} y2={-top} strokeWidth={0.035} {...frame} />
            <line
              x1={handX}
              y1={-top}
              x2={handX}
              y2={-handY + 0.11}
              strokeWidth={0.025}
              {...frame}
            />
            <circle cx={x} cy={-top} r={0.04} fill={JOINT} />
            <circle cx={x} cy={-top} r={0.015} fill="var(--accent-soft)" />
          </g>
        )
      })}
    </g>
  )
}

/** The pad the chest leans on in the rear delt fly, below the line of the arms. */
function PecDeckChestPad({ seat, skeleton }: { seat: number; skeleton: FrontSkeleton }) {
  const top = skeleton.shoulder[1] - 0.09
  return (
    <g data-part="chest-pad">
      <rect x={-0.09} y={-top} width={0.18} height={top - seat - 0.14} rx={0.05} fill={JOINT} />
    </g>
  )
}

/** Height of the rowing machine's monorail above the floor. */
const MONORAIL_HEIGHT = 0.3
const ROWER_FAN: Vec2 = [-0.68, 0.36]
const ROWER_FAN_RADIUS = 0.23
const ROWER_FAN_BLADES = 8
/** Where the chain leaves the flywheel housing. */
const ROWER_CHAIN_PORT: Vec2 = [-0.47, 0.54]
const ROWER_MONITOR: Vec2 = [-0.74, 0.86]

/** Rowing machine: caged fan flywheel, monitor, chain and handle, footplate,
 * monorail and the seat rolling on it. */
function Rower({ skeleton, t }: { skeleton: Skeleton; t: number }) {
  const hip = skeleton.hip
  // The seat is a slider on the rail, so its height is fixed; only it slides.
  const seat = MONORAIL_HEIGHT + 0.055
  const { wrist, handTip } = skeleton.sides.R
  const grip: Vec2 = [(wrist[0] + handTip[0]) / 2, (wrist[1] + handTip[1]) / 2]
  const [low, high] = rowStationLayout(skeleton).sole
  const [fanX, fanY] = ROWER_FAN
  const tube = (from: Vec2, to: Vec2, width: number, opacity = 1) => (
    <line
      x1={from[0]}
      y1={-from[1]}
      x2={to[0]}
      y2={-to[1]}
      stroke={JOINT}
      strokeWidth={width}
      strokeLinecap="round"
      opacity={opacity}
    />
  )
  return (
    <g data-part="rower">
      {/* Front stabilizer and rear leg on the floor. */}
      {tube([-0.9, 0.02], [-0.46, 0.02], 0.04)}
      {tube([fanX, 0.02], ROWER_FAN, 0.05)}
      {tube([0.74, 0.02], [0.8, 0.02], 0.04)}
      {tube([0.72, MONORAIL_HEIGHT], [0.77, 0.02], 0.045)}
      {/* Monorail, from under the flywheel to the rear leg. */}
      {tube([fanX, 0.2], [-0.42, MONORAIL_HEIGHT], 0.055)}
      {tube([-0.42, MONORAIL_HEIGHT], [0.74, MONORAIL_HEIGHT], 0.055, 0.85)}
      {/* Monitor on its arm. */}
      {tube(ROWER_FAN, ROWER_MONITOR, 0.028)}
      <g transform={`rotate(-14 ${ROWER_MONITOR[0]} ${-ROWER_MONITOR[1]})`}>
        <rect
          x={ROWER_MONITOR[0] - 0.045}
          y={-ROWER_MONITOR[1] - 0.075}
          width={0.09}
          height={0.13}
          rx={0.02}
          fill={JOINT}
        />
        <rect
          x={ROWER_MONITOR[0] - 0.028}
          y={-ROWER_MONITOR[1] - 0.058}
          width={0.056}
          height={0.062}
          rx={0.008}
          fill="var(--accent-soft)"
        />
      </g>
      {/* Housing around the chain port, then the caged fan over it. */}
      <path
        d={`M ${fanX} ${-fanY - ROWER_FAN_RADIUS} L ${ROWER_CHAIN_PORT[0]} ${-ROWER_CHAIN_PORT[1] - 0.035} L ${-0.44} ${-0.26} L ${fanX} ${-fanY + ROWER_FAN_RADIUS} Z`}
        fill={JOINT}
        opacity={0.75}
      />
      <circle cx={fanX} cy={-fanY} r={ROWER_FAN_RADIUS} fill="var(--surface)" />
      {Array.from({ length: ROWER_FAN_BLADES }, (_, blade) => {
        const angle = (2 * t + blade / ROWER_FAN_BLADES) * 2 * Math.PI
        const at = (turn: number, radius: number): Vec2 => [
          fanX + radius * Math.cos(angle + turn),
          fanY + radius * Math.sin(angle + turn),
        ]
        return <g key={blade}>{tube(at(0, 0.06), at(0.55, 0.18), 0.025, 0.45)}</g>
      })}
      <circle
        cx={fanX}
        cy={-fanY}
        r={ROWER_FAN_RADIUS}
        fill="none"
        stroke={JOINT}
        strokeWidth={0.04}
      />
      <circle cx={fanX} cy={-fanY} r={0.07} fill={JOINT} />
      <circle cx={fanX} cy={-fanY} r={0.025} fill="var(--accent-soft)" />
      {/* Footplate under the soles, braced to the rail. */}
      {tube([(low[0] + high[0]) / 2, (low[1] + high[1]) / 2], [-0.3, 0.27], 0.035)}
      {tube(low, high, 0.045)}
      {/* Seat on its rollers. */}
      {[-0.07, 0.07].map((offset) => (
        <circle
          key={offset}
          cx={hip[0] + offset}
          cy={-MONORAIL_HEIGHT - 0.012}
          r={0.028}
          fill="var(--accent-soft)"
          stroke={JOINT}
          strokeWidth={0.014}
        />
      ))}
      {tube([hip[0] - 0.11, seat], [hip[0] + 0.11, seat], 0.05)}
      {/* Chain and the handle, seen end-on. */}
      <line
        x1={ROWER_CHAIN_PORT[0]}
        y1={-ROWER_CHAIN_PORT[1]}
        x2={grip[0]}
        y2={-grip[1]}
        stroke={JOINT}
        strokeWidth={0.016}
        strokeDasharray="0.022 0.008"
      />
      <circle cx={ROWER_CHAIN_PORT[0]} cy={-ROWER_CHAIN_PORT[1]} r={0.028} fill={JOINT} />
      <circle cx={grip[0]} cy={-grip[1]} r={0.042} fill={JOINT} />
    </g>
  )
}

/** Lat pulldown station: an upright frame with a high pulley, a seat under the
 * hips and a thigh pad over the thighs. `at` is the pulley. */
function LatPulldownMachine({ at, skeleton }: { at: Vec2; skeleton: Skeleton }) {
  const hip = skeleton.hip
  const knee = skeleton.sides.R.knee
  const hand = skeleton.sides.R.wrist
  const columnX = at[0] + 0.38
  const columnTop = at[1] + 0.06
  const seatTop = hip[1] - 0.09
  const seatFront = hip[0] - 0.2
  const seatBack = hip[0] + 0.24
  const padY = knee[1] + 0.1
  const padStart = knee[0] + 0.02
  const padPost = padStart + 0.24
  const frame = { stroke: JOINT, strokeWidth: 0.03, opacity: 0.65 }
  return (
    <g data-part="lat-pulldown">
      <line
        x1={padPost - 0.06}
        y1={0}
        x2={columnX + 0.2}
        y2={0}
        stroke={JOINT}
        strokeWidth={0.05}
        strokeLinecap="round"
      />
      <line x1={columnX} y1={0} x2={columnX} y2={-columnTop} {...frame} />
      <line x1={columnX} y1={-columnTop} x2={at[0]} y2={-at[1]} {...frame} />
      <circle cx={at[0]} cy={-at[1]} r={0.055} fill={JOINT} opacity={0.85} />
      <circle cx={at[0]} cy={-at[1]} r={0.02} fill="var(--surface)" opacity={0.6} />
      <line
        x1={at[0]}
        y1={-at[1]}
        x2={hand[0]}
        y2={-hand[1]}
        stroke={JOINT}
        strokeWidth={0.012}
        opacity={0.55}
      />
      <rect
        x={seatFront}
        y={-seatTop}
        width={seatBack - seatFront}
        height={0.07}
        rx={0.03}
        fill={JOINT}
        opacity={0.9}
      />
      <line x1={hip[0] + 0.06} y1={-seatTop + 0.07} x2={hip[0] + 0.06} y2={0} {...frame} />
      <rect
        x={padStart}
        y={-padY}
        width={0.34}
        height={0.07}
        rx={0.03}
        fill={JOINT}
        opacity={0.9}
      />
      <line x1={padPost} y1={-padY + 0.07} x2={padPost} y2={0} {...frame} />
    </g>
  )
}

/** Resistance band stretched between the hands. The hands nearly coincide in
 * the side view, so the band bows a little to stay visible. */
function Band({ skeleton }: { skeleton: Skeleton }) {
  const left = skeleton.sides.L.wrist
  const right = skeleton.sides.R.wrist
  const dx = right[0] - left[0]
  const dy = right[1] - left[1]
  const length = Math.hypot(dx, dy) || 1
  const control: Vec2 = [
    (left[0] + right[0]) / 2 - (dy / length) * 0.06,
    (left[1] + right[1]) / 2 + (dx / length) * 0.06,
  ]
  return (
    <g data-part="band">
      {/* The band runs across the view, so its end shows as a loop round the grip. */}
      <circle cx={left[0]} cy={-left[1]} r={0.045} fill="none" {...BAND} opacity={1} />
      <path
        d={`M ${left[0]} ${-left[1]} Q ${control[0]} ${-control[1]} ${right[0]} ${-right[1]}`}
        fill="none"
        {...BAND}
      />
    </g>
  )
}

/** Middle of the sole, where a loop band sits. */
function midFoot({ ankle, footTip }: SideSkeleton): Vec2 {
  return [(ankle[0] + footTip[0]) / 2, (ankle[1] + footTip[1]) / 2]
}

/** A loop band around both feet, in front of them so it stays visible. */
function FootBand({ skeleton }: { skeleton: Skeleton }) {
  const near = midFoot(skeleton.sides.L)
  const far = midFoot(skeleton.sides.R)
  return (
    <g data-part="band">
      <circle cx={near[0]} cy={-near[1]} r={0.05} fill="none" {...BAND} />
      <circle cx={far[0]} cy={-far[1]} r={0.05} fill="none" {...BAND} />
      <line x1={near[0]} y1={-near[1]} x2={far[0]} y2={-far[1]} {...BAND} />
    </g>
  )
}

/** Where an anchored band is tied. One pulled by the hands hangs from above. */
function BandAnchor({
  at,
  to,
  viewBox,
}: {
  at: Vec2
  to: 'hands' | 'foot' | 'ankle'
  viewBox: [number, number, number, number]
}) {
  return (
    <g data-part="band-anchor">
      {to !== 'foot' ? (
        <line
          x1={at[0]}
          y1={at[1] < 1.5 ? 0 : viewBox[1]}
          x2={at[0]}
          y2={-at[1]}
          stroke={JOINT}
          strokeWidth={0.025}
          opacity={0.4}
        />
      ) : null}
      <circle cx={at[0]} cy={-at[1]} r={0.03} fill={JOINT} opacity={0.8} />
    </g>
  )
}

/** The stretch of an anchored band, drawn in front of the body so it stays
 * visible when it runs along it. */
function AnchoredBand({
  at,
  to,
  skeleton,
}: {
  at: Vec2
  to: 'hands' | 'foot' | 'ankle'
  skeleton: Skeleton
}) {
  const { L, R } = skeleton.sides
  const sole: Vec2 = [(L.ankle[0] + L.footTip[0]) / 2, (L.ankle[1] + L.footTip[1]) / 2 - 0.09]
  const ends = to === 'hands' ? [R.wrist, L.wrist] : [to === 'ankle' ? L.ankle : sole]
  return (
    <g data-part="band">
      {ends.map((end, index) => (
        <line key={index} x1={at[0]} y1={-at[1]} x2={end[0]} y2={-end[1]} {...BAND} />
      ))}
    </g>
  )
}

const STAIR_RISE = 0.14
const STAIR_TREAD = 0.25
const STAIR_STEPS = 3

/** How far through a step the moving staircase is at loop time `t`. Eased over
 * quarters of the loop like the keys, so it stays under the standing foot. */
function stairTravel(t: number): number {
  const quarters = (t * 4) % 2
  const u = quarters % 1
  return (Math.floor(quarters) + u * u * (3 - 2 * u)) / 2
}

/** Moving staircase rising toward -x from `at` on the floor, one step per half
 * loop: the bottom step sinks away as a new one slides in at the top. */
function Stairs({ at, t }: { at: Vec2; t: number }) {
  const travel = stairTravel(t)
  const back = at[0] - STAIR_STEPS * STAIR_TREAD
  return (
    <g data-part="stairs" fill={JOINT} opacity={0.22}>
      {Array.from({ length: STAIR_STEPS + 1 }, (_, step) => {
        const front = at[0] - (step - travel) * STAIR_TREAD
        const left = Math.max(front - STAIR_TREAD, back)
        const height = (step + 1 - travel) * STAIR_RISE
        return front > left && height > 0 ? (
          <rect key={step} x={left} y={-at[1] - height} width={front - left} height={height} />
        ) : null
      })}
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
  t,
}: {
  prop: ExerciseProp
  skeleton: Skeleton
  first: Skeleton
  viewBox: [number, number, number, number]
  t: number
}) {
  switch (prop.kind) {
    case 'pullupBar':
      return <PullupBar at={first.sides[prop.grip ?? 'R'].wrist} viewBox={viewBox} />
    case 'parallelBars':
      return <ParallelBars at={first.sides.R.wrist} />
    case 'wall':
      return <Wall at={prop.at} viewBox={viewBox} />
    case 'cable':
      return <Cable at={prop.at} hand={skeleton.sides.R.wrist} />
    case 'legPress':
      return <LegPressMachine at={prop.at} skeleton={skeleton} />
    case 'legExtension':
      return <LegExtensionMachine skeleton={skeleton} />
    case 'calfRaise':
      return <CalfRaiseMachine skeleton={skeleton} />
    case 'wheel':
      return <Wheel at={skeleton.sides.R.wrist} />
    case 'pecDeck':
      // Drawn face on, by the front view.
      return null
    case 'rower':
      return <Rower skeleton={skeleton} t={t} />
    case 'rowStation':
      return <RowStation skeleton={first} />
    case 'legRoller':
      return <LegRoller skeleton={skeleton} />
    case 'latPulldown':
      return <LatPulldownMachine at={prop.at} skeleton={skeleton} />
    case 'elliptical':
      return <Elliptical skeleton={skeleton} />
    case 'rowMachine':
      return <RowMachine skeleton={skeleton} first={first} />
    case 'kneePad':
      return <KneePad skeleton={skeleton} viewBox={viewBox} />
    case 'anklePad':
      return <AnklePad skeleton={first} />
    case 'hipMachine':
      // Drawn face on, by the front view.
      return null
    case 'bike':
      return <Bike skeleton={skeleton} />
    case 'airBike':
      return <AirBike skeleton={skeleton} t={t} />
    case 'band':
      // Drawn over the near hand instead.
      return null
    case 'legBand':
    case 'footBand':
      // Drawn over the legs instead.
      return null
    case 'bandAnchor':
      return <BandAnchor at={prop.at} to={prop.to} viewBox={viewBox} />
    case 'bench':
      return <Bench at={prop.at} angle={prop.angle} length={prop.length} />
    case 'preacherBench':
      return <PreacherBench skeleton={first} />
    case 'stairs':
      return <Stairs at={prop.at} t={t} />
    case 'box':
      return <Box at={prop.at} height={prop.height} width={prop.width} />
    case 'table':
      return <Table at={prop.at} width={prop.width} />
    case 'rope':
      return <Rope skeleton={skeleton} t={t} />
    case 'ball':
      return <Ball at={skeleton.ball ?? skeleton.sides.R.wrist} />
    case 'barEnd':
      return <BarEnd at={skeleton.sides.R.wrist} />
    case 'chestPress':
      return <ChestPressMachine pivot={prop.pivot} skeleton={skeleton} first={first} />
    case 'anchoredBar':
      return <AnchoredBar at={prop.at} gripEnd={prop.gripEnd} skeleton={skeleton} />
  }
}

const BODY = 'var(--accent)'
/** One look for every elastic band. */
const BAND = {
  stroke: 'var(--ink)',
  strokeWidth: 0.028,
  strokeLinecap: 'round',
  opacity: 0.7,
} as const
const BODY_BEHIND = 'color-mix(in srgb, var(--accent) 55%, var(--surface))'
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

/** Heel, sole and toes, with a round edge so a pointed foot keeps some width. */
function Foot({ side }: { side: SideSkeleton }) {
  return (
    <polygon
      data-part="foot"
      points={footOutline(side)
        .map(([x, y]) => `${x},${-y}`)
        .join(' ')}
      fill={BODY}
      stroke={BODY}
      strokeWidth={0.03}
      strokeLinejoin="round"
    />
  )
}

/** End of the arm: open fingers, or a fist closed around a load or handle. */
function Hand({ at, tip, shape }: { at: Vec2; tip: Vec2; shape: HandShape }) {
  if (shape === 'fist') {
    const middle: Vec2 = [(at[0] + tip[0]) / 2, (at[1] + tip[1]) / 2]
    return (
      <g data-part="hand" data-shape="fist">
        <Limb from={at} to={middle} fromWidth={0.064} toWidth={0.052} color={BODY} />
        <circle cx={at[0]} cy={-at[1]} r={0.043} fill={BODY} />
      </g>
    )
  }
  return (
    <g data-part="hand" data-shape="open">
      <Limb from={at} to={tip} fromWidth={0.05} toWidth={0.03} color={BODY} />
      <circle cx={at[0]} cy={-at[1]} r={0.038} fill={BODY} />
    </g>
  )
}

function Side({
  skeleton,
  side,
  root,
  opacity,
  load,
  band,
  hand,
  flatFeet,
}: {
  skeleton: Skeleton
  side: SideSkeleton
  /** Shoulder joint the arm hangs from, offset when the chest twists. */
  root: Vec2
  opacity?: number
  load?: ExerciseAnimation['load']
  band?: ExerciseAnimation['band']
  hand: HandShape
  /** Seen from above, feet have no sole to show. */
  flatFeet?: boolean
}) {
  return (
    <g opacity={opacity}>
      <Limb from={skeleton.hip} to={side.knee} fromWidth={0.14} toWidth={0.1} color={BODY} />
      <Limb from={side.knee} to={side.ankle} fromWidth={0.1} toWidth={0.055} color={BODY} />
      {flatFeet ? (
        <Limb from={side.ankle} to={side.footTip} fromWidth={0.06} toWidth={0.04} color={BODY} />
      ) : (
        <Foot side={side} />
      )}
      <Limb from={root} to={side.elbow} fromWidth={0.085} toWidth={0.06} color={BODY} />
      <Limb from={side.elbow} to={side.wrist} fromWidth={0.06} toWidth={0.042} color={BODY} />
      <Hand at={side.wrist} tip={side.handTip} shape={hand} />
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
            x2={band === 'shoulders' ? root[0] : side.wrist[0]}
            y2={-(band === 'shoulders' ? root[1] : side.wrist[1])}
            {...BAND}
          />
        </g>
      ) : null}
    </g>
  )
}

/** A foot seen head on: a short block carrying on from the shin. A shin that
 * points at the viewer has no direction to follow, so the foot sits below it. */
function FrontFoot({ knee, ankle }: { knee: Vec2; ankle: Vec2 }) {
  const length = Math.hypot(ankle[0] - knee[0], ankle[1] - knee[1])
  const [x, y] =
    length > 0.1 ? [(ankle[0] - knee[0]) / length, (ankle[1] - knee[1]) / length] : [0, -1]
  const end: Vec2 = [ankle[0] + x * 0.045, ankle[1] + y * 0.045]
  return <Limb from={ankle} to={end} fromWidth={0.07} toWidth={0.1} color={BODY} />
}

function FrontFigure({
  skeleton,
  load,
  loadSide,
  hand,
  limbsInFront,
  shrugs,
}: {
  skeleton: FrontSkeleton
  load?: ExerciseAnimation['load']
  loadSide?: 'L' | 'R'
  hand: HandShape
  limbsInFront?: boolean
  shrugs?: boolean
}) {
  const hipZ = skeleton.hip[1]
  const sides = loadSide ? [loadSide] : (['L', 'R'] as const)
  // With limbs folded across the body, what lies behind them is shaded.
  const behind = limbsInFront ? BODY_BEHIND : BODY
  const drawLeg = (s: 'L' | 'R') => {
    const sx = s === 'L' ? 1 : -1
    const limb = skeleton.sides[s]
    // A thigh pointing at the viewer is nearly all knee: shading it would leave a
    // pale rim around the shin.
    const towardViewer = Math.hypot(limb.knee[0] - skeleton.hip[0] - 0.11 * sx, limb.knee[1] - hipZ)
    return (
      <g>
        <Limb
          from={[skeleton.hip[0] + 0.11 * sx, hipZ]}
          to={limb.knee}
          fromWidth={0.15}
          toWidth={0.1}
          color={towardViewer < 0.15 ? BODY : behind}
        />
        <Limb from={limb.knee} to={limb.ankle} fromWidth={0.1} toWidth={0.055} color={BODY} />
        <FrontFoot knee={limb.knee} ankle={limb.ankle} />
        <Joint at={limb.knee} radius={0.032} color={JOINT} />
      </g>
    )
  }
  const drawArm = (s: 'L' | 'R') => {
    const limb = skeleton.sides[s]
    return (
      <g>
        <Limb from={limb.armRoot} to={limb.elbow} fromWidth={0.09} toWidth={0.06} color={BODY} />
        <Limb from={limb.elbow} to={limb.wrist} fromWidth={0.06} toWidth={0.042} color={BODY} />
        <Hand at={limb.wrist} tip={limb.handTip} shape={hand} />
        <Joint at={limb.elbow} radius={0.026} color={JOINT} />
      </g>
    )
  }

  return (
    <>
      {limbsInFront ? null : drawLeg('R')}
      {limbsInFront ? null : drawArm('R')}
      <Limb
        from={skeleton.hip}
        to={skeleton.shoulder}
        fromWidth={0.26}
        toWidth={0.34}
        color={behind}
      />
      {/* Shoulder line, so shrugging shoulders take the torso up with them. */}
      {shrugs
        ? (['L', 'R'] as const).map((s) => (
            <Limb
              key={s}
              from={skeleton.shoulder}
              to={skeleton.sides[s].armRoot}
              fromWidth={0.13}
              toWidth={0.1}
              color={behind}
            />
          ))
        : null}
      <circle cx={skeleton.head[0]} cy={-skeleton.head[1]} r={0.09} fill={BODY} />
      {limbsInFront ? drawLeg('R') : null}
      {drawLeg('L')}
      {limbsInFront ? drawArm('R') : null}
      {drawArm('L')}
      {load === 'dumbbell-end'
        ? sides.map((s) => (
            <Dumbbell
              key={s}
              at={skeleton.sides[s].wrist}
              angle={dumbbellAngle(skeleton.sides[s].elbow, skeleton.sides[s].wrist)}
            />
          ))
        : load === 'dumbbell'
          ? sides.map((s) => <DumbbellEnd key={s} at={skeleton.sides[s].wrist} />)
          : load === 'kettlebell'
            ? sides.map((s) => <Kettlebell key={s} at={skeleton.sides[s].wrist} angle={0} />)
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
  const hand = handShape(animation)

  if (animation.view === 'front') {
    const bar = frontBarFor(animation)
    const front = frontSkeletonAt(animation, t)
    const cableHand = front.sides[animation.loadSide ?? 'R'].wrist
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
        {animation.props?.map((prop, index) =>
          prop.kind === 'wall' ? <Wall key={index} at={prop.at} viewBox={viewBox} /> : null,
        )}
        {bar ? <FrontPullupBar grip={bar.grip} height={bar.height} /> : null}
        {animation.props?.map((prop, index) =>
          prop.kind === 'pecDeck' ? (
            <PecDeckMachine key={index} seat={prop.seat} skeleton={front} />
          ) : prop.kind === 'hipMachine' ? (
            <HipMachine key={index} seat={prop.seat} skeleton={front} />
          ) : null,
        )}
        {/* Besides that bar only benches, bands, cables, walls, the pec deck and the hip machine are drawn face on; the other props are
            side-view shapes. */}
        {animation.props?.map((prop, index) =>
          prop.kind === 'bench' ? (
            <Bench key={index} at={prop.at} angle={prop.angle} length={prop.length} />
          ) : null,
        )}
        <FrontFigure
          skeleton={front}
          load={animation.load}
          loadSide={animation.loadSide}
          hand={hand}
          limbsInFront={animation.limbsInFront}
          shrugs={animation.keys.some((key) => key.shrug !== undefined)}
        />
        {animation.props?.some((prop) => prop.kind === 'band') ? (
          <line
            data-part="band"
            x1={front.sides.L.wrist[0]}
            y1={-front.sides.L.wrist[1]}
            x2={front.sides.R.wrist[0]}
            y2={-front.sides.R.wrist[1]}
            {...BAND}
          />
        ) : null}
        {animation.props?.map((prop, index) =>
          prop.kind === 'bandAnchor' ? (
            <g key={index}>
              <BandAnchor at={prop.at} to={prop.to} viewBox={viewBox} />
              <line
                data-part="band"
                x1={prop.at[0]}
                y1={-prop.at[1]}
                x2={front.sides.L.wrist[0]}
                y2={-front.sides.L.wrist[1]}
                {...BAND}
              />
            </g>
          ) : null,
        )}
        {animation.props?.some((prop) => prop.kind === 'legBand') ? (
          <line
            data-part="band"
            x1={front.sides.L.knee[0] + 0.04}
            y1={-front.sides.L.knee[1] - 0.06}
            x2={front.sides.R.knee[0] - 0.04}
            y2={-front.sides.R.knee[1] - 0.06}
            {...BAND}
          />
        ) : null}
        {animation.props?.map((prop, index) =>
          prop.kind === 'pecDeck' && prop.chestPad ? (
            <PecDeckChestPad key={index} seat={prop.seat} skeleton={front} />
          ) : prop.kind === 'hipMachine' ? (
            <HipMachinePads key={index} pads={prop.pads} skeleton={front} />
          ) : null,
        )}
        {/* A cable reaches its hand from in front of the body. */}
        {animation.props?.map((prop, index) =>
          prop.kind === 'cable' ? (
            <g key={index}>
              <Cable at={prop.at} hand={cableHand} />
              <BarEnd at={cableHand} />
            </g>
          ) : null,
        )}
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
      {animation.view === 'top' ? null : (
        <>
          <line
            x1={viewBox[0]}
            y1={0}
            x2={viewBox[0] + viewBox[2]}
            y2={0}
            stroke="var(--line)"
            strokeWidth={0.015}
          />
          <ellipse cx={shadowX} cy={0} rx={0.4} ry={0.05} fill={JOINT} opacity={0.08} />
        </>
      )}
      {animation.props?.map((prop, index) => (
        <Prop
          key={index}
          prop={prop}
          skeleton={skeleton}
          first={first ?? skeleton}
          viewBox={viewBox}
          t={t}
        />
      ))}
      <Side
        skeleton={skeleton}
        side={skeleton.sides.R}
        root={skeleton.shoulders.R}
        opacity={animation.view === 'top' ? 1 : 0.3}
        load={loadFor(animation, 'R')}
        band={animation.band === 'near' ? undefined : animation.band}
        hand={hand}
        flatFeet={animation.view === 'top'}
      />
      <Limb from={skeleton.hip} to={skeleton.spine} fromWidth={0.16} toWidth={0.14} color={BODY} />
      {/* The chest fans out to both shoulders, so a twist widens the ribcage. */}
      <Limb
        from={skeleton.spine}
        to={skeleton.ribs.R}
        fromWidth={0.15}
        toWidth={0.19}
        color={BODY}
      />
      <Limb
        from={skeleton.spine}
        to={skeleton.ribs.L}
        fromWidth={0.15}
        toWidth={0.19}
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
      <Joint
        at={[
          (skeleton.shoulders.L[0] + skeleton.shoulders.R[0]) / 2,
          (skeleton.shoulders.L[1] + skeleton.shoulders.R[1]) / 2,
        ]}
        radius={0.032}
        color={JOINT}
      />
      <Joint at={skeleton.hip} radius={0.04} color={JOINT} />
      {/* The near half of the rope passes in front of the body but under the
          gripping hand. */}
      <Side
        skeleton={skeleton}
        side={skeleton.sides.L}
        root={skeleton.shoulders.L}
        load={loadFor(animation, 'L')}
        band={animation.band}
        hand={hand}
        flatFeet={animation.view === 'top'}
      />
      {animation.props?.map((prop, index) =>
        prop.kind === 'band' ? (
          <Band key={index} skeleton={skeleton} />
        ) : prop.kind === 'footBand' ? (
          <FootBand key={index} skeleton={skeleton} />
        ) : null,
      )}
      {animation.props?.map((prop, index) =>
        prop.kind === 'bandAnchor' ? (
          <AnchoredBand key={index} at={prop.at} to={prop.to} skeleton={skeleton} />
        ) : null,
      )}
      {/* A fixed reference for the ribcage moving between the shoulder blades. */}
      {animation.keys.some((key) => key.scapula !== undefined) ? (
        <Joint at={skeleton.shoulders.L} radius={0.032} color={JOINT} />
      ) : null}
      {/* The near plate is in front of the lifter, so it covers the body in side view. */}
      {skeleton.bar !== null ? <Barbell at={skeleton.bar} /> : null}
      {animation.load === 'kettlebell' ? (
        <Kettlebell
          at={skeleton.sides[animation.loadSide ?? 'R'].wrist}
          angle={
            animation.loadUpright
              ? 0
              : forearmAngle(
                  skeleton.sides[animation.loadSide ?? 'R'].elbow,
                  skeleton.sides[animation.loadSide ?? 'R'].wrist,
                ) - 90
          }
        />
      ) : null}
    </svg>
  )
}
