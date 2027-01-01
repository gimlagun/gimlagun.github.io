import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { blockPrescription } from '@/lib/routineForm'
import type { Block } from '@/lib/blockModel'
import { BlockNames } from './BlockNames'

/** The whole routine at a glance, beside the form when there is room. */
export function BlockOutline({
  blocks,
  openId,
  onOpen,
}: {
  blocks: Block[]
  openId: string | null
  onOpen: (blockId: string) => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()

  return (
    <nav aria-label={t('editor.outline')} className="hidden xl:block">
      <ol className="sticky top-24 flex max-h-[calc(100dvh-14rem)] flex-col gap-1 overflow-y-auto p-1">
        {blocks.map((block, index) => (
          <li key={block.id}>
            <button
              type="button"
              onClick={() => onOpen(block.id)}
              aria-current={openId === block.id ? 'true' : undefined}
              className={`flex min-h-11 w-full gap-2 rounded-lg px-3 py-2 text-left text-detail transition-colors hover:bg-surface-raised ${
                openId === block.id ? 'bg-accent-soft' : ''
              }`}
            >
              <span className="text-ink-muted tabular-nums">{index + 1}</span>
              <span className="min-w-0">
                <span className="block font-medium break-words">
                  <BlockNames block={block} />
                </span>
                <span className="block text-detail break-words text-ink-muted">
                  {blockPrescription(block, unit, t)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </nav>
  )
}
