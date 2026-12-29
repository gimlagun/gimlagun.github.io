import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import { AddBlock } from '@/components/editor/AddBlock'
import { BlockCard } from '@/components/editor/BlockCard'
import { BlockOutline } from '@/components/editor/BlockOutline'
import { EditorContext } from '@/components/editor/editorContext'
import { FieldError } from '@/components/editor/fields'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useFormDraft } from '@/hooks/useFormDraft'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { blockSpecs, createSetsBlock, routineEstimatedSeconds, type BlockKind } from '@/lib/blocks'
import { isRoutineDraft } from '@/lib/formDrafts'
import { formatEstimate, formatTimeSpan } from '@/lib/format'
import { readReadySeconds, readySecondsOptions } from '@/lib/readySeconds'
import { isFromLibrary } from '@/lib/libraryVersion'
import { normalizeExerciseQuery, numberedName } from '@/lib/planSource'
import { plansUsingRoutine } from '@/lib/plans'
import {
  blockLegendKeys,
  blockPanelId,
  blockToggleId,
  exerciseNameId,
  ROUTINE_NAME_ID,
  routineFormError,
  sanitizeBlock,
  type EditorError,
} from '@/lib/routineForm'
import type { Exercise, RoutineBlock, RoutineInput } from '@/lib/routines'
import { bottomBar, compactButton, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { countEvent } from '@/lib/usage'

const UNDO_ID = 'editor-undo'

/** Something just removed, and how to put it back into the blocks as they are by then. */
type Removal = {
  messageKey: string
  blockId: string
  focusId: string
  restore: (blocks: RoutineBlock[]) => RoutineBlock[]
}

type FocusTarget = {
  id: string
  /** 'start' only scrolls when the control ended up above the screen. */
  align: 'start' | 'center' | 'nearest' | 'none'
  /** Focuses the first field inside the element instead of the element. */
  firstField?: boolean
}

function focusTarget({ id, align, firstField }: FocusTarget) {
  const element = document.getElementById(id)
  const control = firstField
    ? element?.querySelector<HTMLElement>('input, select, textarea')
    : element
  if (!control) {
    return
  }

  control.focus({ preventScroll: true })
  if (align === 'start') {
    // The block that closed may have pulled this one under the header.
    if (control.getBoundingClientRect().top < 80) {
      control.closest('li')?.scrollIntoView({ block: 'start' })
    }
  } else if (align !== 'none') {
    control.scrollIntoView({ block: align })
  }
}

/** A single block starts open; with more, the summaries show the whole routine. */
function onlyBlockId(blocks: RoutineBlock[]): string | null {
  return blocks.length === 1 ? (blocks[0]?.id ?? null) : null
}

function insertAt<T>(items: T[], index: number, item: T): T[] {
  return [...items.slice(0, index), item, ...items.slice(index)]
}

/** The options of the setting, plus a value the routine already has that is not one of them. */
function readyChoices(current: number | null): number[] {
  return current === null || readySecondsOptions.includes(current)
    ? readySecondsOptions
    : [...readySecondsOptions, current].sort((a, b) => a - b)
}

export function RoutineEditorPage() {
  const { routineId } = useParams()
  const { getRoutine } = useRoutines()
  const routine = routineId ? getRoutine(routineId) : undefined

  // An old link or a typed address: its page offers the copy instead.
  return routine && isFromLibrary(routine) ? (
    <Navigate to={`/routines/${routine.id}`} replace />
  ) : (
    <RoutineForm />
  )
}

function RoutineForm() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { routineId } = useParams()
  const navigate = useNavigate()
  const { routines, getRoutine, createRoutine, updateRoutine } = useRoutines()

  const existing = routineId ? getRoutine(routineId) : undefined
  const { activePlans, getPlan, updatePlan } = usePlans()
  const [searchParams] = useSearchParams()
  // Opened from a plan's day: saving and cancelling go back to that plan.
  const originPlan = getPlan(searchParams.get('plan') ?? '')
  const originWeekday = Number(searchParams.get('weekday'))
  const origin =
    existing &&
    originPlan &&
    originPlan.days.some((day) => day.weekday === originWeekday && day.routineId === existing.id)
      ? originPlan
      : null
  const backPath = origin ? `/plans/${origin.id}` : '/routines'
  const planCount = existing ? plansUsingRoutine(activePlans, existing.id).length : 0
  // A workout that has started runs on its own copy of the routine.
  const active = useActiveWorkout()
  const inProgress = active?.startedAt != null && active.routine.id === routineId

  const [name, setName] = useState(existing?.name ?? '')
  const [description, setDescription] = useState(existing?.description ?? '')
  const [readySeconds, setReadySeconds] = useState<number | null>(existing?.readySeconds ?? null)
  const [blocks, setBlocks] = useState<RoutineBlock[]>(
    existing && existing.blocks.length > 0 ? existing.blocks : [createSetsBlock()],
  )
  const [error, setError] = useState<EditorError | null>(null)
  // Which block is open is not part of the draft, so it never makes the form dirty.
  const [openId, setOpenId] = useState(() => onlyBlockId(blocks))
  const [removal, setRemoval] = useState<Removal | null>(null)
  const [undoFocused, setUndoFocused] = useState(false)
  const pendingFocus = useRef<FocusTarget | null>(null)

  const draft = useFormDraft({
    key: `routine:${routineId ?? 'new'}`,
    value: { name, description, blocks, readySeconds },
    isDraft: isRoutineDraft,
  })
  const { dirty } = draft

  useEffect(() => {
    if (!dirty) {
      return
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  // Undo has focus after a removal, so it only expires once the user moves on.
  useEffect(() => {
    if (!removal || undoFocused) {
      return
    }

    const timeout = window.setTimeout(() => setRemoval(null), 8000)
    return () => window.clearTimeout(timeout)
  }, [removal, undoFocused])

  // Runs after every render: the control to focus may only exist after a change.
  useEffect(() => {
    const target = pendingFocus.current
    pendingFocus.current = null
    if (target) {
      focusTarget(target)
    }
  })

  if (routineId && !existing) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('editor.notFound')}</h1>
        <Link to="/routines" className={primaryButton}>
          {t('editor.backToRoutines')}
        </Link>
      </div>
    )
  }

  function restoreDraft() {
    if (!draft.offer || (dirty && !window.confirm(t('editor.unsavedConfirm')))) {
      return
    }

    setName(draft.offer.name)
    setDescription(draft.offer.description)
    setReadySeconds(draft.offer.readySeconds ?? null)
    setBlocks(draft.offer.blocks)
    setOpenId(onlyBlockId(draft.offer.blocks))
    setRemoval(null)
    setError(null)
    draft.dismissOffer()
  }

  function replaceBlock(next: RoutineBlock) {
    setError(null)
    setBlocks((previous) => previous.map((block) => (block.id === next.id ? next : block)))
  }

  function openBlock(blockId: string) {
    setOpenId(blockId)
    pendingFocus.current = { id: blockToggleId(blockId), align: 'start' }
  }

  function moveBlock(index: number, direction: -1 | 1) {
    const target = index + direction
    const current = blocks[index]
    const other = blocks[target]
    if (!current || !other) {
      return
    }

    setBlocks(
      blocks.map((block, blockIndex) =>
        blockIndex === index ? other : blockIndex === target ? current : block,
      ),
    )

    // At either end the pressed arrow becomes disabled, so focus goes to the other one.
    const goesUp = target === 0 ? false : target === blocks.length - 1 ? true : direction === -1
    pendingFocus.current = { id: `${current.id}-${goesUp ? 'up' : 'down'}`, align: 'nearest' }
  }

  function addBlock(kind: BlockKind) {
    const block = blockSpecs[kind].create()
    setError(null)
    setBlocks((previous) => [...previous, block])
    setOpenId(block.id)
    pendingFocus.current = { id: blockPanelId(block.id), align: 'center', firstField: true }
  }

  function showUndo(next: Removal) {
    setError(null)
    setRemoval(next)
    pendingFocus.current = { id: UNDO_ID, align: 'none' }
  }

  function removeBlock(block: RoutineBlock) {
    const index = blocks.indexOf(block)
    setBlocks((previous) => previous.filter((item) => item.id !== block.id))
    showUndo({
      messageKey: 'editor.blockRemoved',
      blockId: block.id,
      focusId: blockToggleId(block.id),
      restore: (current) => insertAt(current, index, block),
    })
  }

  function removeExercise(blockId: string, exercise: Exercise) {
    const block = blocks.find((item) => item.id === blockId)
    if (!block || !('exercises' in block)) {
      return
    }

    const index = block.exercises.indexOf(exercise)
    const withExercises = (change: (exercises: Exercise[]) => Exercise[]) => {
      return (current: RoutineBlock[]) =>
        current.map((item) =>
          item.id === blockId && 'exercises' in item
            ? { ...item, exercises: change(item.exercises) }
            : item,
        )
    }

    setBlocks(withExercises((exercises) => exercises.filter((item) => item.id !== exercise.id)))
    showUndo({
      messageKey: 'editor.exerciseRemoved',
      blockId,
      focusId: exerciseNameId(block, exercise),
      restore: withExercises((exercises) => insertAt(exercises, index, exercise)),
    })
  }

  function undoRemove() {
    if (!removal) {
      return
    }

    setBlocks(removal.restore)
    setOpenId(removal.blockId)
    setRemoval(null)
    setUndoFocused(false)
    pendingFocus.current = { id: removal.focusId, align: 'center' }
  }

  /** The form as a routine, or null after pointing at what is wrong. */
  function validInput(): RoutineInput | null {
    const invalid = routineFormError({ name, blocks }, language)
    if (invalid) {
      setError(invalid)
      if (invalid.blockId) {
        setOpenId(invalid.blockId)
      }
      pendingFocus.current = { id: invalid.fieldId, align: 'center' }
      return null
    }

    return {
      name: name.trim(),
      description: description.trim(),
      blocks: blocks.map(sanitizeBlock),
      readySeconds,
    }
  }

  function leaveSaved() {
    draft.clear()
    navigate(backPath)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const input = validInput()
    if (!input) {
      return
    }

    if (existing) {
      updateRoutine(existing.id, input)
    } else {
      createRoutine(input)
      countEvent('routine-own')
    }

    leaveSaved()
  }

  /** Leaves the original, and the plans that use it, as they are. */
  function saveAsNew(forDay = false) {
    const input = validInput()
    if (!input || !existing) {
      return
    }

    const taken = new Set(
      [...routines, existing].map((routine) => normalizeExerciseQuery(routine.name)),
    )
    const copy = createRoutine({
      ...input,
      name: numberedName(input.name, (value) => taken.has(normalizeExerciseQuery(value))),
    })
    if (forDay && origin) {
      updatePlan(origin.id, {
        name: origin.name,
        description: origin.description,
        startDate: origin.startDate,
        days: origin.days.map((day) =>
          day.weekday === originWeekday ? { ...day, routineId: copy.id } : day,
        ),
      })
    }
    leaveSaved()
  }

  const invalidIndex = blocks.findIndex((block) => block.id === error?.blockId)
  const invalidBlock = blocks[invalidIndex]
  const nameInvalid = error?.fieldId === ROUTINE_NAME_ID

  return (
    <EditorContext.Provider value={{ error, removeExercise }}>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex max-w-3xl flex-col gap-8 pb-6 xl:max-w-none"
      >
        <header>
          <BackLink to={backPath}>
            {origin ? t('plans.backToPlan') : t('routines.backToRoutines')}
          </BackLink>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {existing ? t('editor.editTitle') : t('editor.newTitle')}
          </h1>
        </header>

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
            {t('editor.usedInPlans', { count: planCount })}
          </p>
        ) : null}

        <DraftNotice
          offered={draft.offer !== null}
          saveFailed={draft.saveFailed}
          onRestore={restoreDraft}
          onDiscard={draft.dismissOffer}
        />

        <div className="grid gap-8 xl:grid-cols-[minmax(0,48rem)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-8">
            <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6">
              <div className="flex flex-col gap-1.5">
                <label htmlFor={ROUTINE_NAME_ID} className="text-sm font-medium">
                  {t('editor.routineName')}
                </label>
                <input
                  id={ROUTINE_NAME_ID}
                  required
                  aria-invalid={nameInvalid || undefined}
                  aria-describedby={nameInvalid ? `${ROUTINE_NAME_ID}-error` : undefined}
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setError(null)
                  }}
                  placeholder={t('editor.routineNamePlaceholder')}
                  className={inputField}
                />
                <FieldError fieldId={ROUTINE_NAME_ID} />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="routine-description" className="text-sm font-medium">
                  {t('editor.description')}
                </label>
                <textarea
                  id="routine-description"
                  rows={2}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder={t('editor.descriptionPlaceholder')}
                  className={`${inputField} min-h-20 py-3`}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label htmlFor="routine-ready-seconds" className="text-sm font-medium">
                  {t('readySeconds.label')}
                </label>
                <select
                  id="routine-ready-seconds"
                  value={readySeconds ?? ''}
                  onChange={(event) =>
                    setReadySeconds(event.target.value === '' ? null : Number(event.target.value))
                  }
                  className={inputField}
                >
                  <option value="">
                    {t('readySeconds.default', {
                      value: formatTimeSpan(readReadySeconds()),
                    })}
                  </option>
                  {readyChoices(readySeconds).map((seconds) => (
                    <option key={seconds} value={seconds}>
                      {seconds === 0 ? t('readySeconds.off') : formatTimeSpan(seconds)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <h2 className="text-xl font-semibold tracking-tight">
                  {t('routines.blocksHeading')}
                </h2>
                <p className="text-xs font-medium text-ink-muted">
                  {t('routines.estimatedTime')}:{' '}
                  {formatEstimate(routineEstimatedSeconds({ blocks }))}
                </p>
              </div>

              <ol className="flex flex-col gap-3">
                {blocks.map((block, index) => (
                  <BlockCard
                    key={block.id}
                    block={block}
                    index={index}
                    count={blocks.length}
                    open={openId === block.id}
                    onToggle={() => (openId === block.id ? setOpenId(null) : openBlock(block.id))}
                    onChange={replaceBlock}
                    onMove={(direction) => moveBlock(index, direction)}
                    onRemove={() => removeBlock(block)}
                  />
                ))}
              </ol>

              <AddBlock onAdd={addBlock} />
            </section>
          </div>

          <BlockOutline blocks={blocks} openId={openId} onOpen={openBlock} />
        </div>

        <div data-bottom-bar className={bottomBar}>
          {error ? (
            <p role="alert" className="w-full text-sm font-medium text-danger">
              {invalidBlock
                ? `${t(blockLegendKeys[invalidBlock.kind], { number: invalidIndex + 1 })}: `
                : ''}
              {t(error.messageKey)}
            </p>
          ) : null}
          {removal ? (
            <div role="status" className="flex w-full items-center justify-between gap-3 text-sm">
              <span id={`${UNDO_ID}-message`} className="text-ink-muted">
                {t(removal.messageKey)}
              </span>
              <button
                id={UNDO_ID}
                type="button"
                onClick={undoRemove}
                onFocus={() => setUndoFocused(true)}
                onBlur={() => setUndoFocused(false)}
                aria-describedby={`${UNDO_ID}-message`}
                className={compactButton}
              >
                {t('editor.undo')}
              </button>
            </div>
          ) : null}
          <button type="submit" className={primaryButton}>
            {t('editor.save')}
          </button>
          <Link
            to={backPath}
            onClick={(event) => {
              if (!dirty) {
                return
              }

              if (window.confirm(t('editor.unsavedConfirm'))) {
                draft.clear()
              } else {
                event.preventDefault()
              }
            }}
            className={secondaryButton}
          >
            {t('common.cancel')}
          </Link>
          {/* Last, so that the bar takes two rows and not three on a narrow phone. */}
          {planCount > 0 ? (
            <button
              type="button"
              onClick={() => saveAsNew(origin?.status === 'active')}
              className={secondaryButton}
            >
              {origin?.status === 'active' ? t('editor.saveForDay') : t('editor.saveAsNew')}
            </button>
          ) : null}
        </div>
      </form>
    </EditorContext.Provider>
  )
}
