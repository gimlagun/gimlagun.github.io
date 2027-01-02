import { useEffect, useMemo, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { AiAnswerForm } from '@/components/AiAnswerForm'
import { AiMessage } from '@/components/AiMessage'
import { Disclosure } from '@/components/Disclosure'
import { FormattedText } from '@/components/FormattedText'
import { answerSummary } from '@/components/answerSummary'
import { BackLink } from '@/components/BackLink'
import { DraftNotice } from '@/components/DraftNotice'
import { NumberInput } from '@/components/NumberInput'
import { PersonalQuestions } from '@/components/PersonalQuestions'
import { PlanDisclaimer } from '@/components/PlanDisclaimer'
import { RoutineStats } from '@/components/RoutineStats'
import { TailorBlocks } from '@/components/TailorBlocks'
import { UnknownExercises } from '@/components/UnknownExercises'
import { createRoutineFromDefault, libraryRoutine } from '@/data/defaultRoutines'
import { equipmentIds, type EquipmentId } from '@/data/exercises'
import type { EaseOnArea, ExperienceLevel } from '@/data/planTemplates'
import { useActiveWorkout } from '@/hooks/useActiveWorkout'
import { useConfirm } from '@/hooks/useConfirm'
import { useFormDraft } from '@/hooks/useFormDraft'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { useSessions } from '@/hooks/useSessions'
import type { Block } from '@/lib/blockModel'
import { exerciseName } from '@/lib/exerciseRef'
import { loadFavoriteExerciseKeys } from '@/lib/favorites'
import { isRoutineImportDraft, loadFormDraft, type RoutineImportDraft } from '@/lib/formDrafts'
import { estimatedMinutes } from '@/lib/format'
import { knownAnswers } from '@/lib/knownAnswers'
import { blocksEquipment, isFromLibrary } from '@/lib/libraryVersion'
import type { PlanAnswerFix } from '@/lib/planAnswer'
import type { GeneratorOptions } from '@/lib/planGenerator'
import { plansUsingRoutine } from '@/lib/plans'
import {
  copyNameOf,
  locatePlanError,
  normalizeExerciseQuery,
  type ExerciseOverride,
  type PlanSourceError,
  type PlanSourceErrorCode,
  type PlanSourceRoutine,
} from '@/lib/planSource'
import { loadRoutineGeneratorOptions } from '@/lib/routineGeneratorOptions'
import {
  buildRoutineChangePrompt,
  buildRoutineCreatePrompt,
  buildRoutineRepairPrompt,
} from '@/lib/routinePrompt'
import {
  checkRoutine,
  compileRoutineSource,
  parseRoutineSource,
  routineChanges,
} from '@/lib/routineSource'
import type { ExerciseRef, Routine, RoutineInput } from '@/lib/routines'
import {
  bottomBar,
  choiceChip,
  compactButton,
  inputField,
  primaryButton,
  secondaryButton,
} from '@/lib/styles'
import { routineEstimate } from '@/lib/timeEstimate'
import { buildTrainingSummary } from '@/lib/trainingSummary'
import { countEvent } from '@/lib/usage'

/** Requests to tap. One that names a time sets it too, or the prompt would ask for two. */
const CHANGE_EXAMPLES = [
  { text: 'routineImport.examples.supersets', minutes: 30 },
  { text: 'routineImport.examples.quiet' },
  { text: 'routineImport.examples.back' },
  { text: 'routineImport.examples.circuit' },
] as const

const CREATE_EXAMPLES = [
  { text: 'routineImport.create.examples.emom', minutes: 20 },
  { text: 'routineImport.create.examples.partner' },
  { text: 'routineImport.create.examples.race' },
  { text: 'routineImport.create.examples.ladder' },
] as const

/** Errors about the whole text, which need no place in the routine. */
const TEXT_ERRORS = new Set<PlanSourceErrorCode>([
  'invalidJson',
  'incomplete',
  'promptPasted',
  'isPlan',
])

/** The answer is another thing: the AI has nothing to correct. */
const NO_REPAIR = new Set<PlanSourceErrorCode>(['promptPasted', 'isPlan'])

type Original = RoutineInput & Partial<Pick<Routine, 'id'>>

/** What a new routine is compared with. */
const NOTHING = { name: '', description: '', blocks: [] }

/**
 * One routine with the user's own AI: a change to theirs (`?change=<routineId>`) or to one of the
 * library (`?library=<libraryId>`), or else a new one from their words (`?create`).
 */
export function RoutineImportPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const [round, setRound] = useState(0)
  const [searchParams] = useSearchParams()
  const { routines, getRoutine } = useRoutines()
  const changeId = searchParams.get('change')
  const libraryId = searchParams.get('library')
  const own = changeId
    ? getRoutine(changeId)
    : routines.find((routine) => libraryId && routine.libraryRoutineId === libraryId)
  const library = useMemo(() => {
    const found = !changeId && libraryId ? libraryRoutine(libraryId) : undefined
    return found ? createRoutineFromDefault(found, language) : undefined
  }, [changeId, libraryId, language])
  // In the user's list a library routine has their weights.
  const original: Original | undefined = own ?? library
  const creating = !changeId && !libraryId

  if (!original && !creating) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-title font-semibold">{t('routines.notFound')}</h1>
        <Link to="/routines" className={primaryButton}>
          {t('routines.backToRoutines')}
        </Link>
      </div>
    )
  }

  const key = creating ? 'create' : (own?.id ?? `library:${libraryId}`)
  return (
    <RoutineImportForm
      key={`${key}:${round}`}
      draftKey={`routine-import:${key}`}
      original={original}
      backTo={
        creating
          ? '/routines/generate'
          : changeId
            ? `/routines/${changeId}`
            : `/library/${libraryId}`
      }
      restarted={round > 0}
      onStartOver={() => setRound((previous) => previous + 1)}
    />
  )
}

function RoutineImportForm({
  original,
  draftKey,
  backTo,
  restarted,
  onStartOver,
}: {
  /** The routine to change, or undefined to write a new one. */
  original: Original | undefined
  draftKey: string
  backTo: string
  /** The user chose to start over: the page begins at its title. */
  restarted: boolean
  onStartOver: () => void
}) {
  const { t, i18n } = useTranslation()
  const { ask, confirmDialog } = useConfirm()
  const navigate = useNavigate()
  const { routines, createRoutine, updateRoutine } = useRoutines()
  const { plans } = usePlans()
  const active = useActiveWorkout()
  const language = i18n.resolvedLanguage ?? i18n.language
  const fromLibrary = isFromLibrary({ libraryRoutineId: original?.libraryRoutineId ?? null })
  /** The routine to update; the library owns its own, so those only give a new one. */
  const ownId = fromLibrary ? undefined : original?.id

  // Applied, not offered: this flow sends the user to another app, and a phone may reload the page
  // before they come back.
  const [restored] = useState(() => loadFormDraft(draftKey, isRoutineImportDraft))
  const [known] = useState(() => {
    const answers = knownAnswers()
    if (!original) {
      // The link is on the generator: its answers of a moment ago are the ones that count.
      const asked = loadRoutineGeneratorOptions()
      return asked
        ? {
            ...answers,
            experience: asked.experience,
            equipment: asked.equipment,
            easeOn: asked.easeOn,
            sessionMinutes: asked.minutes,
          }
        : answers
    }

    const needed = blocksEquipment(original.blocks)
    return {
      ...answers,
      sessionMinutes: Math.max(5, estimatedMinutes(routineEstimate(original.blocks))),
      // Whoever has the routine has what it needs, until they say otherwise.
      equipment: equipmentIds.filter((id) => answers.equipment.includes(id) || needed.includes(id)),
    }
  })

  const [request, setRequest] = useState(restored?.request ?? '')
  const [sessionMinutes, setSessionMinutes] = useState(
    restored?.sessionMinutes ?? known.sessionMinutes,
  )
  const [experience, setExperience] = useState<ExperienceLevel>(
    restored?.experience ?? known.experience,
  )
  const [equipment, setEquipment] = useState<EquipmentId[]>(restored?.equipment ?? known.equipment)
  const [easeOn, setEaseOn] = useState<EaseOnArea[]>(restored?.easeOn ?? known.easeOn)
  const [includeTraining, setIncludeTraining] = useState(restored?.includeTraining ?? false)
  const sessions = useSessions()
  const training = useMemo(
    () => buildTrainingSummary(sessions, loadFavoriteExerciseKeys(), new Date()),
    [sessions],
  )

  const [answer, setAnswer] = useState(restored?.answer ?? '')
  const [errors, setErrors] = useState<PlanSourceError[]>([])
  const [review, setReview] = useState<{
    source: PlanSourceRoutine
    fixes: PlanAnswerFix[]
  } | null>(() => {
    const result = restored?.reviewing ? parseRoutineSource(restored.answer) : null
    return result?.ok ? result : null
  })
  const [overrides, setOverrides] = useState<Record<string, ExerciseOverride>>(
    restored?.overrides ?? {},
  )
  const [edited, setEdited] = useState<Block[] | null>(restored?.edited ?? null)
  const [name, setName] = useState<string | null>(restored?.name ?? null)

  // After a reload the prompt may be in the other app already: then the answer comes next.
  const [handedOver, setHandedOver] = useState(restored !== null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const reviewRef = useRef<HTMLHeadingElement>(null)
  const [previews, setPreviews] = useState(0)

  const draft = useFormDraft<RoutineImportDraft>({
    key: draftKey,
    value: {
      request,
      sessionMinutes,
      experience,
      equipment,
      easeOn,
      includeTraining,
      answer,
      reviewing: review !== null,
      overrides,
      edited,
      name,
    },
    isDraft: isRoutineImportDraft,
  })

  useEffect(() => {
    if (restarted) {
      window.scrollTo(0, 0)
      headingRef.current?.focus({ preventScroll: true })
    }
  }, [restarted])

  useEffect(() => {
    // The review opens below the answer, out of sight on a phone.
    if (previews > 0) {
      reviewRef.current?.focus({ preventScroll: true })
      reviewRef.current?.scrollIntoView({ block: 'start' })
    }
  }, [previews])

  const compiled = useMemo(
    () => (review ? compileRoutineSource(review.source, original ?? NOTHING, overrides) : null),
    [review, original, overrides],
  )
  const blocks = edited ?? compiled?.routine.blocks ?? []

  const preferences = useMemo(
    (): GeneratorOptions => ({
      goal: 'fitness',
      sport: null,
      experience,
      timesPerWeek: known.timesPerWeek,
      sessionMinutes,
      equipment,
      easeOn,
    }),
    [experience, known, sessionMinutes, equipment, easeOn],
  )

  function startOver() {
    const restart = () => {
      draft.clear()
      onStartOver()
    }
    if (draft.dirty) {
      ask({
        message: t('editor.unsavedConfirm'),
        confirm: t('editor.discardChanges'),
        keep: t('editor.keepEditing'),
        onConfirm: restart,
      })
    } else {
      restart()
    }
  }

  /** Another answer is another routine: the errors and the review of the previous one go. */
  function changeAnswer(next: string) {
    setAnswer(next)
    setErrors([])
    setReview(null)
    setOverrides({})
    setEdited(null)
    setName(null)
  }

  /** A whole answer goes straight to the review. */
  function receiveAnswer(text: string) {
    // The same answer again keeps the choices made in its review.
    if (text !== answer) {
      changeAnswer(text)
    }

    const result = parseRoutineSource(text)
    setErrors(result.ok ? [] : result.errors)
    setReview(result.ok ? result : null)
    if (result.ok) {
      setPreviews((previous) => previous + 1)
    }
  }

  function chooseExercise(query: string, choice: ExerciseOverride) {
    const choose = () => {
      setEdited(null)
      setOverrides((previous) => ({ ...previous, [query]: choice }))
    }
    // The changes were made on the blocks that this choice builds again.
    if (edited) {
      ask({
        message: t('routineImport.choiceResets'),
        confirm: t('editor.discardChanges'),
        keep: t('routineImport.keepChanges'),
        onConfirm: choose,
      })
    } else {
      choose()
    }
  }

  /** Where something is in the routine, in the user's words. */
  function describePath(path: string): string {
    const { block, exercise, field } = locatePlanError(`routines[0].${path}`, '')
    return [
      block === undefined ? undefined : t('planImport.location.block', { number: block }),
      exercise === undefined ? undefined : t('planImport.location.exercise', { number: exercise }),
      field && i18n.exists(`planImport.fields.${field}`)
        ? t(`planImport.fields.${field}`)
        : undefined,
    ]
      .filter(Boolean)
      .join(', ')
  }

  function describeError({ code, path }: PlanSourceError): string {
    const message = i18n.exists(`routineImport.errors.${code}`)
      ? t(`routineImport.errors.${code}`)
      : t(`planImport.errors.${code}`)
    const where = TEXT_ERRORS.has(code) || code === 'invalidVersion' ? '' : describePath(path)
    return where ? `${where}: ${message}` : message
  }

  /** Nothing in the text could be read as a routine. */
  const textError = errors.find(({ code }) => TEXT_ERRORS.has(code))

  function save(asNew: boolean) {
    if (!compiled) {
      return
    }

    const chosen = name?.trim() || compiled.routine.name
    const { description } = compiled.routine
    if (ownId && !asNew) {
      updateRoutine(ownId, { name: chosen, description, blocks })
      draft.clear()
      void navigate(`/routines/${ownId}`)
      return
    }

    const taken = new Set(
      [...(original ? [original.name] : []), ...routines.map((routine) => routine.name)].map(
        normalizeExerciseQuery,
      ),
    )
    const isTaken = (value: string) => taken.has(normalizeExerciseQuery(value))
    const created = createRoutine({
      name: isTaken(chosen) ? copyNameOf(chosen, isTaken) : chosen,
      description,
      blocks,
      libraryRoutineId: null,
      ...(original?.readySeconds === undefined ? {} : { readySeconds: original.readySeconds }),
    })
    // As a copy of it does: the user's own routine comes from none of the counted places.
    if (!original) {
      countEvent('routine-imported')
    } else if (fromLibrary) {
      countEvent('routine-library')
    }
    draft.clear()
    void navigate(`/routines/${created.id}`, { state: { added: true } })
  }

  /** One step has the main button: the prompt, then its answer, and at the end the bar of the review. */
  const step = review ? 'review' : handedOver ? 'answer' : 'describe'

  const promptOptions = {
    sessionMinutes,
    equipment,
    experience,
    easeOn,
    outputLanguage: language,
    training: includeTraining ? training : null,
  }
  const prompt = original
    ? buildRoutineChangePrompt(promptOptions, {
        request,
        routine: original,
        minutes: estimatedMinutes(routineEstimate(original.blocks)),
      })
    : buildRoutineCreatePrompt(promptOptions, request)
  const examples = original ? CHANGE_EXAMPLES : CREATE_EXAMPLES

  const summary = answerSummary({ experience, equipment, easeOn }, t, language)
  const planCount = ownId ? plansUsingRoutine(plans, ownId).length : 0
  const inProgress = ownId !== undefined && active?.startedAt != null && active.routine.id === ownId

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <BackLink to={backTo}>{original?.name ?? t('routineGenerator.page.title')}</BackLink>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-title font-semibold tracking-tight outline-none"
        >
          {t(original ? 'planImport.changeTitle' : 'planImport.title')}
        </h1>
        <p className="mt-2 text-ink-muted">
          {original
            ? t(ownId ? 'routineImport.notice' : 'routineImport.noticeLibrary', {
                routine: original.name,
              })
            : t('routineImport.create.notice')}
        </p>
      </header>

      {restored ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail">
          <span>{t('planImport.resumed')}</span>
          <button type="button" onClick={startOver} className={compactButton}>
            {t('planImport.startOver')}
          </button>
        </div>
      ) : null}
      <DraftNotice
        offered={false}
        saveFailed={draft.saveFailed}
        onRestore={draft.dismissOffer}
        onDiscard={draft.dismissOffer}
      />

      <section className="flex flex-col gap-6">
        <h2 className="text-heading font-semibold tracking-tight">
          {t(original ? 'planImport.changeStep' : 'routineImport.create.step')}
        </h2>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="routine-request" className="text-reading font-semibold">
            {t(original ? 'planImport.change' : 'routineImport.create.request')}
          </label>
          <textarea
            id="routine-request"
            rows={3}
            value={request}
            onChange={(event) => setRequest(event.target.value)}
            placeholder={t(
              original ? 'routineImport.placeholder' : 'routineImport.create.placeholder',
            )}
            className={`${inputField} min-h-20 py-3`}
          />
          <div
            role="group"
            aria-label={t('routineImport.examplesLabel')}
            className="mt-1.5 flex flex-wrap gap-2"
          >
            {examples.map(({ text, ...example }) => (
              <button
                key={text}
                type="button"
                onClick={() => {
                  setRequest(t(text))
                  if ('minutes' in example) {
                    setSessionMinutes(example.minutes)
                  }
                }}
                className={`${choiceChip(false)} min-h-11 px-4 text-left`}
              >
                {t(text)}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-1.5 sm:max-w-xs">
          <label htmlFor="routine-minutes" className="text-reading font-semibold">
            {t('planImport.sessionMinutes')}
          </label>
          <NumberInput
            id="routine-minutes"
            inputMode="numeric"
            min={5}
            integer
            value={sessionMinutes}
            onValueChange={(next) => setSessionMinutes(next ?? 5)}
            className={inputField}
          />
        </div>

        <Disclosure
          boxed
          summary={
            <>
              {t('routineImport.answers')}
              <span className="font-normal text-ink-muted">
                {' · '}
                {[summary.experience, summary.equipment, summary.easeOn]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </>
          }
        >
          <div className="mt-3 flex flex-col gap-6">
            <PersonalQuestions
              answers={{ experience, equipment, easeOn, otherCardio: null, balance: null }}
              onChange={(patch) => {
                if (patch.experience) {
                  setExperience(patch.experience)
                }
                if (patch.equipment) {
                  setEquipment(patch.equipment)
                }
                if (patch.easeOn) {
                  setEaseOn(patch.easeOn)
                }
              }}
              only={['experience', 'equipment', 'easeOn']}
            />
          </div>
        </Disclosure>

        {training ? (
          <label className="flex items-start gap-3 text-detail">
            <input
              type="checkbox"
              className="mt-1"
              checked={includeTraining}
              onChange={(event) => setIncludeTraining(event.target.checked)}
            />
            <span>
              <span className="block font-medium">{t('planImport.includeTraining')}</span>
              <span className="block text-ink-muted">{t('planImport.includeTrainingHint')}</span>
            </span>
          </label>
        ) : null}

        <p className="text-reading text-ink-muted">
          {t(original ? 'routineImport.privacy' : 'planImport.privacy')}
        </p>
        <AiMessage
          text={prompt}
          disabled={request.trim() === ''}
          copyLabel={t('planImport.copyPrompt')}
          showLabel={t('planImport.showPrompt')}
          primary={step === 'describe'}
          onHandedOver={() => setHandedOver(true)}
        />
      </section>

      <AiAnswerForm
        answer={answer}
        onChange={changeAnswer}
        onReceive={receiveAnswer}
        problem={
          errors.length > 0
            ? {
                whole: textError ? describeError(textError) : null,
                title: t('routineImport.errorsTitle'),
                details: errors.map(
                  (error) => `${describeError(error)}${error.detail ? ` (${error.detail})` : ''}`,
                ),
                repair:
                  textError && NO_REPAIR.has(textError.code)
                    ? null
                    : buildRoutineRepairPrompt(errors, answer),
              }
            : null
        }
        previewLabel={t('routineImport.previewAction')}
        startOpen={answer.trim() !== '' && review === null}
        primary={step === 'answer'}
      />
      {textError?.code === 'isPlan' ? (
        <Link to="/plans/import" className={`${secondaryButton} self-start`}>
          {t('routineImport.openPlans')}
        </Link>
      ) : null}

      {review && compiled ? (
        <section className="flex flex-col gap-5">
          <h2
            ref={reviewRef}
            tabIndex={-1}
            className="scroll-mt-24 text-heading font-semibold tracking-tight outline-none"
          >
            {t('planImport.reviewStep')}
          </h2>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="routine-name" className="text-detail font-medium">
              {t('routineImport.name')}
            </label>
            <input
              id="routine-name"
              value={name ?? compiled.routine.name}
              onChange={(event) => setName(event.target.value)}
              className={inputField}
            />
          </div>
          <div className="flex flex-col gap-2">
            {compiled.routine.description ? (
              <FormattedText
                text={compiled.routine.description}
                className="text-reading text-ink-muted"
              />
            ) : null}
            <RoutineStats routine={{ blocks }} />
          </div>

          <ReviewNotes
            before={original?.blocks ?? null}
            after={blocks}
            answers={{ sessionMinutes, equipment, easeOn }}
            fixes={review.fixes.map((fix) => ({ ...fix, where: describePath(fix.path) }))}
          />

          <UnknownExercises
            names={Object.keys(compiled.choices)}
            choices={compiled.choices}
            onChoose={chooseExercise}
          />

          <TailorBlocks
            name={name ?? compiled.routine.name}
            blocks={blocks}
            onChange={setEdited}
            preferences={preferences}
          />

          <PlanDisclaimer />

          {inProgress ? (
            <p className="text-reading text-ink-muted">{t('editor.inProgressNotice')}</p>
          ) : null}
          {planCount > 0 ? (
            <p className="text-reading text-ink-muted">
              {t('tailor.usedInPlans', { count: planCount })}
            </p>
          ) : null}
          <div data-bottom-bar className={bottomBar}>
            {ownId ? (
              <button type="button" onClick={() => save(false)} className={primaryButton}>
                {t('routineImport.save')}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => save(true)}
              className={ownId ? secondaryButton : primaryButton}
            >
              {t('routineImport.saveNew')}
            </button>
          </div>
        </section>
      ) : null}
      {confirmDialog}
    </div>
  )
}

/** What the app itself sees in the new version: the differences, and what to look at twice. */
function ReviewNotes({
  before,
  after,
  answers,
  fixes,
}: {
  /** Null for a new routine: it has nothing to be compared with. */
  before: Block[] | null
  after: Block[]
  answers: { sessionMinutes: number; equipment: EquipmentId[]; easeOn: EaseOnArea[] }
  fixes: (PlanAnswerFix & { where: string })[]
}) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const names = (refs: ExerciseRef[]) => refs.map((ref) => exerciseName(ref, language)).join(', ')

  /** The differences, in words; empty when there is none. */
  function differences(from: Block[]): string[] {
    const changes = routineChanges(from, after)
    const minutes = {
      from: estimatedMinutes(routineEstimate(from)),
      to: estimatedMinutes(routineEstimate(after)),
    }
    return [
      ...(['added', 'removed', 'changed'] as const).map((kind) =>
        changes[kind].length > 0
          ? t(`routineImport.${kind}`, { exercises: names(changes[kind]) })
          : null,
      ),
      changes.onlyBlocks ? t('routineImport.onlyBlocks') : null,
      minutes.from === minutes.to ? null : t('tailor.adjusted.minutes', minutes),
    ].filter((line) => line !== null)
  }
  const lines = before ? differences(before) : null

  const checks = checkRoutine(after, before ?? [], answers)
  const warnings = [
    checks.tooLong === null
      ? null
      : t('routineImport.tooLong', {
          minutes: estimatedMinutes(checks.tooLong),
          asked: answers.sessionMinutes,
        }),
    checks.equipment.length > 0
      ? t('routineImport.equipment', {
          equipment: checks.equipment.map((id) => t(`catalog.equipment.${id}`)).join(', '),
        })
      : null,
    checks.sore.length > 0 ? t('routineImport.sore', { exercises: names(checks.sore) }) : null,
    checks.newWeights.length > 0
      ? t(before ? 'routineImport.newWeights' : 'routineImport.create.weights', {
          exercises: names(checks.newWeights),
        })
      : null,
  ].filter((line) => line !== null)

  return (
    <>
      {lines ? (
        <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 text-detail">
          <h3 className="font-semibold">{t('routineImport.changesTitle')}</h3>
          <ul className="flex flex-col gap-1">
            {(lines.length > 0 ? lines : [t('routineImport.nothing')]).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {warnings.length > 0 ? (
        <ul className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 text-detail">
          {warnings.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ) : null}
      {fixes.length > 0 ? (
        <div className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-4 text-detail">
          <p>{t('routineImport.fixesTitle')}</p>
          <ul className="text-ink-muted">
            {fixes.map(({ path, where, from, to }) => (
              <li key={path}>{t('planImport.fix', { where, from, to })}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  )
}
