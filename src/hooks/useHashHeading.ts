import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

/** For a heading that links point at: with its id in the address, the page opens there. */
export function useHashHeading(id: string) {
  const { hash } = useLocation()
  const ref = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (hash === `#${id}`) {
      ref.current?.scrollIntoView()
      ref.current?.focus({ preventScroll: true })
    }
  }, [hash, id])

  return ref
}
