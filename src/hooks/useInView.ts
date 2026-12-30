import { useEffect, useState, type RefObject } from 'react'

/** Whether the element is on the screen or about to be. Always true where it cannot be told. */
export function useInView(ref: RefObject<Element | null>): boolean {
  const [inView, setInView] = useState(
    () => typeof window !== 'undefined' && !('IntersectionObserver' in window),
  )

  useEffect(() => {
    const element = ref.current
    if (!element || !('IntersectionObserver' in window)) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => setInView(entries.at(-1)?.isIntersecting ?? false),
      { rootMargin: '200px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return inView
}
