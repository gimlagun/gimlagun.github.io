import { useEffect, useState, type RefObject } from 'react'

/** Whether the element is still further down than the screen shows. Never true where it cannot be told. */
export function useBelowView(ref: RefObject<Element | null>): boolean {
  const [below, setBelow] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element || !('IntersectionObserver' in window)) {
      return
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)
        setBelow(entry ? !entry.isIntersecting && entry.boundingClientRect.top > 0 : false)
      },
      // What the bars at the bottom cover is not seen.
      { rootMargin: '0px 0px -160px 0px' },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return below
}
