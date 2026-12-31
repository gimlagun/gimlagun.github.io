import { useTranslation } from 'react-i18next'
import { Chevron } from '@/components/Chevron'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import {
  blockLegendKeys,
  blockPanelId,
  blockPrescription,
  blockTitle,
  blockToggleId,
} from '@/lib/routineForm'
import type { Block } from '@/lib/blockModel'
import { blockPreset } from '@/lib/blockPreset'
import { dangerButton, iconButton } from '@/lib/styles'
import { BlockFields } from './BlockFields'

/** One block of the editor: a one-line summary that opens into its fields. */
export function BlockCard({
  block,
  index,
  count,
  open,
  onToggle,
  onChange,
  onMove,
  onRemove,
}: {
  block: Block
  index: number
  count: number
  open: boolean
  onToggle: () => void
  onChange: (block: Block) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
}) {
  const { t, i18n } = useTranslation()
  const unit = useWeightUnit()
  const legend = t(blockLegendKeys[blockPreset(block)], { number: index + 1 })
  const title = blockTitle(block, i18n.resolvedLanguage ?? i18n.language)
  // Every block has the same buttons, so their names say which block they act on.
  const label = title ? `${legend}, ${title}` : legend

  return (
    <li className="scroll-mt-24 rounded-2xl border border-line bg-surface-raised">
      <div className="flex items-center gap-1.5 p-3 sm:p-4">
        <h3 className="min-w-0 flex-1">
          <button
            id={blockToggleId(block.id)}
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-controls={blockPanelId(block.id)}
            className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg text-left"
          >
            <span className="min-w-0">
              <span className="block truncate text-detail font-semibold text-ink-muted">
                {legend} · {blockPrescription(block, unit, t)}
              </span>
              <span className="block truncate font-medium">{title || t('editor.unnamed')}</span>
            </span>
            <Chevron open={open} />
          </button>
        </h3>
        <button
          id={`${block.id}-up`}
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          aria-label={`${t('editor.moveUp')}: ${label}`}
          className={`${iconButton} shrink-0`}
        >
          ↑
        </button>
        <button
          id={`${block.id}-down`}
          type="button"
          onClick={() => onMove(1)}
          disabled={index === count - 1}
          aria-label={`${t('editor.moveDown')}: ${label}`}
          className={`${iconButton} shrink-0`}
        >
          ↓
        </button>
      </div>

      {open ? (
        <div
          id={blockPanelId(block.id)}
          role="group"
          aria-label={legend}
          className="flex flex-col gap-4 border-t border-line p-4 sm:p-5"
        >
          <BlockFields block={block} onChange={onChange} />
          <button
            type="button"
            onClick={onRemove}
            aria-label={`${t('editor.removeBlock')}: ${label}`}
            className={`${dangerButton} self-start`}
          >
            {t('editor.removeBlock')}
          </button>
        </div>
      ) : null}
    </li>
  )
}
