import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { libraryRoutine } from '@/data/defaultRoutines'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { blocksChanged, originalBlocks } from '@/lib/libraryVersion'
import { plansUsingRoutine } from '@/lib/plans'
import type { Routine, RoutineBlock } from '@/lib/routines'
import { TailorBlocks, UndoLine, YourVersionRow } from './TailorBlocks'

const same = (first: RoutineBlock[], second: RoutineBlock[]) =>
  JSON.stringify(first) === JSON.stringify(second)

/** The blocks of a saved routine, changed in place: every change is written at once. */
export function SavedRoutineBlocks({ routine }: { routine: Routine }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { updateRoutine } = useRoutines()
  const { activePlans } = usePlans()
  const active = useActiveWorkout()
  const [reset, setReset] = useState<{ previous: RoutineBlock[]; written: RoutineBlock[] } | null>(
    null,
  )
  // A reset starts over: the equipment ruled out before no longer counts.
  const [resets, setResets] = useState(0)
  const [focusTarget, setFocusTarget] = useState<'line' | 'row' | null>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const rowRef = useRef<HTMLDivElement>(null)
  const library = routine.libraryId ? libraryRoutine(routine.libraryId) : undefined
  const changed = library
    ? blocksChanged(routine.blocks, originalBlocks(library, routine.blocks, language))
    : false
  const planCount = plansUsingRoutine(activePlans, routine.id).length
  // A workout that has started runs on its own copy of the routine.
  const inProgress = active?.startedAt != null && active.routine.id === routine.id
  const undoable = reset && same(routine.blocks, reset.written) ? reset : null

  // The pressed button is gone: its result takes the focus.
  useEffect(() => {
    if (focusTarget === 'line' && undoable) {
      lineRef.current?.focus({ preventScroll: true })
    } else if (focusTarget === 'row' && changed) {
      rowRef.current?.focus({ preventScroll: true })
    } else {
      return
    }
    setFocusTarget(null)
  }, [focusTarget, undoable, changed])

  function write(blocks: RoutineBlock[]) {
    updateRoutine(routine.id, {
      name: routine.name,
      description: routine.description,
      blocks,
    })
  }

  function resetToOriginal() {
    if (!library) {
      return
    }

    const written = originalBlocks(library, routine.blocks, language)
    write(written)
    setReset({ previous: routine.blocks, written })
    setResets((count) => count + 1)
    setFocusTarget('line')
  }

  function undoReset() {
    if (undoable) {
      write(undoable.previous)
    }
    setReset(null)
    setFocusTarget('row')
  }

  return (
    <div className="flex flex-col gap-3">
      {inProgress ? (
        <p
          role="status"
          className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm"
        >
          {t('editor.inProgressNotice')}
        </p>
      ) : null}
      {planCount > 0 ? (
        <p className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm">
          {t('tailor.usedInPlans', { count: planCount })}
        </p>
      ) : null}
      {changed ? <YourVersionRow onReset={resetToOriginal} rowRef={rowRef} /> : null}
      {undoable ? (
        <UndoLine message={t('tailor.resetDone')} onUndo={undoReset} lineRef={lineRef} />
      ) : null}
      <TailorBlocks key={resets} name={routine.name} blocks={routine.blocks} onChange={write} />
    </div>
  )
}
