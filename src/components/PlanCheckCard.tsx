import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { SaveError } from '@/components/history/SaveError'
import { NumberInput } from '@/components/NumberInput'
import { usePlanCheck } from '@/hooks/usePlanCheck'
import { formatDate, formatDateKey, formatNumber } from '@/lib/locale'
import { checkRange, type CheckResult, type CheckTestId } from '@/lib/planCheck'
import type { TrainingPlan } from '@/lib/plans'
import { compactButton, inputField, primaryButton } from '@/lib/styles'

function CheckForm({
  test,
  onLog,
}: {
  test: CheckTestId
  /** False when the result could not be stored. */
  onLog: (typed: number) => boolean
}) {
  const { t } = useTranslation()
  const inputId = useId()
  const [typed, setTyped] = useState<number | null>(null)
  const [problem, setProblem] = useState<'range' | 'save' | null>(null)
  const { min, max } = checkRange(test)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (typed === null || typed < min || typed > max) {
      setProblem('range')
      return
    }
    setProblem(onLog(typed) ? null : 'save')
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2" noValidate>
      <label htmlFor={inputId} className="text-detail font-medium">
        {t(test === 'jump' ? 'plans.check.bestJump' : 'plans.check.distance')}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-32">
          <NumberInput
            id={inputId}
            integer
            inputMode="numeric"
            value={typed}
            onValueChange={setTyped}
            aria-invalid={problem === 'range'}
            aria-describedby={problem === 'range' ? `${inputId}-problem` : undefined}
            className={inputField}
          />
        </div>
        <button type="submit" className={primaryButton}>
          {t('log.save')}
        </button>
      </div>
      {problem === 'range' ? (
        <p id={`${inputId}-problem`} role="alert" className="text-reading text-danger">
          {t('plans.check.range', { min: formatNumber(min), max: formatNumber(max) })}
        </p>
      ) : null}
      {problem === 'save' ? <SaveError /> : null}
    </form>
  )
}

/** One optional measure at the start of a plan and again some weeks later, with both together. */
export function PlanCheckCard({ plan, current }: { plan: TrainingPlan; current: boolean }) {
  const { t } = useTranslation()
  const { state, choose, decline, log } = usePlanCheck(plan)

  // A plan that waits asks for nothing, but keeps what was measured.
  if (!state || (!current && state.step !== 'done')) {
    return null
  }

  const amount = (test: CheckTestId, value: number) =>
    `${formatNumber(value)} ${test === 'jump' ? 'cm' : 'm'}`
  const resultRow = (label: string, test: CheckTestId, { value, performedAt }: CheckResult) => (
    <div>
      <dt className="text-detail font-medium text-ink-muted">
        {label} · {formatDate(performedAt, { dateStyle: 'medium' })}
      </dt>
      <dd className="text-heading font-semibold tabular-nums">{amount(test, value)}</dd>
    </div>
  )

  return (
    <section
      aria-labelledby="plan-check-heading"
      className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
    >
      <div>
        <h2 id="plan-check-heading" className="text-heading font-semibold tracking-tight">
          {state.step === 'offer' ? t('plans.check.title') : t(`plans.check.tests.${state.test}`)}
        </h2>
        {state.step === 'offer' ? (
          <p className="mt-1 text-reading text-ink-muted">{t('plans.check.intro')}</p>
        ) : null}
      </div>

      {state.step === 'offer' ? (
        <ul className="flex flex-wrap gap-2">
          {state.tests.map((test) => (
            <li key={test}>
              <button type="button" onClick={() => choose(test)} className={compactButton}>
                {t(`plans.check.tests.${test}`)}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {state.step === 'wait' || state.step === 'second' || state.step === 'done' ? (
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {resultRow(t('plans.check.first'), state.test, state.first)}
          {state.step === 'done'
            ? resultRow(t('plans.check.second'), state.test, state.second)
            : null}
        </dl>
      ) : null}

      {state.step === 'first' || state.step === 'second' ? (
        <>
          <div className="flex flex-col gap-2 text-detail text-ink-muted">
            {state.test === 'jump' ? (
              <>
                <p>
                  {t(
                    state.step === 'first'
                      ? 'plans.check.jumpPractice'
                      : 'plans.check.jumpPracticeAgain',
                  )}
                </p>
                <p>{t('plans.check.jumpHow')}</p>
              </>
            ) : (
              <p>{t('plans.check.distanceHow')}</p>
            )}
            <p>{t('plans.check.safety')}</p>
          </div>
          <CheckForm
            key={state.step}
            test={state.test}
            onLog={(typed) => log(state.test, typed, t(`plans.check.tests.${state.test}`))}
          />
        </>
      ) : null}

      {state.step === 'wait' ? (
        <p className="text-reading text-ink-muted">
          {t('plans.check.again', { date: formatDateKey(state.from, { dateStyle: 'medium' }) })}
        </p>
      ) : null}

      {state.step === 'done' ? (
        <div className="flex flex-col gap-1">
          <p className="font-medium">
            {t(`plans.check.change.${state.change}`, {
              amount: amount(state.test, Math.abs(state.second.value - state.first.value)),
            })}
          </p>
          <p className="text-reading text-ink-muted">{t('plans.check.varies')}</p>
        </div>
      ) : null}

      {state.step === 'wait' || state.step === 'done' ? (
        <Link
          to="/log"
          className="self-start text-detail font-medium text-accent underline-offset-4 hover:underline"
        >
          {t('plans.check.correct')}
        </Link>
      ) : (
        <div className="flex flex-wrap gap-2">
          {state.step === 'first' ? (
            <button type="button" onClick={() => choose(undefined)} className={compactButton}>
              {t('plans.check.other')}
            </button>
          ) : null}
          <button type="button" onClick={decline} className={compactButton}>
            {t('plans.check.no')}
          </button>
        </div>
      )}
    </section>
  )
}
