import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

type Picture = { src: string; sizes: string; type: string; label?: string }
type Manifest = {
  id: string
  lang: string
  description: string
  icons: Picture[]
  shortcuts: { name: string; url: string; icons: Picture[] }[]
  screenshots: Picture[]
}

const read = (file: string) => JSON.parse(readFileSync(`public/${file}`, 'utf8')) as Manifest
const manifests = {
  en: read('manifest.webmanifest'),
  es: read('manifest.es.webmanifest'),
  eu: read('manifest.eu.webmanifest'),
}

/** A manifest without its texts, which must be the same in every language. */
const withoutTexts = ({ shortcuts, screenshots, ...rest }: Manifest) => ({
  ...rest,
  lang: '',
  description: '',
  shortcuts: shortcuts.map((shortcut) => ({ ...shortcut, name: '' })),
  screenshots: screenshots.map((shot) => ({
    ...shot,
    label: '',
    src: shot.src.replace(/-\w+\.png$/, ''),
  })),
})

describe.each(Object.entries(manifests))('the manifest in %s', (language, manifest) => {
  it('is the app that people installed before it had an id', () => {
    // Without an id it came from start_url. Any other value would be a second app.
    expect(manifest.id).toBe('/routines')
  })

  it('differs from the English one only in its texts', () => {
    expect(manifest.lang).toBe(language)
    expect(withoutTexts(manifest)).toEqual(withoutTexts(manifests.en))
    for (const { src } of manifest.screenshots)
      expect(src).toMatch(new RegExp(`-${language}\\.png$`))
  })

  it('names pictures that exist, with their real size', () => {
    const pictures = [
      ...manifest.icons,
      ...manifest.screenshots,
      ...manifest.shortcuts.flatMap(({ icons }) => icons),
    ]
    for (const { src, sizes, type } of pictures) {
      expect(existsSync(`public/${src}`), src).toBe(true)
      if (type !== 'image/png') continue
      // The width and height of a PNG are at bytes 16 and 20.
      const base64 = readFileSync(`public/${src}`, 'base64')
      const bytes = Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0))
      const view = new DataView(bytes.buffer)
      expect(`${view.getUint32(16)}x${view.getUint32(20)}`, src).toBe(sizes)
    }
  })
})
