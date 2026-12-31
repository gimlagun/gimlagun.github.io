import { useEffect, useState } from 'react'
import {
  canPerform,
  FRAMES_PER_SECOND,
  poseNow,
  type Performance,
  type PerformedPose,
} from '@/lib/character/performance'
import type { CharacterScene } from '@/lib/character/scene'

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(
    () =>
      // Written as HTML, nothing moves.
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReduced(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return reduced
}

/**
 * The pose of a figure whose loop has `frames` frames. It follows `performance` when there is one
 * and the scene can, and otherwise loops from the moment it appears. It stays at `fixed` when that
 * is given, and people who prefer reduced motion only see the still pose and the start position.
 */
export function useFigurePose(
  scene: CharacterScene,
  frames: number,
  { fixed, performance }: { fixed?: number; performance?: Performance },
): PerformedPose {
  const reduced = usePrefersReducedMotion()
  const [appearedAt] = useState(() => Date.now())
  const loopSeconds = frames / FRAMES_PER_SECOND

  // As text, so that a new object with the same content does not start the effect again.
  const follows = performance && performance.task.kind !== 'loop' && canPerform(scene)
  const key = JSON.stringify(
    follows
      ? performance
      : {
          task: { kind: 'loop', side: performance?.task.side ?? null },
          startedAt: appearedAt,
          frozenAt: null,
        },
  )
  const poseAt = (current: string, now: number) =>
    poseNow(scene, loopSeconds, JSON.parse(current) as Performance, now)

  const [drawn, setDrawn] = useState(() => ({ key, pose: poseAt(key, Date.now()) }))
  // Another task is shown at once, not a frame later.
  let pose = drawn.pose
  if (drawn.key !== key) {
    pose = poseAt(key, Date.now())
    setDrawn({ key, pose })
  }

  useEffect(() => {
    const current = JSON.parse(key) as Performance
    if (fixed !== undefined || current.frozenAt !== null) {
      return
    }

    let raf = 0
    const tick = () => {
      const next = poseNow(scene, loopSeconds, current, Date.now())
      setDrawn((last) =>
        last.key === key &&
        last.pose.t === next.t &&
        last.pose.flipped === next.flipped &&
        last.pose.moving === next.moving
          ? last
          : { key, pose: next },
      )
      // Without movement there is nothing to follow in a loop.
      if (!reduced || current.task.kind !== 'loop') {
        raf = requestAnimationFrame(tick)
      }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [scene, loopSeconds, key, fixed, reduced])

  if (fixed !== undefined) {
    return { t: fixed, flipped: false, moving: false }
  }

  return reduced && pose.moving ? { ...pose, t: scene.still } : pose
}
