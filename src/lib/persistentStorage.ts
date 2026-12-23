/**
 * Asks the browser not to evict the app data under storage pressure. Best
 * effort: unsupported or refused requests change nothing.
 */
export function requestPersistentStorage(): void {
  if (typeof navigator === 'undefined') {
    return
  }

  void navigator.storage?.persist?.().catch(() => {})
}
