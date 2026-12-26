/** The address of a library routine. It opens the library's own version on any device. */
export function libraryRoutineUrl(libraryId: string): string {
  return new URL(`/library/${encodeURIComponent(libraryId)}`, window.location.origin).href
}

/**
 * Hands a link to the share sheet, or copies it where there is none. `failed` means neither
 * worked, so the link has to be shown.
 */
export async function shareLink(
  title: string,
  url: string,
): Promise<'shared' | 'cancelled' | 'copied' | 'failed'> {
  // The DOM types promise both, but some browsers and webviews lack them.
  const { share, clipboard } = navigator as Partial<Pick<Navigator, 'share' | 'clipboard'>>

  if (share) {
    try {
      await share.call(navigator, { title, url })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return 'cancelled'
      }
    }
  }

  if (!clipboard) {
    return 'failed'
  }

  try {
    await clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
