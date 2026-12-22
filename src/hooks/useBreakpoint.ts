import { useEffect, useState } from 'react'

export type Breakpoint = 'mobile' | 'tablet' | 'desktop' | 'display'

const QUERIES: ReadonlyArray<readonly [Breakpoint, string]> = [
  ['display', '(min-width: 120rem)'],
  ['desktop', '(min-width: 64rem)'],
  ['tablet', '(min-width: 48rem)'],
  ['mobile', '(min-width: 0rem)'],
]

function currentBreakpoint(): Breakpoint {
  if (typeof window === 'undefined') {
    return 'mobile'
  }

  return QUERIES.find(([, query]) => window.matchMedia(query).matches)?.[0] ?? 'mobile'
}

/**
 * Reports the active layout bucket so components can branch in JS when CSS
 * alone is not enough (for example, choosing a compact chart variant).
 * Prefer Tailwind's responsive variants for plain styling.
 */
export function useBreakpoint(): Breakpoint {
  const [breakpoint, setBreakpoint] = useState<Breakpoint>(currentBreakpoint)

  useEffect(() => {
    const lists = QUERIES.map(([, query]) => window.matchMedia(query))
    const update = () => setBreakpoint(currentBreakpoint())

    lists.forEach((list) => list.addEventListener('change', update))
    return () => lists.forEach((list) => list.removeEventListener('change', update))
  }, [])

  return breakpoint
}
