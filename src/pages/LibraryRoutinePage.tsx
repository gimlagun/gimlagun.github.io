import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import { RoutineBlockSummary } from '@/components/RoutineBlockSummary'
import { RoutineStats } from '@/components/RoutineStats'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { useRoutines } from '@/hooks/useRoutines'
import { useStartLibraryRoutine } from '@/hooks/useStartLibraryRoutine'
import { isRecord } from '@/lib/validators'
import { primaryButton, secondaryButton } from '@/lib/styles'

export function LibraryRoutinePage() {
  const { t, i18n } = useTranslation()
  const { routineId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { routines, createRoutine } = useRoutines()
  const startRoutine = useStartLibraryRoutine()
  const saved = routines.find((item) => item.libraryId === routineId)
  // The library passes its filters along, so going back returns to the same list.
  const librarySearch =
    isRecord(location.state) && typeof location.state.librarySearch === 'string'
      ? location.state.librarySearch
      : ''
  const language = i18n.resolvedLanguage ?? i18n.language

  const routine = defaultRoutines.find((item) => item.id === routineId)
  const materialized = useMemo(
    () => (routine ? createRoutineFromDefault(routine, language) : null),
    [routine, language],
  )

  if (!routine || !materialized) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('library.notFound')}</h1>
        <Link to="/library" className={primaryButton}>
          {t('library.backToLibrary')}
        </Link>
      </div>
    )
  }

  function handleAdd() {
    if (!materialized) {
      return
    }

    const added = createRoutine(materialized)
    navigate(`/routines/${added.id}`, { state: { added: true } })
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {localizedText(routine.name, language)}
          </h1>
          <p className="mt-2 text-ink-muted">{materialized.description}</p>
          <LibraryRoutineTags routine={routine} className="mt-3" />
          <RoutineStats routine={materialized} className="mt-2" />
          {saved ? (
            <p className="mt-2 text-sm font-semibold text-accent">{t('library.added')}</p>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => startRoutine(routine.id)} className={primaryButton}>
            {t('routines.start')}
          </button>
          {saved ? (
            <Link to={`/routines/${saved.id}`} className={secondaryButton}>
              {t('library.open')}
            </Link>
          ) : (
            <button type="button" onClick={handleAdd} className={secondaryButton}>
              {t('library.add')}
            </button>
          )}
          <Link to={{ pathname: '/library', search: librarySearch }} className={secondaryButton}>
            {t('library.backToLibrary')}
          </Link>
        </div>
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t('routines.blocksHeading')}</h2>
        {materialized.blocks.map((block) => (
          <RoutineBlockSummary key={block.id} block={block} />
        ))}
      </section>
    </div>
  )
}
