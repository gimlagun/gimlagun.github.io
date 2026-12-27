import { useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import { PlanSourcePreview } from '@/components/PlanSourcePreview'
import { WeeklyVolume } from '@/components/WeeklyVolume'
import { useFormDraft } from '@/hooks/useFormDraft'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useToday } from '@/hooks/useToday'
import { blockExercises } from '@/lib/blocks'
import { isDateKey } from '@/lib/dateKey'
import { exerciseCatalogId, exerciseName } from '@/lib/exerciseRef'
import { isRefreshDraft } from '@/lib/formDrafts'
import type { GeneratorOptions } from '@/lib/planGenerator'
import { jumpHistory, withJumpLimits } from '@/lib/jumps'
import { loadProfile, profileAge } from '@/lib/profile'
import { planExerciseKey, refreshSwaps } from '@/lib/planRefresh'
import { normalizeExerciseQuery, type PlanSource } from '@/lib/planSource'
import { addPlanEdit, undoPlanEdit, type PlanSwaps } from '@/lib/planSwaps'
import { weeklyMuscleVolume } from '@/lib/planVolume'
import type { PlanGeneratorConfig, TrainingPlan } from '@/lib/plans'
import { loadSessions } from '@/lib/routines'
import type { Routine } from '@/lib/routines'
import { primaryButton, secondaryButton } from '@/lib/styles'
import { editBlocks } from '@/lib/swapExercise'

/** The plan's routines by weekday, or null when one is missing or two share a name. */
function planRoutines(
  plan: TrainingPlan,
  getRoutine: (id: string) => Routine | undefined,
): { weekday: number; routine: Routine }[] | null {
  const days = plan.days
    .filter((day) => day.routineId !== null)
    .sort((a, b) => a.weekday - b.weekday)
  const found: { weekday: number; routine: Routine }[] = []
  const idByName = new Map<string, string>()

  for (const day of days) {
    const routine = day.routineId ? getRoutine(day.routineId) : undefined
    if (!routine) {
      return null
    }

    const name = normalizeExerciseQuery(routine.name)
    if ((idByName.get(name) ?? routine.id) !== routine.id) {
      return null
    }

    idByName.set(name, routine.id)
    found.push({ weekday: day.weekday, routine })
  }

  return found.length > 0 ? found : null
}

export function PlanRefreshPage() {
  const { t } = useTranslation()
  const { planId } = useParams()
  const { getPlan } = usePlans()
  const plan = planId ? getPlan(planId) : undefined

  if (!plan?.generator) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('plans.notFound')}</h1>
        <Link to="/plans" className={primaryButton}>
          {t('plans.backToPlans')}
        </Link>
      </div>
    )
  }

  return <RefreshBody key={plan.id} plan={plan} config={plan.generator} />
}

function RefreshBody({ plan, config }: { plan: TrainingPlan; config: PlanGeneratorConfig }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const navigate = useNavigate()
  const today = useToday()
  const { archivePlan } = usePlans()
  const { getRoutine } = useRoutines()

  const [seed, setSeed] = useState(config.seed + 1)
  const [kept, setKept] = useState<string[]>([])
  const [edits, setEdits] = useState<PlanSwaps>({})
  const [planName, setPlanName] = useState<string | null>(null)
  const [startDate, setStartDate] = useState<string | null>(null)

  const draft = useFormDraft({
    key: `refresh:${plan.id}`,
    value: {
      seed,
      kept,
      edits,
      name: planName,
      // A half-typed date must not cost the rest of the draft.
      startDate: isDateKey(startDate) ? startDate : null,
    },
    isDraft: isRefreshDraft,
  })

  // `getRoutine` changes on every render: keep the same list while the routines are the same.
  const current = planRoutines(plan, getRoutine)
  const previousDays = useRef(current)
  const sameDays =
    current === null || previousDays.current === null
      ? current === previousDays.current
      : current.length === previousDays.current.length &&
        current.every(
          (entry, index) =>
            entry.weekday === previousDays.current?.[index]?.weekday &&
            entry.routine === previousDays.current[index]?.routine,
        )
  const days = sameDays ? previousDays.current : current
  previousDays.current = days
  const routines = useMemo(() => {
    const byId = new Map(days?.map(({ routine }) => [routine.id, routine]))
    return [...byId.values()]
  }, [days])

  const options = useMemo(
    (): GeneratorOptions => ({
      ...config.options,
      // The user may have moved the training days since the plan was generated.
      weekdays: days ? days.map(({ weekday }) => weekday) : config.options.weekdays,
    }),
    [config, days],
  )
  const [jumpContext] = useState(() => ({
    age: profileAge(loadProfile()),
    jumps: jumpHistory(loadSessions(), new Date()),
  }))
  const swapOptions = useMemo(() => withJumpLimits(options, jumpContext), [options, jumpContext])

  const swaps = useMemo(
    () => refreshSwaps(routines, swapOptions, seed, kept),
    [routines, swapOptions, seed, kept],
  )

  // The exercises the refresh replaced, by day key and Exercise id (which survives edits).
  const replaced = useMemo(() => {
    const byId = new Map<string, { toCatalogId: string; was: string; keepKey: string }>()
    routines.forEach((routine, index) => {
      for (const swap of swaps[index] ?? []) {
        const block = routine.blocks[swap.blockIndex]
        const original = block ? blockExercises(block)[swap.exerciseIndex] : undefined
        if (original) {
          byId.set(`routine:${routine.name}|${original.id}`, {
            toCatalogId: swap.exerciseId,
            was: exerciseName(original.ref, language),
            keepKey: planExerciseKey(routine, original),
          })
        }
      }
    })

    return byId
  }, [routines, swaps, language])

  // Refresh swaps first, then the user's edits: swaps never change an index.
  const appliedEdits = useMemo((): PlanSwaps => {
    const keyed: PlanSwaps = {}
    routines.forEach((routine, index) => {
      const key = `routine:${routine.name}`
      const list = [...(swaps[index] ?? []), ...(edits[key] ?? [])]
      if (list.length > 0) {
        keyed[key] = list
      }
    })

    return keyed
  }, [routines, swaps, edits])

  const volume = useMemo(
    () =>
      weeklyMuscleVolume(
        (days ?? []).map(({ routine }) => ({
          blocks: (appliedEdits[`routine:${routine.name}`] ?? []).reduce(
            (blocks, edit) => editBlocks(blocks, edit),
            routine.blocks,
          ),
        })),
      ),
    [days, appliedEdits],
  )

  const source = useMemo(
    (): PlanSource => ({
      planSourceVersion: 1,
      name: plan.name,
      description: plan.description,
      days: (days ?? []).map(({ weekday, routine }) => ({ weekday, routine: routine.name })),
      routines: [],
    }),
    [plan, days],
  )

  const newWeek = (
    <Link to={`/plans/generate?refresh=${plan.id}`} className={secondaryButton}>
      {t('plans.refresh.newWeek')}
    </Link>
  )

  const heading = (
    <header className="flex flex-col gap-3">
      <BackLink to={`/plans/${plan.id}`}>{t('plans.backToPlan')}</BackLink>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {t('plans.refreshExercises')}
      </h1>
      <p className="text-ink-muted">{t('plans.refresh.intro', { plan: plan.name })}</p>
    </header>
  )

  if (!days) {
    // A routine is gone, or two share a name: a refresh could not tell them apart.
    return (
      <div className="flex max-w-3xl flex-col gap-6 pb-6">
        {heading}
        <p className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm text-ink-muted">
          {t('plans.refresh.unavailable')}
        </p>
        <div>{newWeek}</div>
      </div>
    )
  }

  const nothingToChange = swaps.every((list) => list.length === 0) && kept.length === 0

  function restoreDraft() {
    const offer = draft.offer
    if (!offer || (draft.dirty && !window.confirm(t('editor.unsavedConfirm')))) {
      return
    }

    setSeed(offer.seed)
    setKept(offer.kept)
    setEdits(offer.edits)
    setPlanName(offer.name)
    setStartDate(offer.startDate !== null && offer.startDate < today ? null : offer.startDate)
    draft.dismissOffer()
  }

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-6">
      {heading}

      <DraftNotice
        offered={draft.offer !== null}
        saveFailed={draft.saveFailed}
        onRestore={restoreDraft}
        onDiscard={draft.dismissOffer}
      />

      {nothingToChange ? (
        <p className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-sm text-ink-muted">
          {t('plans.refresh.nothing')}
        </p>
      ) : null}

      <PlanSourcePreview
        source={source}
        ownRoutines={routines}
        generator={{ options, seed, custom: config.custom }}
        reuseByName
        name={planName}
        onNameChange={setPlanName}
        startDate={startDate}
        onStartDateChange={setStartDate}
        onSaved={(newPlanId) => {
          draft.clear()
          archivePlan(plan.id)
          navigate(`/plans/${newPlanId}`)
        }}
        swaps={appliedEdits}
        onEdit={(key, change) => setEdits((previous) => addPlanEdit(previous, key, change))}
        onUndoEdit={(key) => setEdits((previous) => undoPlanEdit(previous, key))}
        swapOptions={swapOptions}
        volume={<WeeklyVolume volume={volume} />}
        exerciseNote={(exercise, key) => {
          const change = replaced.get(`${key}|${exercise.id}`)
          return change && change.toCatalogId === exerciseCatalogId(exercise.ref)
            ? {
                was: change.was,
                onKeep: () => setKept((previous) => [...previous, change.keepKey]),
              }
            : null
        }}
        toolbar={
          <div className="flex flex-wrap items-center gap-2">
            {nothingToChange ? null : (
              <button
                type="button"
                onClick={() => setSeed((previous) => previous + 1)}
                className={secondaryButton}
              >
                {t('plans.refresh.again')}
              </button>
            )}
            {newWeek}
          </div>
        }
      />
    </div>
  )
}
