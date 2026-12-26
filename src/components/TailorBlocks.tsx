import { Fragment, useEffect, useMemo, useRef, useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { usePlans } from '@/hooks/usePlans'
import { blockExercises, routineExerciseCount } from '@/lib/blocks'
import { exerciseName } from '@/lib/exerciseRef'
import type { RoutineBlock } from '@/lib/routines'
import { swapPreferences } from '@/lib/suggestions'
import { editBlocks, type BlockEdit } from '@/lib/swapExercise'
import { compactButton } from '@/lib/styles'
import { ExerciseSwapPicker } from './ExerciseSwapPicker'
import { RoutineBlockSummary } from './RoutineBlockSummary'

/** A line that says what just changed, with the way back. */
export function UndoLine({
  message,
  onUndo,
  lineRef,
}: {
  message: string
  onUndo: () => void
  lineRef?: Ref<HTMLDivElement>
}) {
  const { t } = useTranslation()

  return (
    <div
      ref={lineRef}
      role="status"
      tabIndex={-1}
      className="flex items-center justify-between gap-3 text-sm text-ink-muted focus:outline-none"
    >
      <span>{message}</span>
      <button type="button" onClick={onUndo} className={compactButton}>
        {t('editor.undo')}
      </button>
    </div>
  )
}

/** The last change that has an Undo: what it was and where, with the blocks around it. */
type Change = {
  message: string
  blockIndex: number
  previous: RoutineBlock[]
  written: RoutineBlock[]
}

const same = (first: RoutineBlock[], second: RoutineBlock[]) =>
  JSON.stringify(first) === JSON.stringify(second)

/**
 * The blocks of a routine with the tools plans have: swap, sets, reps and removal. Controlled, so
 * it works on a saved routine and on a draft alike.
 */
export function TailorBlocks({
  name,
  blocks,
  onChange,
}: {
  /** Names the routine in the removal message. */
  name: string
  blocks: RoutineBlock[]
  onChange: (blocks: RoutineBlock[]) => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { activePlans } = usePlans()
  const options = useMemo(() => swapPreferences(activePlans), [activePlans])
  const [swapping, setSwapping] = useState<{ blockIndex: number; exerciseIndex: number } | null>(
    null,
  )
  const [change, setChange] = useState<Change | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const [focusLine, setFocusLine] = useState(false)

  const swapTarget = (() => {
    const block = swapping ? blocks[swapping.blockIndex] : undefined
    return swapping && block ? (blockExercises(block)[swapping.exerciseIndex] ?? null) : null
  })()
  // The line only stands while the blocks still are what the change wrote.
  const undoable = change && same(blocks, change.written) ? change : null

  // The pressed button went with the change: the line takes the focus.
  useEffect(() => {
    if (focusLine && undoable) {
      lineRef.current?.focus({ preventScroll: true })
      setFocusLine(false)
    }
  }, [focusLine, undoable])

  function apply(
    edit: BlockEdit,
    message: (before: RoutineBlock[], after: RoutineBlock[]) => string,
  ) {
    const next = editBlocks(blocks, edit)
    if (next === blocks) {
      return
    }

    onChange(next)
    setChange({
      message: message(blocks, next),
      blockIndex: edit.blockIndex,
      previous: blocks,
      written: next,
    })
    return next
  }

  function swap(exerciseId: string) {
    if (!swapping || !swapTarget) {
      return
    }

    const next = apply({ ...swapping, exerciseId }, (_, after) => {
      const block = after[swapping.blockIndex]
      const to = block ? blockExercises(block)[swapping.exerciseIndex] : undefined
      return t('tailor.swapped', {
        from: exerciseName(swapTarget.ref, language),
        to: to ? exerciseName(to.ref, language) : '',
      })
    })
    if (next) {
      setFocusLine(true)
    }
  }

  function remove(blockIndex: number, exerciseIndex: number) {
    const block = blocks[blockIndex]
    const exercise = block ? blockExercises(block)[exerciseIndex] : undefined
    const next = apply({ blockIndex, exerciseIndex, remove: true }, () =>
      t('planImport.removed', {
        exercise: exercise ? exerciseName(exercise.ref, language) : '',
        routine: name,
      }),
    )
    if (next) {
      setFocusLine(true)
    }
  }

  function undo() {
    if (!undoable) {
      return
    }

    onChange(undoable.previous)
    setChange(null)
    listRef.current?.focus({ preventScroll: true })
  }

  // A block that went with its only exercise leaves a gap: the line goes where it was.
  const lineBefore = undoable
    ? blocks.length < undoable.previous.length
      ? Math.min(undoable.blockIndex, blocks.length)
      : undoable.blockIndex + 1
    : -1
  const line = undoable ? (
    <UndoLine message={undoable.message} onUndo={undo} lineRef={lineRef} />
  ) : null

  return (
    <div ref={listRef} tabIndex={-1} className="flex flex-col gap-3 focus:outline-none">
      {/* An interval has no exercise to swap. */}
      {blocks.some((block) => blockExercises(block).length > 0) ? (
        <p className="text-sm text-ink-muted">{t('tailor.hint')}</p>
      ) : null}
      {blocks.map((block, blockIndex) => (
        <Fragment key={block.id}>
          {lineBefore === blockIndex ? line : null}
          <RoutineBlockSummary
            block={block}
            canRemove={routineExerciseCount({ blocks }) > 1}
            onSwap={(exerciseIndex) => setSwapping({ blockIndex, exerciseIndex })}
            onEdit={(exerciseIndex, edit) => {
              if ('remove' in edit) {
                remove(blockIndex, exerciseIndex)
                return
              }

              const next = editBlocks(
                blocks,
                'sets' in edit
                  ? { blockIndex, sets: edit.sets }
                  : { blockIndex, exerciseIndex, value: edit.value },
              )
              if (next !== blocks) {
                onChange(next)
              }
            }}
          />
        </Fragment>
      ))}
      {lineBefore === blocks.length ? line : null}
      <ExerciseSwapPicker
        exercise={swapTarget}
        options={options}
        onClose={() => setSwapping(null)}
        onSelect={swap}
      />
    </div>
  )
}

/** Says the blocks below are not the library's, with the way back to them. */
export function YourVersionRow({
  onReset,
  rowRef,
}: {
  onReset: () => void
  rowRef?: Ref<HTMLDivElement>
}) {
  const { t } = useTranslation()

  return (
    <div
      ref={rowRef}
      tabIndex={-1}
      className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 focus:outline-none"
    >
      <span className="text-sm font-semibold text-accent">{t('tailor.yourVersion')}</span>
      <button type="button" onClick={onReset} className={compactButton}>
        {t('tailor.reset')}
      </button>
    </div>
  )
}
