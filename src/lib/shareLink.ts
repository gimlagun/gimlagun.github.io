import { currentLanguage } from './locale'
import { publicAddress } from './publicAddress'

/** The address of a library routine, in the language of the app. It opens the library's own version. */
export function libraryRoutineUrl(libraryId: string): string {
  const path = `/library/${encodeURIComponent(libraryId)}`
  return new URL(publicAddress(path, currentLanguage()), window.location.origin).href
}

export async function copyLink(url: string): Promise<'copied' | 'failed'> {
  // The DOM types promise it, but some browsers and webviews lack it.
  const { clipboard } = navigator as Partial<Pick<Navigator, 'clipboard'>>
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

/**
 * Hands a link to the share sheet, or copies it where there is none. `failed` means neither
 * worked, so the link has to be shown.
 */
export async function shareLink(
  title: string,
  url: string,
): Promise<'shared' | 'cancelled' | 'copied' | 'failed'> {
  const { share } = navigator as Partial<Pick<Navigator, 'share'>>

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

  return copyLink(url)
}
