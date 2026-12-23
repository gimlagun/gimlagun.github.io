import { useTranslation } from 'react-i18next'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { blockPrescription, blockTitle } from '@/lib/routineForm'
import type { RoutineBlock } from '@/lib/routines'

/** The whole routine at a glance, beside the form when there is room. */
export function BlockOutline({
  blocks,
  openId,
  onOpen,
}: {
  blocks: RoutineBlock[]
  openId: string | null
  onOpen: (blockId: string) => void
}) {
  const { t, i18n } = useTranslation()
  const unit = useWeightUnit()
  const language = i18n.resolvedLanguage ?? i18n.language

  return (
    <nav aria-label={t('editor.outline')} className="hidden xl:block">
      <ol className="sticky top-24 flex max-h-[calc(100dvh-14rem)] flex-col gap-1 overflow-y-auto p-1">
        {blocks.map((block, index) => (
          <li key={block.id}>
            <button
              type="button"
              onClick={() => onOpen(block.id)}
              aria-current={openId === block.id ? 'true' : undefined}
              className={`flex min-h-11 w-full gap-2 rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-surface-raised ${
                openId === block.id ? 'bg-accent-soft' : ''
              }`}
            >
              <span className="text-ink-muted tabular-nums">{index + 1}</span>
              <span className="min-w-0">
                <span className="block truncate font-medium">
                  {blockTitle(block, language) || t('editor.unnamed')}
                </span>
                <span className="block truncate text-xs text-ink-muted">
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
