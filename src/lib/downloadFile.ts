/** Hands the browser a file made in the app, to save it on the device. */
export function downloadFile(filename: string, content: BlobPart, type: string): void {
  if (typeof document === 'undefined') {
    return
  }

  const url = URL.createObjectURL(new Blob([content], { type }))
  const anchor = document.createElement('a')

  anchor.href = url
  anchor.download = filename
  document.body.append(anchor)
  anchor.click()
  anchor.remove()

  URL.revokeObjectURL(url)
}
