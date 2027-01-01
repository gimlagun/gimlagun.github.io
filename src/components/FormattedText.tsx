import { useMemo } from 'react'
import { parseFormattedText, type TextSpan } from '@/lib/formattedText'

function Spans({ spans }: { spans: TextSpan[] }) {
  return spans.map(({ text, bold }, index) =>
    bold ? (
      <strong key={index} className="font-semibold text-ink">
        {text}
      </strong>
    ) : (
      text
    ),
  )
}

/** A routine's description, with its paragraphs, lists and bold words (`src/lib/formattedText.ts`). */
export function FormattedText({ text, className = '' }: { text: string; className?: string }) {
  const blocks = useMemo(() => parseFormattedText(text), [text])

  return (
    <div className={`flex flex-col gap-3 break-words ${className}`}>
      {blocks.map((block, index) =>
        block.kind === 'list' ? (
          <ul key={index} className="flex list-disc flex-col gap-2 pl-5">
            {block.items.map((spans, item) => (
              <li key={item}>
                <Spans spans={spans} />
              </li>
            ))}
          </ul>
        ) : (
          <p key={index} className="whitespace-pre-line">
            <Spans spans={block.spans} />
          </p>
        ),
      )}
    </div>
  )
}
