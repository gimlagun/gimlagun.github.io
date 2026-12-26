// @vitest-environment node
import { describe, expect, it } from 'vitest'
import html from '../index.html?raw'
import { libraryRoutineHtml } from './libraryPages'

describe('library routine pages', () => {
  it('describes the routine in the preview tags and keeps the rest of the page', () => {
    const page = libraryRoutineHtml(html, {
      id: 'push-pull',
      name: { en: 'Push & pull', es: '', eu: '' },
      description: { en: 'The "big" lifts for $1.', es: '', eu: '' },
    })

    expect(page).toMatch(/property="og:title"\s+content="Push &amp; pull · Gimlagun"/)
    expect(page).toMatch(
      /property="og:description"\s+content="The &quot;big&quot; lifts for \$1\."/,
    )
    expect(page).toMatch(/name="description"\s+content="The &quot;big&quot; lifts for \$1\."/)
    expect(page).toContain('content="https://gimlagun.github.io/library/push-pull"')
    expect(page).toContain('content="https://gimlagun.github.io/library/push-pull.png"')
    expect(page).toContain('<div id="root"></div>')
  })

  it('fails when index.html loses a preview tag', () => {
    const routine = {
      id: 'a',
      name: { en: '', es: '', eu: '' },
      description: { en: '', es: '', eu: '' },
    }
    expect(() => libraryRoutineHtml('<html></html>', routine)).toThrow('index.html has no')
  })
})
