/**
 * The little formatting a description can have: paragraphs, lists of lines that start with `- `, and
 * `**bold**`. Everything else is shown as it was typed.
 */
export type TextSpan = { text: string; bold: boolean }

export type TextBlock =
  /** The line breaks of a paragraph stay in its text. */
  { kind: 'paragraph'; spans: TextSpan[] } | { kind: 'list'; items: TextSpan[][] }

function parseSpans(text: string): TextSpan[] {
  // The group makes split() put what is bold in the odd places.
  return text
    .split(/\*\*(\S|\S[^\n]*?\S)\*\*/)
    .map((part, index) => ({ text: part, bold: index % 2 === 1 }))
    .filter((span) => span.text !== '')
}

export function parseFormattedText(text: string): TextBlock[] {
  const blocks: TextBlock[] = []
  let paragraph: string[] = []
  let items: TextSpan[][] = []

  function close() {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', spans: parseSpans(paragraph.join('\n')) })
    }
    if (items.length > 0) {
      blocks.push({ kind: 'list', items })
    }
    paragraph = []
    items = []
  }

  for (const line of text.split(/\r?\n/).map((each) => each.trim())) {
    const item = /^- +(.+)$/.exec(line)?.[1]
    if (item) {
      if (paragraph.length > 0) close()
      items.push(parseSpans(item))
    } else if (line === '') {
      close()
    } else {
      if (items.length > 0) close()
      paragraph.push(line)
    }
  }
  close()
  return blocks
}

/** The same words without the marks, for searching and for places that show plain text. */
export function withoutFormatting(text: string): string {
  const plain = (spans: TextSpan[]) => spans.map((span) => span.text).join('')
  return parseFormattedText(text)
    .map((block) =>
      block.kind === 'list' ? block.items.map(plain).join('\n') : plain(block.spans),
    )
    .join('\n')
}
