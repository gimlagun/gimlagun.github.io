import { describe, expect, it } from 'vitest'
import { buildIssueUrl, feedbackContext, feedbackRepoUrl } from './feedback'

function issueParams(url: string): URLSearchParams {
  return new URL(url).searchParams
}

describe('buildIssueUrl', () => {
  it('opens the new-issue page with the feedback prefilled', () => {
    const url = buildIssueUrl({
      kind: 'bug',
      title: '  Crash on save  ',
      details: '  It crashes when I save.  ',
    })

    expect(url.startsWith(`${feedbackRepoUrl}/issues/new?`)).toBe(true)
    const params = issueParams(url)
    expect(params.get('title')).toBe('Crash on save')
    expect(params.get('body')).toBe('It crashes when I save.')
    expect(params.get('labels')).toBe('bug')
  })

  it('maps ideas to the enhancement label and leaves other feedback unlabeled', () => {
    expect(
      issueParams(buildIssueUrl({ kind: 'idea', title: 'A', details: 'B' })).get('labels'),
    ).toBe('enhancement')
    expect(
      issueParams(buildIssueUrl({ kind: 'other', title: 'A', details: 'B' })).get('labels'),
    ).toBeNull()
  })

  it('appends the technical context under a separator', () => {
    const body = issueParams(
      buildIssueUrl({
        kind: 'bug',
        title: 'A',
        details: 'B',
        context: ['Language: es', 'Screen: 390 × 844'],
      }),
    ).get('body')

    expect(body).toBe('B\n\n---\n\n**Context**\n\n- Language: es\n- Screen: 390 × 844')
  })
})

describe('feedbackContext', () => {
  it('describes the language, screen and browser without personal data', () => {
    const lines = feedbackContext()

    expect(lines[0]).toBe('Language: en')
    expect(lines.some((line) => line.startsWith('Screen: '))).toBe(true)
    expect(lines.some((line) => line.startsWith('Browser: '))).toBe(true)
  })
})
