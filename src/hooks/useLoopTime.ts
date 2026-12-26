import { useEffect, useState } from 'react'

const FRAMES_PER_SECOND = 24

export function usePrefersReducedMotion(): boolean {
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

/**
 * Where an animation of `frames` frames is in its loop, in [0, 1). It stays at `fixed` when that is
 * given, and at `still` for people who prefer reduced motion.
 */
export function useLoopTime(frames: number, fixed?: number, still = 0): number {
  const reduced = usePrefersReducedMotion()
  const [frame, setFrame] = useState(0)
  const moving = fixed === undefined && !reduced

  useEffect(() => {
    if (!moving) {
      return
    }

    let raf = 0
    const start = performance.now()
    const tick = (now: number) => {
      const elapsed = Math.max(0, now - start) / 1000
      setFrame(Math.floor(elapsed * FRAMES_PER_SECOND) % frames)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [frames, moving])

  return fixed ?? (reduced ? still : frame / frames)
}
