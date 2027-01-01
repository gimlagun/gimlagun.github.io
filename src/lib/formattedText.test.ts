import { describe, expect, it } from 'vitest'
import { parseFormattedText, withoutFormatting } from './formattedText'

describe('parseFormattedText', () => {
  it('reads paragraphs, lists and bold words', () => {
    expect(parseFormattedText('For **everybody**.\n\n- **When:** today\n- Later')).toEqual([
      {
        kind: 'paragraph',
        spans: [
          { text: 'For ', bold: false },
          { text: 'everybody', bold: true },
          { text: '.', bold: false },
        ],
      },
      {
        kind: 'list',
        items: [
          [
            { text: 'When:', bold: true },
            { text: ' today', bold: false },
          ],
          [{ text: 'Later', bold: false }],
        ],
      },
    ])
  })

  it('keeps the line breaks people type, and starts a list without an empty line', () => {
    expect(parseFormattedText('One\r\nTwo\n- Three\nFour')).toEqual([
      { kind: 'paragraph', spans: [{ text: 'One\nTwo', bold: false }] },
      { kind: 'list', items: [[{ text: 'Three', bold: false }]] },
      { kind: 'paragraph', spans: [{ text: 'Four', bold: false }] },
    ])
  })

  it('leaves everything else as it was typed', () => {
    for (const text of [
      '5 - 3',
      '-5 kg',
      '2 ** 3 ** 4',
      '**open',
      '****',
      '<b>a</b>',
      '# A',
      '-',
    ]) {
      expect(parseFormattedText(text), text).toEqual([
        { kind: 'paragraph', spans: [{ text, bold: false }] },
      ])
    }
    expect(parseFormattedText(' \n\n ')).toEqual([])
  })
})

describe('withoutFormatting', () => {
  it('keeps the words and drops the marks', () => {
    expect(withoutFormatting('For **all**.\n\n- **When:** today\n- Later')).toBe(
      'For all.\nWhen: today\nLater',
    )
  })
})
