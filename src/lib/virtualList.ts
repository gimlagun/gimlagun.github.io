export type VirtualRange = { start: number; end: number }

/**
 * The slice of fixed-height rows to render for a scroll position. Rows before
 * and after the range are replaced by two spacer rows of the right height, so
 * the list keeps its full scrollable size with only a screenful of DOM.
 */
export function virtualRange(options: {
  count: number
  scrollTop: number
  viewportHeight: number
  rowHeight: number
  overscan?: number
}): VirtualRange {
  const { count, scrollTop, viewportHeight, rowHeight } = options
  const overscan = options.overscan ?? 8

  if (count <= 0 || rowHeight <= 0) {
    return { start: 0, end: Math.max(count, 0) }
  }

  // Clamped so an overscrolled or just-shrunken list still renders its last rows.
  const firstVisible = Math.min(
    Math.floor(Math.max(scrollTop, 0) / rowHeight),
    Math.max(count - 1, 0),
  )
  // +1 because the last visible row is usually cut in half.
  const visible = Math.ceil(Math.max(viewportHeight, 0) / rowHeight) + 1
  const start = Math.max(firstVisible - overscan, 0)
  const end = Math.min(firstVisible + visible + overscan, count)

  return { start, end }
}
