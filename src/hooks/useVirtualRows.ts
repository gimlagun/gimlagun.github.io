import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { virtualRange, type VirtualRange } from '@/lib/virtualList'

/** Height used before the list has been measured (jsdom reports 0). */
const FALLBACK_VIEWPORT_HEIGHT = 800

type VirtualRows<T extends HTMLElement> = {
  /** Callback ref for the scrolling element; it may attach, detach or be replaced at any time. */
  ref: (node: T | null) => void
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
  const [node, ref] = useState<T | null>(null)
  const { overscan, resetKey } = options
  const [viewport, setViewport] = useState({ scrollTop: 0, height: 0 })

  const measure = useCallback(() => {
    if (!node) {
      return
    }

    setViewport((previous) =>
      previous.scrollTop === node.scrollTop && previous.height === node.clientHeight
        ? previous
        : { scrollTop: node.scrollTop, height: node.clientHeight },
    )
  }, [node])

  // Measure and observe every element that gets attached, including a replacement.
  useLayoutEffect(() => {
    if (!node) {
      return
    }

    measure()

    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    observer?.observe(node)
    window.addEventListener('resize', measure)

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [node, measure])

  // A new result list starts at the top, not where the previous one was left. An element that only
  // replaced another keeps its position: the caller may have scrolled it back to a row.
  const shownKey = useRef(resetKey)
  useLayoutEffect(() => {
    if (!node || shownKey.current === resetKey) {
      return
    }

    shownKey.current = resetKey
    node.scrollTop = 0
    measure()
  }, [resetKey, node, measure])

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
