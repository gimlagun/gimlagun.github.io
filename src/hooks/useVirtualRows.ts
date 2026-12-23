import { useCallback, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { virtualRange, type VirtualRange } from '@/lib/virtualList'

/** Height used before the list has been measured (jsdom reports 0). */
const FALLBACK_VIEWPORT_HEIGHT = 800

type VirtualRows<T extends HTMLElement> = {
  ref: RefObject<T | null>
  range: VirtualRange
  onScroll: () => void
}

/**
 * Renders only the rows around the visible part of a fixed-height list.
 * Pass a `resetKey` that changes with the list contents to jump back to the top.
 */
export function useVirtualRows<T extends HTMLElement>(
  count: number,
  rowHeight: number,
  options: { overscan?: number; resetKey?: string } = {},
): VirtualRows<T> {
  const ref = useRef<T | null>(null)
  const { overscan, resetKey } = options
  const [viewport, setViewport] = useState({ scrollTop: 0, height: 0 })

  const measure = useCallback(() => {
    const node = ref.current
    if (!node) {
      return
    }

    setViewport((previous) =>
      previous.scrollTop === node.scrollTop && previous.height === node.clientHeight
        ? previous
        : { scrollTop: node.scrollTop, height: node.clientHeight },
    )
  }, [])

  useLayoutEffect(() => {
    measure()

    const node = ref.current
    if (!node) {
      return
    }

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(node)
    window.addEventListener('resize', measure)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [measure])

  // A new result list starts at the top, not where the previous one was left.
  useLayoutEffect(() => {
    const node = ref.current
    if (!node) {
      return
    }

    node.scrollTop = 0
    measure()
  }, [resetKey, measure])

  return {
    ref,
    range: virtualRange({
      count,
      scrollTop: viewport.scrollTop,
      viewportHeight: viewport.height || FALLBACK_VIEWPORT_HEIGHT,
      rowHeight,
      overscan,
    }),
    onScroll: measure,
  }
}
