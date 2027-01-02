import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { Chevron } from '@/components/Chevron'
import { DraftNotice } from '@/components/DraftNotice'
import { FormattedText } from '@/components/FormattedText'
import { GeneratorNotes } from '@/components/GeneratorNotes'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { PersonalQuestionsFold } from '@/components/PersonalQuestions'
import { ProfileInvite } from '@/components/ProfileNote'
import { Choices, Question } from '@/components/Question'
import { RoutineStats } from '@/components/RoutineStats'
import { TailorBlocks } from '@/components/TailorBlocks'
import { defaultRoutineEstimatedMinutes } from '@/data/defaultRoutines'
import { sportIds, type SportId, localizedText } from '@/data/exercises'
import { useBelowView } from '@/hooks/useBelowView'
import { useConfirm } from '@/hooks/useConfirm'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useSessions } from '@/hooks/useSessions'
import type { Block } from '@/lib/blockModel'
import { exerciseName } from '@/lib/exerciseRef'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { formatEstimate } from '@/lib/format'
import {
  isRoutineGeneratorDraft,
  loadFormDraft,
  removeFormDraft,
  saveFormDraft,
} from '@/lib/formDrafts'
import { blocksChanged } from '@/lib/libraryVersion'
import { jumpHistory, withJumpLimits } from '@/lib/jumps'
import { numberedName } from '@/lib/planSource'
import { loadProfile, profileAge } from '@/lib/profile'
import { recentTraining, type RecentTraining } from '@/lib/recentTraining'
import {
  anotherSeed,
  asksOtherCardio,
  DEFAULT_SPORT,
  generateRoutine,
  generatorOptions,
  matchingLibraryRoutines,
  routineFocusIds,
  routineGoalIds,
  routineMinutes,
  type RoutineContext,
  surpriseAdds,
  surpriseCovers,
  surpriseReason,
  usesSports,
} from '@/lib/routineGenerator'
import {
  initialRoutineRequest,
  loadRoutineGeneratorOptions,
  requestWithProfile,
  saveRoutineGeneratorOptions,
  withNextSeed,
  type RoutineGeneratorOptions,
} from '@/lib/routineGeneratorOptions'
import type { Routine } from '@/lib/routines'
import {
  bottomBar,
  compactButton,
  primaryButton,
  secondaryButton,
  inputField,
  textLink,
} from '@/lib/styles'
import { suggestionPreferences } from '@/lib/suggestions'
import { countEvent } from '@/lib/usage'
import { longestRunSeconds, runLimitSeconds } from '@/lib/runs'
import { trainingBreak } from '@/lib/trainingBreak'

const DRAFT_KEY = 'routine-generator'

export function RoutineGeneratorPage() {
  const { t, i18n } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
  const language = i18n.resolvedLanguage ?? i18n.language
  const navigate = useNavigate()
  const { currentPlan } = usePlans()
  const { routines, createRoutine } = useRoutines()
  const sessions = useSessions()
  const favoriteKeys = useMemo(loadFavoriteExerciseKeys, [])
  const performedCatalogIds = useMemo(
    () => [
      ...new Set(
        sessions.flatMap((session) =>
          session.items.flatMap((item) => (item.catalogId ? [item.catalogId] : [])),
        ),
      ),
    ],
    [sessions],
  )
  const [draft] = useState(() => loadFormDraft(DRAFT_KEY, isRoutineGeneratorDraft))
  const latest = useMemo(() => recentTraining(sessions, new Date()), [sessions])
  // Edits keep the history they started from, so a later workout does not rename them.
  const [kept, setKept] = useState<RecentTraining | null>(draft ? (draft.recent ?? {}) : null)
  const recent = kept ?? latest
  const [age] = useState(() => profileAge(loadProfile()))
  const [sports] = useState(() => loadProfile()?.sports ?? [])
  const jumps = useMemo(() => jumpHistory(sessions, new Date()), [sessions])
  const longestRun = useMemo(() => longestRunSeconds(sessions, new Date()), [sessions])
  const comeback = useMemo(() => trainingBreak(sessions, new Date()), [sessions])
  const context = useMemo(
    (): Omit<RoutineContext, 'seed'> => ({
      t: (key, params) => String(t(key, params as never)),
      language,
      favoriteKeys,
      performedCatalogIds,
      recentTraining: recent,
      age,
      jumps,
      maxRunSeconds: runLimitSeconds(longestRun, sports),
      longestRunSeconds: longestRun,
      sports,
    }),
    [t, language, favoriteKeys, performedCatalogIds, recent, age, jumps, longestRun, sports],
  )

  const [options, setOptions] = useState((): RoutineGeneratorOptions => {
    if (draft) {
      return draft.options
    }

    const profile = loadProfile()
    const stored = loadRoutineGeneratorOptions()
    if (stored) {
      const remembered = requestWithProfile(stored, profile)
      // A new visit does not repeat the last routine.
      const next = anotherSeed(
        remembered,
        { ...context, seed: remembered.seed },
        { earlier: remembered.earlier },
      )
      return next === null ? remembered : withNextSeed(remembered, next)
    }

    return {
      ...requestWithProfile(initialRoutineRequest(suggestionPreferences(currentPlan)), profile),
      seed: Math.floor(Math.random() * 2 ** 31),
    }
  })
  /** The blocks once the user changed them; null while they are as generated. */
  const [edited, setEdited] = useState<Block[] | null>(draft?.blocks ?? null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [status, setStatus] = useState<'none' | 'changed' | 'no-other'>('none')
  // Gives TailorBlocks a fresh start when the edits are thrown away.
  const [resets, setResets] = useState(0)
  /** The routine this visit saved: a second tap before the page changes must not add another. */
  const saved = useRef<Routine | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const resultRef = useRef<HTMLElement>(null)
  const resultBelow = useBelowView(resultRef)

  // Easier until the user says that they kept training elsewhere.
  const easyStart =
    comeback !== null && !(options.comeback?.since === comeback.since && !options.comeback.easy)
  const asked = useMemo(() => ({ ...options, easyStart }), [options, easyStart])

  // Made once per answers and seed: every call gives new ids, and blocks are told apart by them.
  const generated = useMemo(
    () => generateRoutine(asked, { ...context, seed: asked.seed }),
    [asked, context],
  )
  const preferences = useMemo(
    () => withJumpLimits(generatorOptions(options, generated.focus), { age, jumps }),
    [options, generated.focus, age, jumps],
  )
  const blocks = edited ?? generated.routine.blocks
  const routine = { ...generated.routine, blocks }
  // The answers leave none of the focus: only that is said, and there is no routine to offer.
  const unavailable = generated.notes.find((note) => note.code === 'focus-unavailable')
  const readyMade = unavailable
    ? undefined
    : matchingLibraryRoutines({ ...asked, focus: generated.focus }, 1, context)[0]

  useEffect(() => {
    saveRoutineGeneratorOptions(options)
  }, [options])

  useEffect(() => {
    if (saved.current) {
      return
    }

    if (edited) {
      setSaveFailed(!saveFormDraft(DRAFT_KEY, { options, blocks: edited, recent }))
    } else {
      removeFormDraft(DRAFT_KEY)
      setSaveFailed(false)
    }
  }, [options, edited, recent])

  /** Does it at once, unless the user's changes would go with it. */
  function discardThen(action: () => void) {
    if (edited) {
      ask({
        message: t('routineGenerator.page.discardConfirm'),
        confirm: t('editor.discardChanges'),
        keep: t('editor.keepEditing'),
        onConfirm: action,
      })
    } else {
      action()
    }
  }

  function show(next: RoutineGeneratorOptions) {
    setOptions(next)
    setEdited(null)
    setKept(null)
  }

  function answer(patch: Partial<RoutineGeneratorOptions>) {
    discardThen(() => {
      show({ ...options, earlier: [], ...patch })
      setStatus('none')
    })
  }

  function another() {
    const seed = anotherSeed(
      asked,
      { ...context, seed: options.seed },
      { earlier: options.earlier, varyFocus: true },
    )
    if (seed === null) {
      setStatus('no-other')
    } else {
      discardThen(() => {
        show(withNextSeed(options, seed))
        setStatus('changed')
      })
    }
  }

  function startOver() {
    discardThen(() => {
      setEdited(null)
      setKept(null)
      setResets((count) => count + 1)
      // The pressed button goes with the changes.
      headingRef.current?.focus({ preventScroll: true })
    })
  }

  function changeBlocks(next: Block[]) {
    const changed = blocksChanged(next, generated.routine.blocks)
    setEdited(changed ? next : null)
    setKept(changed ? recent : null)
  }

  function save(): Routine {
    if (saved.current) {
      return saved.current
    }

    const name = numberedName(routine.name, (candidate) =>
      routines.some((item) => item.name === candidate),
    )
    const created = createRoutine({ ...routine, name })
    countEvent('routine-generated')
    saved.current = created
    removeFormDraft(DRAFT_KEY)
    return created
  }

  const adds = surpriseAdds(options.focus, generated.focus)
  const rested = surpriseReason(options.focus, generated.focus, recent)
  const reason = adds
    ? t(`routineGenerator.page.adds.${adds}`)
    : rested
      ? t(`routineGenerator.page.rested.${rested.region}.${rested.when}`)
      : surpriseCovers(options.focus, generated.focus, recent)
        ? t('routineGenerator.page.covers')
        : null
  const hasGoal = !['conditioning', 'cardio', 'mobility', 'sport'].includes(options.focus)
  const sport = options.sport ?? sports[0] ?? DEFAULT_SPORT
  // The user's own first.
  const sportChoices = [...sports, ...sportIds.filter((id) => !sports.includes(id))]
  const statusText =
    status === 'no-other'
      ? t('routineGenerator.page.noOther')
      : status === 'changed'
        ? t('routineGenerator.page.changed', {
            exercises: blocks
              .flatMap((block) => block.exercises)
              .map((exercise) => exerciseName(exercise.ref, language))
              .join(', '),
          })
        : ''

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <BackLink to="/routines">{t('routines.backToRoutines')}</BackLink>
        <h1 className="text-title font-semibold tracking-tight">
          {t('routineGenerator.page.title')}
        </h1>
      </header>

      <DraftNotice
        offered={false}
        saveFailed={saveFailed}
        onRestore={() => {}}
        onDiscard={() => {}}
      />

      <Question label={t('routineGenerator.page.focus')}>
        <Choices
          options={routineFocusIds.map((id) => ({ id, label: t(`routineGenerator.focus.${id}`) }))}
          value={options.focus}
          onChange={(id) => answer(id === 'sport' ? { focus: id, sport } : { focus: id })}
        />
        {options.focus === 'sport' ? (
          <div className="flex flex-col gap-1.5 sm:max-w-xs">
            <label htmlFor="routine-sport" className="text-detail font-medium">
              {t('planGenerator.sport')}
            </label>
            <select
              id="routine-sport"
              value={sport}
              onChange={(event) => answer({ sport: event.target.value as SportId })}
              className={inputField}
            >
              {sportChoices.map((id) => (
                <option key={id} value={id}>
                  {t(`catalog.sports.${id}`)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </Question>

      {hasGoal ? (
        <Question label={t('planGenerator.goal')}>
          <Choices
            options={routineGoalIds.map((id) => ({ id, label: t(`planGenerator.goals.${id}`) }))}
            value={options.goal}
            onChange={(goal) => answer({ goal })}
          />
        </Question>
      ) : null}

      <Question label={t('routineGenerator.page.time')}>
        <Choices
          options={routineMinutes.map((minutes) => ({
            id: minutes,
            label: t('planGenerator.minutes', { count: minutes }),
          }))}
          value={options.minutes}
          onChange={(minutes) => answer({ minutes })}
        />
      </Question>

      {comeback && !['cardio', 'mobility'].includes(options.focus) ? (
        <Question label={t('routineGenerator.page.comeback.label')}>
          <Choices
            options={(['easier', 'usual'] as const).map((id) => ({
              id,
              label: t(`routineGenerator.page.comeback.${id}`),
            }))}
            value={easyStart ? 'easier' : 'usual'}
            onChange={(id) =>
              answer({ comeback: { since: comeback.since, easy: id === 'easier' } })
            }
          />
          <p className="text-detail text-ink-muted">{t('routineGenerator.page.comeback.hint')}</p>
        </Question>
      ) : null}

      <PersonalQuestionsFold
        answers={options}
        onChange={answer}
        asksCardio={asksOtherCardio(options)}
        // What a surprise became, not what was asked.
        sports={usesSports({ ...options, focus: generated.focus }, sports) ? sports : []}
        foldAll
      />

      {readyMade ? (
        <Link
          to={`/library/${readyMade.id}`}
          className="rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail font-medium transition-colors hover:border-accent"
        >
          {t('routineGenerator.page.readyMade', {
            name: localizedText(readyMade.name, language),
            time: formatEstimate(defaultRoutineEstimatedMinutes(readyMade) * 60),
          })}
        </Link>
      ) : null}

      <section
        ref={resultRef}
        aria-labelledby={unavailable ? undefined : 'generated-routine'}
        className="flex flex-col gap-3"
      >
        {unavailable ? null : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2
              id="generated-routine"
              ref={headingRef}
              tabIndex={-1}
              className="text-heading font-semibold tracking-tight outline-none"
            >
              {routine.name}
            </h2>
            <button type="button" onClick={another} className={secondaryButton}>
              {t('routineGenerator.page.another')}
            </button>
          </div>
        )}
        {/* Always in place, so that what appears in it is announced. */}
        <div
          role="status"
          className={
            unavailable ? '' : status === 'no-other' ? 'text-detail text-ink-muted' : 'sr-only'
          }
        >
          {unavailable ? <GeneratorNotes notes={[unavailable]} /> : statusText}
        </div>
        {unavailable ? null : (
          <>
            {reason ? <p className="text-detail font-medium">{reason}</p> : null}
            <ProfileInvite />
            <RoutineStats routine={routine} />
            <FormattedText text={routine.description} className="text-reading text-ink-muted" />
            <GeneratorNotes notes={generated.notes} />
            {edited ? (
              <button type="button" onClick={startOver} className={`${compactButton} self-start`}>
                {t('routineGenerator.page.startOver')}
              </button>
            ) : null}
            <TailorBlocks
              key={`${JSON.stringify(options)}:${resets}`}
              name={routine.name}
              blocks={blocks}
              onChange={changeBlocks}
              preferences={preferences}
            />
          </>
        )}
      </section>

      <Link
        to="/routines/import?create"
        className="inline-flex min-h-11 w-fit items-center text-detail font-medium underline underline-offset-4"
      >
        {t('routineGenerator.page.askAi')}
      </Link>

      <PlanDisclaimer />

      {unavailable ? null : (
        <div data-bottom-bar className={`${bottomBar} max-sm:gap-2`}>
          {resultBelow ? (
            <button
              type="button"
              onClick={() => {
                headingRef.current?.scrollIntoView({ block: 'start' })
                // The pressed button goes once the routine is on the screen.
                headingRef.current?.focus({ preventScroll: true })
              }}
              className={`${textLink} w-full justify-between gap-2 sm:order-last sm:ml-auto sm:w-auto`}
            >
              {t('routineGenerator.page.see', { name: routine.name })}
              <Chevron open={false} />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => void navigate(`/workout/${save().id}`)}
            className={primaryButton}
          >
            {t('routines.start')}
          </button>
          <button
            type="button"
            onClick={() => void navigate(`/routines/${save().id}`, { state: { added: true } })}
            className={`${secondaryButton} max-sm:px-3`}
          >
            {t('library.add')}
          </button>
        </div>
      )}
      {confirmDialog}
    </div>
  )
}
