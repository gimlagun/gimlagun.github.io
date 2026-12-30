import { Fragment, useEffect, useId, useMemo, useRef, useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { equipmentPresets } from '@/data/planTemplates'
import type { EquipmentId } from '@/data/exercises'
import { usePlans } from '@/hooks/usePlans'
import {
  adjustRoutine,
  dumbbellHints,
  type AdjustDirection,
  type AdjustResult,
  type Adjustment,
} from '@/lib/adjustRoutine'
import type { Block } from '@/lib/blockModel'
import { exerciseCount } from '@/lib/blockHelpers'
import { catalogExercise, exerciseName } from '@/lib/exerciseRef'
import { estimatedMinutes, formatDistance, formatTimeSpan } from '@/lib/format'
import { blocksEquipment } from '@/lib/libraryVersion'
import { catalogExerciseRef, type ExerciseRef } from '@/lib/routines'
import type { GeneratorOptions } from '@/lib/planGenerator'
import { swapPreferences } from '@/lib/suggestions'
import { editBlocks, type BlockEdit } from '@/lib/swapExercise'
import { routineEstimate } from '@/lib/timeEstimate'
import { chipClass, compactButton } from '@/lib/styles'
import { withoutEquipment } from '@/lib/withoutEquipment'
import { ExerciseSwapPicker } from './ExerciseSwapPicker'
import { RoutineBlockSummary } from './RoutineBlockSummary'

function CustomizeIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className="size-4 shrink-0"
    >
      <path d="M4 8h8M18 8h2M4 16h2M12 16h8" />
      <circle cx="15" cy="8" r="3" />
      <circle cx="9" cy="16" r="3" />
    </svg>
  )
}

/** A line that says what just changed, with the way back. */
export function UndoLine({
  message,
  onUndo,
  lineRef,
}: {
  message: string
  /** Left out when nothing changed, so there is nothing to undo. */
  onUndo?: () => void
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
      {onUndo ? (
        <button type="button" onClick={onUndo} className={compactButton}>
          {t('editor.undo')}
        </button>
      ) : null}
    </div>
  )
}

/** The last change that says what happened: what it was and where, with the blocks around it. */
type Change = {
  message: string
  /** Under the equipment or adjust buttons, or next to the block that changed. */
  anchor: 'equipment' | 'adjust' | { blockIndex: number }
  previous: Block[]
  written: Block[]
  /** The equipment ruled out before the change, when it is part of what Undo restores. */
  previousMissing?: EquipmentId[]
  /** False when nothing changed. */
  undoable: boolean
}

/** In Basque the equipment comes first, in lower case like in the middle of a sentence. */
const sentence = (text: string, language: string) =>
  text.charAt(0).toLocaleUpperCase(language) + text.slice(1)

const directions: AdjustDirection[] = ['shorter', 'longer', 'easier', 'harder']

const same = (first: Block[], second: Block[]) => JSON.stringify(first) === JSON.stringify(second)

/**
 * The blocks of a routine with the tools plans have: swap, sets, reps and removal. Controlled, so
 * it works on a saved routine and on a draft alike.
 */
export function TailorBlocks({
  name,
  blocks,
  onChange,
  preferences,
  aiPath,
}: {
  /** Names the routine in the removal message. */
  name: string
  blocks: Block[]
  onChange: (blocks: Block[]) => void
  /** The answers behind the routine, when it has its own; else the last ones given elsewhere. */
  preferences?: GeneratorOptions
  /** Where an AI can change the routine; left out when it is not saved. */
  aiPath?: string
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { currentPlan } = usePlans()
  const options = useMemo(
    () => preferences ?? swapPreferences(currentPlan),
    [preferences, currentPlan],
  )
  const [swapping, setSwapping] = useState<{ blockIndex: number; exerciseIndex: number } | null>(
    null,
  )
  const [change, setChange] = useState<Change | null>(null)
  const [missing, setMissing] = useState<EquipmentId[]>([])
  const listRef = useRef<HTMLDivElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  const equipmentLabelId = useId()
  const adjustLabelId = useId()
  const [focusLine, setFocusLine] = useState(false)

  const swapTarget = (() => {
    const block = swapping ? blocks[swapping.blockIndex] : undefined
    return swapping && block ? (block.exercises[swapping.exerciseIndex] ?? null) : null
  })()
  // The line only stands while the blocks still are what the change wrote.
  const current = change && same(blocks, change.written) ? change : null
  const undoable = current?.undoable ? current : null
  const needed = blocksEquipment(blocks).filter((id) => !equipmentPresets.none.includes(id))
  const hasCatalogWork = blocks.some((block) =>
    block.exercises.some((exercise) => catalogExercise(exercise.ref)),
  )

  // The pressed button went with the change: the line takes the focus.
  useEffect(() => {
    if (focusLine && current) {
      lineRef.current?.focus({ preventScroll: true })
      // A long row closed with the swap: the line may have ended off the screen.
      lineRef.current?.scrollIntoView({ block: 'nearest' })
      setFocusLine(false)
    }
  }, [focusLine, current])

  function apply(edit: BlockEdit, message: (before: Block[], after: Block[]) => string) {
    const next = editBlocks(blocks, edit)
    if (next === blocks) {
      return
    }

    onChange(next)
    setChange({
      message: message(blocks, next),
      anchor: { blockIndex: edit.blockIndex },
      previous: blocks,
      written: next,
      undoable: true,
    })
    return next
  }

  function swap(blockIndex: number, exerciseIndex: number, exerciseId: string) {
    const from = blocks[blockIndex]?.exercises[exerciseIndex]
    if (!from) {
      return
    }

    const next = apply({ blockIndex, exerciseIndex, exerciseId }, (_, after) => {
      const to = after[blockIndex]?.exercises[exerciseIndex]
      return t('tailor.swapped', {
        from: exerciseName(from.ref, language),
        to: to ? exerciseName(to.ref, language) : '',
      })
    })
    if (next) {
      setFocusLine(true)
    }
  }

  function remove(blockIndex: number, exerciseIndex: number) {
    const block = blocks[blockIndex]
    const exercise = block ? block.exercises[exerciseIndex] : undefined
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

  function lacking(id: EquipmentId) {
    const ruledOut = missing.includes(id) ? missing : [...missing, id]
    const result = withoutEquipment(blocks, id, {
      ruledOut,
      owned: options?.equipment ?? [],
      options,
    })
    const named = (catalogId: string) => exerciseName(catalogExerciseRef(catalogId), language)
    const parts = [
      result.replaced.length > 0
        ? t('tailor.withoutEquipment', {
            equipment: t(`catalog.equipment.${id}`).toLocaleLowerCase(language),
            changes: result.replaced
              .map(({ from, to }) => `${named(from)} → ${named(to)}`)
              .join(', '),
          })
        : null,
      result.unloaded.length > 0
        ? t('tailor.withoutWeight', { exercises: result.unloaded.map(named).join(', ') })
        : null,
      result.kept.length > 0
        ? t('tailor.noReplacement', { exercises: result.kept.map(named).join(', ') })
        : null,
    ].filter((part) => part !== null)
    if (parts.length === 0) {
      return
    }

    const replaced = result.replaced.length > 0 || result.unloaded.length > 0
    if (replaced) {
      onChange(result.blocks)
    }
    setMissing(ruledOut)
    setChange({
      message: sentence(parts.join(' '), language),
      anchor: 'equipment',
      previous: blocks,
      written: replaced ? result.blocks : blocks,
      previousMissing: missing,
      undoable: replaced,
    })
    setFocusLine(true)
  }

  /** What one change of a press did, as the end of a sentence. */
  function described(adjustment: Adjustment): string {
    const names = (refs: ExerciseRef[]) => refs.map((ref) => exerciseName(ref, language)).join(', ')
    switch (adjustment.type) {
      case 'sets':
      case 'rounds': {
        const key = `${adjustment.type}${adjustment.delta > 0 ? 'More' : 'Less'}` as const
        return t(`tailor.adjusted.${key}`, { exercises: names(adjustment.refs) })
      }
      case 'amount': {
        const { metric, from, to } = adjustment
        const amount = (value: number) =>
          metric === 'time'
            ? formatTimeSpan(value)
            : metric === 'distance'
              ? formatDistance(value)
              : String(value)
        return t(`tailor.adjusted.${metric === 'reps' ? 'reps' : 'amount'}`, {
          exercises: names(adjustment.refs),
          from: amount(from),
          to: metric === 'calories' ? `${to} kcal` : amount(to),
        })
      }
      case 'duration':
        return t('tailor.adjusted.amount', {
          exercises: names(adjustment.refs),
          from: formatTimeSpan(adjustment.from),
          to: formatTimeSpan(adjustment.to),
        })
      case 'swap':
        return t('tailor.adjusted.swap', {
          from: exerciseName(adjustment.from, language),
          to: exerciseName(adjustment.to, language),
        })
      default:
        return t(`tailor.adjusted.${adjustment.type}`, { exercises: names(adjustment.refs) })
    }
  }

  /** Time is told by the minutes; effort by what changed. */
  function adjustMessage(direction: AdjustDirection, result: AdjustResult): string {
    let changes: string
    if (direction === 'shorter' || direction === 'longer') {
      const before = routineEstimate(blocks)
      const after = routineEstimate(result.blocks)
      // The rounded figures of the stats, unless they hide the change.
      const rounded = estimatedMinutes(before) !== estimatedMinutes(after)
      const minutes = (seconds: number) =>
        rounded ? estimatedMinutes(seconds) : Math.round(seconds / 60)
      changes = t('tailor.adjusted.minutes', { from: minutes(before), to: minutes(after) })
    } else {
      changes = result.changes.map(described).join(', ')
    }
    return t('tailor.adjusted.line', { direction: t(`tailor.${direction}`), changes })
  }

  function adjust(direction: AdjustDirection) {
    const answers = preferences ?? swapPreferences(currentPlan, 'intermediate')
    const result = adjustRoutine(blocks, direction, answers)
    const hints =
      direction === 'harder' ? dumbbellHints(result?.blocks ?? blocks, answers, missing) : []
    const message = result ? adjustMessage(direction, result) : t(`tailor.nothing.${direction}`)
    if (result) {
      onChange(result.blocks)
    }
    setChange({
      message:
        hints.length > 0
          ? `${message} ${t('tailor.tryDumbbell', {
              exercises: hints.map((ref) => exerciseName(ref, language)).join(', '),
            })}`
          : message,
      anchor: 'adjust',
      previous: blocks,
      written: result ? result.blocks : blocks,
      undoable: result !== null,
    })
    setFocusLine(true)
  }

  function undo() {
    if (!undoable) {
      return
    }

    onChange(undoable.previous)
    if (undoable.previousMissing) {
      setMissing(undoable.previousMissing)
    }
    setChange(null)
    listRef.current?.focus({ preventScroll: true })
  }

  // A block that went with its only exercise leaves a gap: the line goes where it was.
  const anchor = current?.anchor
  const lineBefore =
    current && typeof anchor === 'object'
      ? blocks.length < current.previous.length
        ? Math.min(anchor.blockIndex, blocks.length)
        : anchor.blockIndex + 1
      : -1
  const line = current ? (
    <UndoLine
      message={current.message}
      onUndo={current.undoable ? undo : undefined}
      lineRef={lineRef}
    />
  ) : null

  return (
    <div ref={listRef} tabIndex={-1} className="flex flex-col gap-3 focus:outline-none">
      {/* Closed at first: the routine comes before the ways to change it. */}
      <details>
        <summary className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-medium text-ink-muted transition-colors hover:text-ink">
          <CustomizeIcon />
          {t('tailor.customize')}
        </summary>
        <div className="flex flex-col gap-3 pt-1 pb-2">
          {needed.length > 0 ? (
            <div className="flex flex-col gap-2">
              <p id={equipmentLabelId} className="text-sm text-ink-muted">
                {t('tailor.equipment')}
              </p>
              <div role="group" aria-labelledby={equipmentLabelId} className="flex flex-wrap gap-2">
                {needed.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-label={t('tailor.dontHave', { equipment: t(`catalog.equipment.${id}`) })}
                    onClick={() => lacking(id)}
                    className={`${chipClass(false)} min-h-11 px-4`}
                  >
                    {t(`catalog.equipment.${id}`)}
                  </button>
                ))}
              </div>
            </div>
          ) : hasCatalogWork ? (
            <p className="text-sm text-ink-muted">{t('tailor.noEquipment')}</p>
          ) : null}
          {anchor === 'equipment' ? line : null}
          <div className="flex flex-col gap-2">
            <p id={adjustLabelId} className="text-sm text-ink-muted">
              {t('tailor.adjust')}
            </p>
            <div role="group" aria-labelledby={adjustLabelId} className="flex flex-wrap gap-2">
              {directions.map((direction) => (
                <button
                  key={direction}
                  type="button"
                  onClick={() => adjust(direction)}
                  className={`${chipClass(false)} min-h-11 px-4`}
                >
                  {t(`tailor.${direction}`)}
                </button>
              ))}
            </div>
          </div>
          {anchor === 'adjust' ? line : null}
          {/* An interval has no exercise to swap. */}
          {blocks.some((block) => block.exercises.length > 0) ? (
            <p className="text-sm text-ink-muted">{t('tailor.hint')}</p>
          ) : null}
          {aiPath ? (
            <Link
              to={aiPath}
              className="inline-flex min-h-11 w-fit items-center text-sm font-medium underline underline-offset-4"
            >
              {t('tailor.askAi')}
            </Link>
          ) : null}
        </div>
      </details>
      {blocks.map((block, blockIndex) => (
        <Fragment key={block.id}>
          {lineBefore === blockIndex ? line : null}
          <RoutineBlockSummary
            block={block}
            canRemove={exerciseCount(blocks) > 1}
            swap={{
              options,
              onPick: (exerciseIndex) => setSwapping({ blockIndex, exerciseIndex }),
              onUse: (exerciseIndex, exerciseId) => swap(blockIndex, exerciseIndex, exerciseId),
            }}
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
        onSelect={(exerciseId) => {
          if (swapping) {
            swap(swapping.blockIndex, swapping.exerciseIndex, exerciseId)
          }
        }}
      />
    </div>
  )
}
