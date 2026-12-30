import { useEffect, useMemo, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { adjustRoutine } from '@/lib/adjustRoutine'
import { announce } from '@/lib/announcements'
import { exerciseName } from '@/lib/exerciseRef'
import { estimateChange, formatEstimate } from '@/lib/format'
import type { Run } from '@/lib/runState'
import { leftOut, wholeBlocks } from '@/lib/shorterToday'
import { stageButton } from '@/lib/styles'
import { routineEstimate } from '@/lib/timeEstimate'

const parts = ['exercises', 'sets', 'rounds', 'time'] as const

/** Before Start: how long the workout takes, one press to make it shorter, and what that took out. */
export function ShorterToday({
  workout,
  onShorter,
  onUndo,
}: {
  workout: Run
  onShorter: () => void
  onUndo: () => void
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const rowRef = useRef<HTMLDivElement>(null)
  const pressedRef = useRef(false)
  const { blocks } = workout.routine
  const shortened = workout.shortened !== undefined
  const canShorten = useMemo(() => adjustRoutine(blocks, 'shorter', null) !== null, [blocks])

  const out = leftOut(workout)
  const minutes = shortened
    ? t(
        'workout.shorter.minutes',
        estimateChange(routineEstimate(wholeBlocks(workout)), routineEstimate(blocks)),
      )
    : formatEstimate(routineEstimate(blocks))
  const changes = parts
    .filter((part) => out[part].length > 0)
    .map((part) => {
      const names = new Set(out[part].map((ref) => exerciseName(ref, language)))
      return t(`workout.shorter.${part}`, { exercises: [...names].join(', ') })
    })
    .join(' ')

  // Said after a press only. The pressed button may have gone, and its focus must not.
  useEffect(() => {
    if (!pressedRef.current) {
      return
    }

    pressedRef.current = false
    announce(shortened ? `${minutes}. ${changes}` : t('workout.shorter.whole'))
    if (document.activeElement === document.body || document.activeElement === null) {
      rowRef.current?.focus()
    }
  }, [shortened, minutes, changes, t])

  if (!shortened && !canShorten) {
    return null
  }

  function press(action: () => void) {
    pressedRef.current = true
    action()
  }

  return (
    <div
      ref={rowRef}
      tabIndex={-1}
      className="flex max-w-3xl shrink-0 flex-col gap-1 outline-none display:gap-2"
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-medium tabular-nums roomy:text-lg display:text-2xl">{minutes}</p>
        <div className="flex gap-2">
          {canShorten ? (
            <button type="button" onClick={() => press(onShorter)} className={stageButton}>
              {t(shortened ? 'workout.shorter.again' : 'workout.shorter.action')}
            </button>
          ) : null}
          {shortened ? (
            <button type="button" onClick={() => press(onUndo)} className={stageButton}>
              {t('workout.undoSet')}
            </button>
          ) : null}
        </div>
      </div>
      {changes ? (
        <p className="text-sm text-ink-muted roomy:text-base display:text-xl">{changes}</p>
      ) : null}
    </div>
  )
}
