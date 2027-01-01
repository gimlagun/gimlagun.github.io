import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { CopyRoutine } from '@/components/CopyRoutine'
import { RoutineAbout } from '@/components/RoutineAbout'
import { RoutineBlockSummary } from '@/components/RoutineBlockSummary'
import { RoutineStats } from '@/components/RoutineStats'
import { SavedRoutineBlocks } from '@/components/SavedRoutineBlocks'
import { ShareLibraryRoutine } from '@/components/ShareLibraryRoutine'
import { ShareRoutine } from '@/components/ShareRoutine'
import { libraryRoutine } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { usePlans } from '@/hooks/usePlans'
import { useRoutines } from '@/hooks/useRoutines'
import { downloadGarminWorkout, garminWorkoutSteps } from '@/lib/garmin'
import { isFromLibrary } from '@/lib/libraryVersion'
import { plansUsingRoutine } from '@/lib/plans'
import { isRecord } from '@/lib/validators'
import { bottomBar, dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

/** Rare actions at the end of the page: text only, so they do not compete with the routine. */
const quietButton =
  'inline-flex min-h-11 items-center font-medium underline underline-offset-4 transition-colors'

function EditIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 20h4L19 9l-4-4L4 16v4Z M13 7l4 4" />
    </svg>
  )
}

export function RoutineDetailPage() {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? i18n.language
  const { routineId } = useParams()
  const navigate = useNavigate()
  const { getRoutine, deleteRoutine, restoreRoutine, saveFailed } = useRoutines()
  const { plans } = usePlans()
  const location = useLocation()
  const [restored, setRestored] = useState(false)
  const addedRef = useRef<HTMLParagraphElement>(null)
  const justAdded =
    (restored || (isRecord(location.state) && location.state.added === true)) && !saveFailed

  // The pressed button is gone: its result takes the focus.
  useEffect(() => {
    if (restored) {
      addedRef.current?.focus()
    }
  }, [restored])

  const routine = routineId ? getRoutine(routineId) : undefined

  if (!routine) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-title font-semibold">{t('routines.notFound')}</h1>
        <Link to="/routines" className={primaryButton}>
          {t('routines.backToRoutines')}
        </Link>
      </div>
    )
  }

  function handleDelete() {
    if (!routine) {
      return
    }

    deleteRoutine(routine.id, {
      keepForPlans: plansUsingRoutine(plans, routine.id).length > 0,
    })
    navigate('/routines')
  }

  const fromLibrary = isFromLibrary(routine)
  const original = fromLibrary ? libraryRoutine(routine.libraryRoutineId ?? '') : undefined
  const purpose = original ? localizedText(original.purpose, language) : ''
  const canExportToGarmin = garminWorkoutSteps(routine, language).length > 0

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-6">
      {justAdded ? (
        <p
          ref={addedRef}
          role="status"
          tabIndex={-1}
          className="rounded-xl border border-line-strong bg-surface-raised px-4 py-3 text-detail font-medium"
        >
          {t('routines.added')}
        </p>
      ) : null}
      {routine.planOnly ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail">
          <p>{t('routines.planOnlyNotice')}</p>
          <button
            type="button"
            onClick={() => {
              restoreRoutine(routine.id)
              setRestored(true)
            }}
            className={secondaryButton}
          >
            {t('routines.addToMine')}
          </button>
        </div>
      ) : null}
      <header>
        <BackLink to="/routines">{t('routines.backToRoutines')}</BackLink>
        <h1 className="text-title font-semibold tracking-tight">{routine.name}</h1>
        {purpose ? <p className="mt-2 text-reading">{purpose}</p> : null}
        <RoutineStats routine={routine} className="mt-2" />
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-heading font-semibold tracking-tight">{t('routines.blocksHeading')}</h2>
        {fromLibrary ? (
          <>
            {routine.blocks.map((block) => (
              <RoutineBlockSummary key={block.id} block={block} />
            ))}
            <Link
              to={`/routines/import?change=${encodeURIComponent(routine.id)}`}
              className="inline-flex min-h-11 w-fit items-center text-detail font-medium text-ink-muted underline underline-offset-4 transition-colors hover:text-ink"
            >
              {t('library.changeWithAi')}
            </Link>
          </>
        ) : (
          <SavedRoutineBlocks key={routine.id} routine={routine} />
        )}
      </section>

      <RoutineAbout description={routine.description} />

      <div className="flex flex-wrap items-center justify-between gap-x-4 text-detail text-ink-muted">
        <button
          type="button"
          onClick={() => downloadGarminWorkout(routine, language)}
          className={`${quietButton} hover:text-ink disabled:cursor-not-allowed disabled:opacity-40`}
          disabled={!canExportToGarmin}
        >
          {t('routines.exportGarmin')}
        </button>
        {routine.planOnly ? null : (
          <button type="button" onClick={handleDelete} className={dangerButton}>
            {t('routines.delete')}
          </button>
        )}
      </div>

      <div data-bottom-bar className={bottomBar}>
        <Link to={`/workout/${routine.id}`} className={primaryButton}>
          {t('routines.start')}
        </Link>
        {fromLibrary ? null : (
          <Link
            to={`/routines/${routine.id}/edit`}
            className={`${secondaryButton} gap-2 max-sm:w-11 max-sm:px-0`}
          >
            <EditIcon />
            <span className="max-sm:sr-only">{t('routines.edit')}</span>
          </Link>
        )}
        <CopyRoutine routine={routine} />
        {fromLibrary ? (
          <ShareLibraryRoutine libraryId={routine.libraryRoutineId ?? ''} name={routine.name} />
        ) : (
          <ShareRoutine key={routine.id} routine={routine} />
        )}
      </div>
    </div>
  )
}
