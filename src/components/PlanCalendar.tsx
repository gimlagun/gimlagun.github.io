import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useRoutines } from '@/hooks/useRoutines'
import { addDays } from '@/lib/dateKey'
import { downloadFile } from '@/lib/downloadFile'
import { estimatedMinutes } from '@/lib/format'
import { isAppBesideBrowser } from '@/lib/installPrompt'
import { formatDateKey } from '@/lib/locale'
import {
  CALENDAR_FILENAME,
  CALENDAR_TYPE,
  canShareCalendar,
  isTimeOfDay,
  shareCalendar,
  trainingCalendar,
} from '@/lib/planCalendar'
import { defaultWeekdays } from '@/lib/planDays'
import type { TrainingPlan } from '@/lib/plans'
import { choiceChip, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { routineEstimate } from '@/lib/timeEstimate'
import { Chevron } from './Chevron'

const A_MONDAY = '2024-01-01'
const DEFAULT_TIME = '18:00'
/** For a plan whose routines are all missing. */
const DEFAULT_MINUTES = 60

const weekdayName = (weekday: number, style: 'short' | 'long') =>
  formatDateKey(addDays(A_MONDAY, weekday - 1), { weekday: style })

/** Saves the days the user wants to train as a file for their calendar. The plan keeps no days. */
export function PlanCalendar({ plan }: { plan: TrainingPlan }) {
  const { t } = useTranslation()
  const { getRoutine } = useRoutines()
  const [open, setOpen] = useState(false)
  const [weekdays, setWeekdays] = useState(() => defaultWeekdays(plan.timesPerWeek))
  const [time, setTime] = useState(DEFAULT_TIME)
  const [status, setStatus] = useState<'incomplete' | 'saved' | 'shareFailed' | null>(null)
  const [canShare] = useState(canShareCalendar)
  const id = useId()

  function toggleDay(weekday: number) {
    setStatus(null)
    setWeekdays((days) =>
      days.includes(weekday) ? days.filter((day) => day !== weekday) : [...days, weekday],
    )
  }

  /** The file, or null when a day or the time is missing. */
  function build(): string | null {
    if (weekdays.length === 0 || !isTimeOfDay(time)) {
      setStatus('incomplete')
      return null
    }

    // Any session may come up on any day: the longest one has to fit.
    const minutes = Math.max(
      0,
      ...plan.routineIds.flatMap((routineId) => {
        const routine = getRoutine(routineId)
        return routine ? [estimatedMinutes(routineEstimate(routine.blocks))] : []
      }),
    )
    return trainingCalendar(
      {
        planId: plan.id,
        weekdays,
        time,
        minutes: minutes || DEFAULT_MINUTES,
        title: t('plans.calendar.event'),
        description: t('plans.calendar.eventBody'),
        url: isAppBesideBrowser() ? null : `${window.location.origin}/routines`,
      },
      new Date(),
    )
  }

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const content = build()
    if (content !== null) {
      downloadFile(CALENDAR_FILENAME, content, CALENDAR_TYPE)
      setStatus('saved')
    }
  }

  async function handleShare() {
    const content = build()
    if (content !== null) {
      setStatus((await shareCalendar(content)) === 'failed' ? 'shareFailed' : null)
    }
  }

  return (
    <section
      aria-labelledby={`${id}-heading`}
      className="rounded-2xl border border-line bg-surface-raised"
    >
      <h2 id={`${id}-heading`}>
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          data-plan-calendar
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-2xl px-5 py-4 text-left font-semibold"
        >
          {t('plans.calendar.title')}
          <Chevron open={open} />
        </button>
      </h2>

      {open ? (
        <form
          id={`${id}-panel`}
          onSubmit={handleSave}
          noValidate
          className="flex flex-col gap-4 px-5 pb-5"
        >
          <p className="text-detail text-ink-muted">{t('plans.calendar.intro')}</p>

          <fieldset>
            <legend className="mb-2 text-detail font-medium">{t('plans.calendar.days')}</legend>
            <div className="flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((weekday) => (
                <button
                  key={weekday}
                  type="button"
                  aria-pressed={weekdays.includes(weekday)}
                  aria-label={weekdayName(weekday, 'long')}
                  onClick={() => toggleDay(weekday)}
                  className={choiceChip(weekdays.includes(weekday))}
                >
                  {weekdayName(weekday, 'short')}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="w-32">
            <label htmlFor={`${id}-time`} className="mb-2 block text-detail font-medium">
              {t('plans.calendar.time')}
            </label>
            <input
              id={`${id}-time`}
              type="time"
              value={time}
              onChange={(event) => {
                setStatus(null)
                setTime(event.target.value)
              }}
              className={inputField}
            />
          </div>

          <p className="text-detail text-ink-muted">{t('plans.calendar.later')}</p>

          <div className="flex flex-wrap gap-2">
            <button type="submit" className={primaryButton}>
              {t('plans.calendar.save')}
            </button>
            {canShare ? (
              <button type="button" onClick={handleShare} className={secondaryButton}>
                {t('plans.calendar.share')}
              </button>
            ) : null}
          </div>

          <p
            role="status"
            className={
              status === null
                ? 'sr-only'
                : `text-detail ${status === 'saved' ? 'text-ink-muted' : 'text-danger'}`
            }
          >
            {status ? t(`plans.calendar.${status}`) : null}
          </p>
        </form>
      ) : null}
    </section>
  )
}
