import { useState, type Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { SetFields } from '@/components/workout/SetFields'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { formatMetricValue } from '@/lib/metrics'
import type { ExerciseRef, Metric } from '@/lib/routines'
import type { RunEntry } from '@/lib/runState'
import { stageButton, stagePrimaryButton } from '@/lib/styles'
import { formatWeight } from '@/lib/units'

/** Quick effort rating after a set: three levels stored on the RPE scale. */
const effortOptions = [
  { key: 'easy', rpe: 6 },
  { key: 'solid', rpe: 8 },
  { key: 'max', rpe: 10 },
] as const

/** Pressed without looking, with one thumb or from arm's length. */
const bigButton =
  'inline-flex min-h-14 items-center justify-center gap-2 rounded-xl text-xl font-semibold transition roomy:min-h-18 roomy:text-2xl display:min-h-24 display:text-4xl'

/** The set logged last, which can still be rated, corrected or taken back. */
export type LoggedSet = {
  /** `${key}:${index}`; a new one starts with its editor closed. */
  id: string
  key: string
  index: number
  /** Said over its fields when a round logged several sets at once; null for one. */
  name: string | null
  entry: RunEntry
  metric: Metric
  exerciseRef: ExerciseRef | undefined
  showWeight: boolean
}

/** The one thing to press now. */
export type MainAction = { label: string; onClick: () => void }

/** One row, however many sets a round logged: the clock and the main button need the room. */
function LastSetRow({
  rows,
  resting,
  onRpe,
  onChange,
  onUndo,
}: {
  rows: [LoggedSet, ...LoggedSet[]]
  /** The effort is asked while the rest after the set runs. */
  resting: boolean
  onRpe: (rpe: number) => void
  onChange: (row: LoggedSet, patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>) => void
  onUndo: () => void
}) {
  const { t } = useTranslation()
  const unit = useWeightUnit()
  const [editing, setEditing] = useState(false)
  const round = rows.length > 1
  const title = t(round ? 'workout.roundLogged' : 'workout.setLogged')
  const context = round ? title : t('workout.lastSet')
  const summary = rows
    .map(({ entry, metric }) =>
      [
        entry.value === null ? null : formatMetricValue(metric, entry.value),
        entry.weightKg === null ? null : `${formatWeight(entry.weightKg, unit)} ${unit}`,
      ]
        .filter(Boolean)
        .join(' × '),
    )
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
      <p
        className={`min-w-0 truncate text-sm roomy:text-lg display:text-xl ${resting ? 'sr-only' : 'mr-auto'}`}
      >
        <span className="font-semibold">{title}</span>
        {summary ? <span className="text-ink-muted"> · {summary}</span> : null}
      </p>
      {resting ? (
        <div
          role="group"
          aria-label={t('workout.howWasIt')}
          data-rest-controls
          className="mr-auto flex gap-1"
        >
          {effortOptions.map((option) => {
            const selected = rows[0].entry.rpe === option.rpe

            return (
              <button
                key={option.key}
                type="button"
                aria-pressed={selected}
                onClick={() => onRpe(option.rpe)}
                className={selected ? stagePrimaryButton : stageButton}
              >
                {t(`workout.effort.${option.key}`)}
              </button>
            )
          })}
        </div>
      ) : null}
      <div className="flex gap-1">
        <button
          type="button"
          onClick={() => setEditing((value) => !value)}
          aria-expanded={editing}
          aria-label={`${context} · ${editing ? t('workout.closeEdit') : t('workout.editLogged')}`}
          className={stageButton}
        >
          {editing ? t('workout.closeEdit') : t('workout.editLogged')}
        </button>
        <button
          type="button"
          onClick={onUndo}
          aria-label={`${title} · ${t('workout.undoSet')}`}
          className={stageButton}
        >
          {t('workout.undoSet')}
        </button>
      </div>
      {editing ? (
        <div
          className={`flex basis-full flex-col gap-3 ${round ? 'max-h-[22dvh] overflow-y-auto display:max-h-[35dvh]' : ''}`}
        >
          {rows.map((row) => (
            <div key={row.id} className="flex flex-col gap-1">
              {row.name ? <p className="text-sm font-semibold">{row.name}</p> : null}
              <SetFields
                context={row.name ?? context}
                metric={row.metric}
                entry={row.entry}
                exerciseRef={row.exerciseRef}
                showWeight={row.showWeight}
                onChange={(patch) => onChange(row, patch)}
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  )
}

function PauseIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="size-7 shrink-0 display:size-12"
    >
      <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
    </svg>
  )
}

/**
 * The bottom of the workout screen: the last set, what comes next and the main action. There is
 * always one big button; when the clock leads and there is nothing to press, it is Pause.
 */
export function WorkoutBar({
  actionRef,
  pauseRef,
  onPause,
  resting,
  logged,
  onRpe,
  onChangeLogged,
  onUndoLogged,
  onUndoBlock,
  action,
  nextLabel,
  error,
}: {
  actionRef: Ref<HTMLButtonElement>
  /** Focus returns here when the workout resumes. Hidden while paused. */
  pauseRef: Ref<HTMLButtonElement>
  /** Null before the workout starts and while it is paused. */
  onPause: (() => void) | null
  /** A rest or a countdown is running. */
  resting: boolean
  /** The set logged last; a round that logged several lists them all. */
  logged: LoggedSet[]
  onRpe: (rpe: number) => void
  onChangeLogged: (row: LoggedSet, patch: Partial<Pick<RunEntry, 'value' | 'weightKg'>>) => void
  /** Takes back all of them. */
  onUndoLogged: () => void
  /** Takes back a block that was just finished in one tap; null when there is none. */
  onUndoBlock: (() => void) | null
  action: MainAction | null
  /** What follows the work on screen; null while the screen already shows it. */
  nextLabel: string | null
  error: string | null
}) {
  const { t } = useTranslation()
  const [first, ...others] = logged

  return (
    <div className="flex shrink-0 flex-col gap-2 border-t border-line px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] wide:pr-[max(1rem,env(safe-area-inset-right))] display:gap-4 display:px-8 display:py-4">
      {error ? (
        <p role="alert" className="text-sm font-medium text-danger display:text-xl">
          {error}
        </p>
      ) : null}
      {first ? (
        <LastSetRow
          key={first.id}
          rows={[first, ...others]}
          resting={resting}
          onRpe={onRpe}
          onChange={onChangeLogged}
          onUndo={onUndoLogged}
        />
      ) : onUndoBlock ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold roomy:text-lg display:text-xl">
            {t('workout.blockFinished')}
          </p>
          <button
            type="button"
            onClick={onUndoBlock}
            aria-label={`${t('workout.blockFinished')} · ${t('workout.undoSet')}`}
            className={stageButton}
          >
            {t('workout.undoSet')}
          </button>
        </div>
      ) : null}
      {nextLabel ? (
        <p className="truncate text-sm text-ink-muted roomy:text-lg display:text-2xl">
          {t('workout.next')}: {nextLabel}
        </p>
      ) : null}
      <div className="flex items-stretch gap-2 display:gap-4">
        {action ? (
          <button
            ref={actionRef}
            type="button"
            onClick={action.onClick}
            className={`${bigButton} min-w-0 flex-1 bg-accent px-4 text-accent-ink hover:opacity-90`}
          >
            {action.label}
          </button>
        ) : null}
        {onPause ? (
          <button
            ref={pauseRef}
            type="button"
            onClick={onPause}
            aria-label={action ? t('workout.pause') : undefined}
            className={`${bigButton} border border-line hover:bg-surface-raised ${
              action ? 'w-14 shrink-0 roomy:w-18 display:w-24' : 'flex-1'
            }`}
          >
            <PauseIcon />
            {action ? null : t('workout.pause')}
          </button>
        ) : null}
      </div>
    </div>
  )
}
