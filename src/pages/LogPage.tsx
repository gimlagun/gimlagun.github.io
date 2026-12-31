import { useId, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { BackLink } from '@/components/BackLink'
import { ExerciseCatalogPicker } from '@/components/ExerciseCatalogPicker'
import { SaveError } from '@/components/history/SaveError'
import { NumberInput } from '@/components/NumberInput'
import { exerciseCatalog, localizedText, type CatalogExercise } from '@/data/exercises'
import { useWeightUnit } from '@/hooks/useWeightUnit'
import { catalogIdForName, exerciseTakesWeight } from '@/lib/exerciseRef'
import { MAX_TARGET_VALUE } from '@/lib/limits'
import { formatDate } from '@/lib/locale'
import {
  appendLoggedResult,
  createLoggedResult,
  loadLoggedResults,
  removeLoggedResult,
  type LoggedResult,
} from '@/lib/loggedResults'
import { formatMetricValue, metricOptions } from '@/lib/metrics'
import { localDateKey } from '@/lib/dateKey'
import { catalogExerciseRef, loadSessions, type Metric } from '@/lib/routines'
import { inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { formatWeight, toKilograms } from '@/lib/units'
import { weightInputMax } from '@/lib/weightInput'

type DraftSet = {
  value: number | null
  /** In the preferred display unit until it is saved. */
  weight: number | null
}

/** The chosen day as a timestamp: now for today, midday otherwise, so entries keep their date. */
function performedAtFromDate(dateKey: string): string {
  if (dateKey === localDateKey(new Date())) {
    return new Date().toISOString()
  }

  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey)
  if (!match) {
    return new Date().toISOString()
  }

  const [, year, month, day] = match
  return new Date(Number(year), Number(month) - 1, Number(day), 12).toISOString()
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-5"
    >
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" />
    </svg>
  )
}

function MinusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      className="size-4"
    >
      <path d="M5 12h14" />
    </svg>
  )
}

export function LogPage() {
  const { t, i18n } = useTranslation()
  const unit = useWeightUnit()
  const language = i18n.resolvedLanguage ?? i18n.language
  const idPrefix = useId()
  const [catalogOpen, setCatalogOpen] = useState(false)
  const [exerciseName, setExerciseName] = useState('')
  const [catalogId, setCatalogId] = useState<string | null>(null)
  const [metric, setMetric] = useState<Metric>('reps')
  const [draftSets, setDraftSets] = useState<DraftSet[]>([{ value: null, weight: null }])
  const [dateKey, setDateKey] = useState(() => localDateKey(new Date()))
  const [results, setResults] = useState<LoggedResult[]>(loadLoggedResults)
  const [saved, setSaved] = useState(false)
  const [failed, setFailed] = useState<'save' | 'delete' | null>(null)
  const [usedNames] = useState(() =>
    loadSessions().flatMap((session) => session.items.map((item) => item.exerciseName)),
  )
  // Names to offer while typing: what the user already did first, then the catalog.
  const suggestions = [
    ...new Set([
      ...results.map((result) => result.exerciseName),
      ...usedNames,
      ...exerciseCatalog.map((exercise) => localizedText(exercise.name, language)),
    ]),
  ]

  const orderedResults = [...results].sort((a, b) => b.performedAt.localeCompare(a.performedAt))
  // A typed catalog name joins that exercise's history.
  const chosenId = catalogId ?? catalogIdForName(exerciseName)
  const asksWeight =
    metric === 'reps' && (chosenId === null || exerciseTakesWeight(catalogExerciseRef(chosenId)))
  const canSave = exerciseName.trim().length > 0 && draftSets.some((set) => set.value !== null)

  function updateSet(index: number, patch: Partial<DraftSet>) {
    setDraftSets((previous) =>
      previous.map((set, setIndex) => (setIndex === index ? { ...set, ...patch } : set)),
    )
  }

  function addSet() {
    setDraftSets((previous) => [
      ...previous,
      { value: null, weight: previous.at(-1)?.weight ?? null },
    ])
  }

  function removeSet(index: number) {
    setDraftSets((previous) => previous.filter((_, setIndex) => setIndex !== index))
  }

  function chooseCatalogExercise(exercise: CatalogExercise) {
    setExerciseName(localizedText(exercise.name, language))
    setCatalogId(exercise.id)
    setMetric(exercise.metric)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canSave) {
      return
    }

    const sets = draftSets.flatMap((set) =>
      set.value === null
        ? []
        : [
            {
              value: set.value,
              weightKg: asksWeight && set.weight !== null ? toKilograms(set.weight, unit) : null,
            },
          ],
    )

    const stored = appendLoggedResult(
      createLoggedResult({
        exerciseName: exerciseName.trim(),
        catalogId: chosenId,
        metric,
        sets,
        performedAt: performedAtFromDate(dateKey),
      }),
    )

    // Nothing was stored: keep the form as typed.
    setFailed(stored ? null : 'save')
    if (!stored) {
      setSaved(false)
      return
    }

    setResults(loadLoggedResults())
    setExerciseName('')
    setCatalogId(null)
    setDraftSets([{ value: null, weight: null }])
    setSaved(true)
  }

  function handleDelete(result: LoggedResult) {
    if (!window.confirm(t('log.deleteConfirm', { name: result.exerciseName }))) {
      return
    }

    setSaved(false)
    setFailed(removeLoggedResult(result.id) ? null : 'delete')
    setResults(loadLoggedResults())
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header className="flex flex-col gap-2">
        <BackLink to="/progress">{t('log.backToProgress')}</BackLink>
        <h1 className="text-title font-semibold tracking-tight">{t('log.title')}</h1>
        <p className="text-ink-muted">{t('log.subtitle')}</p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-raised p-5 sm:p-6"
      >
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor={`${idPrefix}-name`} className="text-detail font-medium">
              {t('log.exerciseName')}
            </label>
            <button
              type="button"
              onClick={() => setCatalogOpen(true)}
              className="-mt-2 -mb-1.5 inline-flex min-h-11 items-center text-detail font-semibold text-accent underline-offset-4 hover:underline"
            >
              {t('log.chooseFromCatalog')}
            </button>
          </div>
          <input
            id={`${idPrefix}-name`}
            required
            value={exerciseName}
            onChange={(event) => {
              setExerciseName(event.target.value)
              setCatalogId(null)
            }}
            placeholder={t('log.exerciseNamePlaceholder')}
            list={`${idPrefix}-names`}
            autoComplete="off"
            className={inputField}
          />

          <datalist id={`${idPrefix}-names`}>
            {suggestions.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>

          <ExerciseCatalogPicker
            open={catalogOpen}
            onClose={() => setCatalogOpen(false)}
            onSelect={chooseCatalogExercise}
            onSelectCustom={(name) => {
              setExerciseName(name)
              setCatalogId(null)
            }}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}-metric`} className="text-detail font-medium">
              {t('log.metric')}
            </label>
            <select
              id={`${idPrefix}-metric`}
              value={metric}
              onChange={(event) => setMetric(event.target.value as Metric)}
              className={inputField}
            >
              {metricOptions.map((option) => (
                <option key={option} value={option}>
                  {t(`metrics.${option}`)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${idPrefix}-date`} className="text-detail font-medium">
              {t('log.date')}
            </label>
            <input
              id={`${idPrefix}-date`}
              type="date"
              required
              max={localDateKey(new Date())}
              value={dateKey}
              onChange={(event) => setDateKey(event.target.value)}
              className={inputField}
            />
          </div>
        </div>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-detail font-medium">{t('log.sets')}</legend>
          <ol className="flex flex-col gap-2">
            {draftSets.map((set, index) => (
              <li key={index} className="flex items-end gap-2">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <label
                    htmlFor={`${idPrefix}-set-${index}`}
                    className="text-detail text-ink-muted"
                  >
                    {t('log.set', { index: index + 1 })} · {t(`metrics.${metric}`)}
                  </label>
                  <NumberInput
                    id={`${idPrefix}-set-${index}`}
                    min={0}
                    max={MAX_TARGET_VALUE}
                    value={set.value}
                    onValueChange={(value) => updateSet(index, { value })}
                    aria-label={`${t('log.set', { index: index + 1 })} · ${t(`metrics.${metric}`)}`}
                    className={inputField}
                  />
                </div>

                {asksWeight ? (
                  <div className="flex w-24 flex-col gap-1 sm:w-28">
                    <label
                      htmlFor={`${idPrefix}-weight-${index}`}
                      className="text-detail text-ink-muted"
                    >
                      {t('log.weight', { unit })}
                    </label>
                    <NumberInput
                      id={`${idPrefix}-weight-${index}`}
                      min={0}
                      max={weightInputMax(unit)}
                      value={set.weight}
                      onValueChange={(weight) => updateSet(index, { weight })}
                      aria-label={`${t('log.set', { index: index + 1 })} · ${t('log.weight', { unit })}`}
                      className={inputField}
                    />
                  </div>
                ) : null}

                {draftSets.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeSet(index)}
                    aria-label={t('log.removeSet', { index: index + 1 })}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl border border-line text-ink-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    <MinusIcon />
                  </button>
                ) : null}
              </li>
            ))}
          </ol>
          <button type="button" onClick={addSet} className={`${secondaryButton} self-start`}>
            {t('log.addSet')}
          </button>
        </fieldset>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!canSave}
            className={`${primaryButton} disabled:cursor-not-allowed disabled:opacity-40`}
          >
            {t('log.save')}
          </button>
          {saved ? (
            <p role="status" className="text-detail font-medium">
              {t('log.saved')}
            </p>
          ) : null}
          {failed === 'save' ? <SaveError /> : null}
        </div>
      </form>

      <section className="flex flex-col gap-3">
        <h2 className="text-heading font-semibold tracking-tight">{t('log.loggedResults')}</h2>
        {failed === 'delete' ? <SaveError /> : null}

        {orderedResults.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface-raised px-6 py-10 text-center">
            <p className="mx-auto max-w-md text-reading text-ink-muted">{t('log.emptyBody')}</p>
          </div>
        ) : (
          <ol className="flex flex-col gap-3">
            {orderedResults.map((result) => (
              <li key={result.id}>
                <article className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-line bg-surface-raised p-4 sm:p-5">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{result.exerciseName}</h3>
                    <p className="text-detail text-ink-muted">
                      {formatDate(result.performedAt, { dateStyle: 'medium' })} ·{' '}
                      {t(`metrics.${result.metric}`)}
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {result.sets.map((set, index) => (
                        <li
                          key={index}
                          className="rounded-md border border-line px-2 py-0.5 text-detail tabular-nums"
                        >
                          {formatMetricValue(result.metric, set.value)}
                          {set.weightKg !== null
                            ? ` × ${formatWeight(set.weightKg, unit)} ${unit}`
                            : ''}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDelete(result)}
                    aria-label={t('log.delete', { name: result.exerciseName })}
                    className="inline-flex size-11 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-surface hover:text-danger"
                  >
                    <TrashIcon />
                  </button>
                </article>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}
