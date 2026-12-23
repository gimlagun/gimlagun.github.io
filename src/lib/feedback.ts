import { currentLanguage } from './locale'

/**
 * The project's GitHub home. The app is static and holds no credentials, so
 * feedback can only open GitHub's prefilled new-issue page: the issue itself is
 * created by the user on GitHub.
 */
export const feedbackRepoUrl = 'https://github.com/gimlagun/gimlagun.github.io'

export type FeedbackKind = 'bug' | 'idea' | 'other'

// Labels from GitHub's default set; a label that does not exist is ignored.
const kindLabels: Record<FeedbackKind, string | null> = {
  bug: 'bug',
  idea: 'enhancement',
  other: null,
}

/** Technical context the user can attach: nothing personal, nothing stored. */
export function feedbackContext(): string[] {
  const lines = [`Language: ${currentLanguage()}`]

  if (typeof window !== 'undefined') {
    lines.push(`Screen: ${window.innerWidth} × ${window.innerHeight}`)
  }
  if (typeof navigator !== 'undefined' && navigator.userAgent) {
    lines.push(`Browser: \`${navigator.userAgent}\``)
  }

  return lines
}

/** GitHub's new-issue page with the feedback prefilled in the query string. */
export function buildIssueUrl({
  kind,
  title,
  details,
  context = [],
}: {
  kind: FeedbackKind
  title: string
  details: string
  context?: readonly string[]
}): string {
  const url = new URL(`${feedbackRepoUrl}/issues/new`)
  url.searchParams.set('title', title.trim())

  const body = [details.trim()]
  if (context.length > 0) {
    body.push('', '---', '', '**Context**', '', ...context.map((line) => `- ${line}`))
  }
  url.searchParams.set('body', body.join('\n'))

  const label = kindLabels[kind]
  if (label !== null) {
    url.searchParams.set('labels', label)
  }

  return url.toString()
}
