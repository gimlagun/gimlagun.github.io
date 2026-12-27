import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { useCopyRoutine } from '@/hooks/useCopyRoutine'
import type { RoutineInput } from '@/lib/routines'
import { secondaryButton } from '@/lib/styles'
import { RoutineBlockSummary } from './RoutineBlockSummary'

/** The blocks of a library routine: only to read, with the way to a copy the user can change. */
export function LibraryRoutineBlocks({ routine }: { routine: RoutineInput }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const copyRoutine = useCopyRoutine()

  function handleCopy() {
    const copy = copyRoutine(routine)
    void navigate(`/routines/${copy.id}`, { state: { added: true } })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm">
        <p className="min-w-0 flex-1 basis-60">{t('library.readOnly')}</p>
        <button type="button" onClick={handleCopy} className={secondaryButton}>
          {t('library.makeCopy')}
        </button>
      </div>
      {routine.blocks.map((block) => (
        <RoutineBlockSummary key={block.id} block={block} />
      ))}
    </div>
  )
}
