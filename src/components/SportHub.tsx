import { useId, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { defaultRoutines } from '@/data/defaultRoutines'
import { exerciseCatalogById, localizedText, type LocalizedText } from '@/data/exercises'
import { libraryPlans } from '@/data/libraryPlans'
import type { SportDay, SportHub, SportLink } from '@/data/sportHubs/model'
import { textLink } from '@/lib/styles'
import { Disclosure } from './Disclosure'
import { ExerciseDetails } from './ExerciseDetails'
import { ExerciseThumbnail } from './ExerciseThumbnail'
import { Choices } from './Question'

function useText() {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  return (text: LocalizedText) => localizedText(text, language)
}

function HubSection({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-3">
      <h2 id={id} className="text-heading font-semibold tracking-tight">
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Where to go from a part of the page, each with who it is for. */
function HubLinks({ links }: { links: readonly SportLink[] }) {
  const { t } = useTranslation()
  const text = useText()
  const target = (link: SportLink) => {
    if (link.to === 'generator') return { path: '/plans/generate', name: t('sportPage.makePlan') }
    const isPlan = link.to === 'plan'
    const item = (isPlan ? libraryPlans : defaultRoutines).find(({ id }) => id === link.id)
    return item && { path: `${isPlan ? '/plans' : ''}/library/${item.id}`, name: text(item.name) }
  }

  return (
    <ul className="flex flex-col">
      {links.map((link) => {
        const found = target(link)
        return found ? (
          <li key={found.path} className="flex flex-wrap items-center gap-x-2">
            {link.when ? <span className="text-detail">{text(link.when)}:</span> : null}
            <Link to={found.path} className={textLink}>
              {found.name}
            </Link>
          </li>
        ) : null
      })}
    </ul>
  )
}

/** An exercise with its still figure. Opening it shows it moving, and how to do it. */
function HubExercise({ exerciseId }: { exerciseId: string }) {
  const text = useText()
  const [open, setOpen] = useState(false)
  const exercise = exerciseCatalogById.get(exerciseId)
  if (!exercise) return null

  return (
    <li>
      <Disclosure
        row
        open={open}
        onToggle={setOpen}
        summaryClassName="min-h-14 px-3 py-1 text-reading font-medium"
        summary={
          <span className="flex items-center gap-3">
            <ExerciseThumbnail catalogId={exerciseId} className="size-12 rounded-xl bg-surface" />
            <span className="min-w-0 break-words">{text(exercise.name)}</span>
          </span>
        }
      >
        {open ? (
          <div className="px-3 pt-1 pb-4">
            <ExerciseDetails exercise={exercise} />
          </div>
        ) : null}
      </Disclosure>
    </li>
  )
}

/** Exercises to open in place, and the routines that have them. */
function HubPractice({ exerciseIds, links }: { exerciseIds: string[]; links: SportLink[] }) {
  const { t } = useTranslation()
  return (
    <>
      <ul
        aria-label={t('sportPage.exercises')}
        className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface-raised"
      >
        {exerciseIds.map((id) => (
          <HubExercise key={id} exerciseId={id} />
        ))}
      </ul>
      <div>
        <p className="text-detail font-semibold">{t('sportPage.startWith')}</p>
        <HubLinks links={links} />
      </div>
    </>
  )
}

const dayLook: Record<SportDay, string> = {
  sport: 'border-ink bg-ink text-surface',
  strength: 'border-effort bg-effort-soft',
  endurance: 'border-effort bg-effort-soft',
  cardio: 'border-line bg-surface-raised',
  rest: 'border-dashed border-line text-ink-muted',
}

/** What to train for the sport and when, before its plans and routines. */
export function SportTraining({ hub, rule }: { hub: SportHub; rule: LocalizedText }) {
  const { t } = useTranslation()
  const text = useText()
  const [stageId, setStageId] = useState<string | null>(null)
  const dayName = (day: SportDay) => {
    if (day === 'sport') return text(hub.sportDay)
    if (day === 'cardio' && hub.cardioDay) return text(hub.cardioDay)
    return t(`sportPage.days.${day}`)
  }
  const stage = hub.stages.find(({ id }) => id === stageId)

  return (
    <>
      <HubSection title={t('sportPage.stage')}>
        <Choices
          options={hub.stages.map(({ id, label }) => ({ id, label: text(label) }))}
          value={stageId}
          onChange={setStageId}
          onUnset={() => setStageId(null)}
        />
        <div aria-live="polite">
          {stage ? (
            <div className="rounded-2xl border border-line bg-surface-raised p-4">
              <p className="text-reading">{text(stage.advice)}</p>
              <HubLinks links={stage.links} />
            </div>
          ) : null}
        </div>
      </HubSection>

      <HubSection title={text(hub.qualitiesTitle)}>
        <ol className="flex flex-col gap-8">
          {hub.qualities.map((quality, index) => (
            <li key={quality.name.en} className="flex flex-col gap-3">
              <h3 className="text-reading font-semibold">
                {index + 1}. {text(quality.name)}
              </h3>
              <p className="text-reading">{text(quality.why)}</p>
              <dl className="flex flex-col gap-3 text-reading">
                <div>
                  <dt className="text-detail font-semibold">{t('sportPage.dose')}</dt>
                  <dd>{text(quality.dose)}</dd>
                </div>
              </dl>
              <HubPractice exerciseIds={quality.exerciseIds} links={quality.links} />
              <Disclosure
                summary={t(`sportPage.certainties.${quality.certainty}`)}
                summaryClassName="min-h-11 text-detail text-ink-muted"
              >
                <p className="text-detail text-ink-muted">{text(quality.certaintyNote)}</p>
              </Disclosure>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-reading">
          <strong className="font-semibold">{t('sportPage.mobility')}</strong> {text(hub.mobility)}
        </p>
        {hub.mobilityTraining ? <HubPractice {...hub.mobilityTraining} /> : null}
      </HubSection>

      {hub.variants.length > 0 ? (
        <HubSection title={text(hub.variantsTitle)}>
          <dl className="flex flex-col gap-3 text-reading">
            {hub.variants.map(({ name, text: about }) => (
              <div key={name.en}>
                <dt className="font-semibold">{text(name)}</dt>
                <dd>{text(about)}</dd>
              </div>
            ))}
          </dl>
        </HubSection>
      ) : null}

      <HubSection title={t('sportPage.week')}>
        <p className="text-reading">{t('sportPage.weekHint')}</p>
        {hub.weeks.map(({ name, days }) => (
          <div key={name.en} className="flex flex-col gap-2">
            <h3 className="text-reading font-medium">{text(name)}</h3>
            <ol className="flex flex-col gap-1 text-detail lg:grid lg:grid-cols-7 lg:gap-1.5">
              {days.map((day, index) => (
                <li
                  key={index}
                  className="flex items-center gap-2 lg:flex-col lg:items-stretch lg:gap-1"
                >
                  <span className="w-16 shrink-0 tabular-nums lg:w-auto">
                    {t('sportPage.day', { number: index + 1 })}
                  </span>
                  <span className={`grow rounded-lg border px-2.5 py-1 lg:px-2 ${dayLook[day]}`}>
                    {dayName(day)}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        ))}
        <p className="text-reading">{text(rule)}</p>
      </HubSection>
    </>
  )
}

/** The questions people ask, and what the advice rests on, after the plans and routines. */
export function SportAnswers({ hub }: { hub: SportHub }) {
  const { t } = useTranslation()
  const text = useText()

  return (
    <>
      {hub.questions.length > 0 ? (
        <HubSection title={t('sportPage.questions')}>
          <div className="flex flex-col gap-2">
            {hub.questions.map(({ question, answer, links }) => (
              <Disclosure
                key={question.en}
                boxed
                summary={text(question)}
                summaryClassName="min-h-11 text-reading font-medium"
              >
                <p className="text-reading">{text(answer)}</p>
                {links ? <HubLinks links={links} /> : null}
              </Disclosure>
            ))}
          </div>
        </HubSection>
      ) : null}

      <Disclosure
        boxed
        summary={<h2>{t('sportPage.known')}</h2>}
        summaryClassName="min-h-11 text-heading font-semibold tracking-tight"
      >
        <ul className="flex list-disc flex-col gap-2 pl-[1.5em] text-reading">
          {hub.known.map(({ text: fact, sources }) => (
            <li key={fact.en}>
              {text(fact)} <span className="text-ink-muted">[{sources.join(', ')}]</span>
            </li>
          ))}
        </ul>
        <h3 className="mt-4 text-reading font-semibold">{t('sportPage.sources')}</h3>
        <ol className="list-decimal pl-[1.5em] text-detail">
          {hub.sources.map(({ name, url }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noreferrer" className={textLink}>
                {name}
              </a>
            </li>
          ))}
        </ol>
      </Disclosure>
    </>
  )
}
