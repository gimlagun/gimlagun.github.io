import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import { RoutineBlockSummary } from '@/components/RoutineBlockSummary'
import { createRoutineFromDefault, defaultRoutines } from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { useRoutines } from '@/hooks/useRoutines'
import { routineExerciseCount, routineTotalSets } from '@/lib/blocks'
import { primaryButton, secondaryButton } from '@/lib/styles'

export function LibraryRoutinePage() {
  const { t, i18n } = useTranslation()
  const { routineId } = useParams()
  const navigate = useNavigate()
  const { createRoutine } = useRoutines()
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

    createRoutine(materialized)
    navigate('/')
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            {localizedText(routine.name, language)}
          </h1>
          <p className="mt-2 text-ink-muted">{localizedText(routine.description, language)}</p>
          <LibraryRoutineTags routine={routine} className="mt-3" />
          <p className="mt-2 text-xs font-medium text-ink-muted">
            {t('routines.exercises')}: {routineExerciseCount(materialized)} · {t('routines.sets')}:{' '}
            {routineTotalSets(materialized)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleAdd} className={primaryButton}>
            {t('library.add')}
          </button>
          <Link to="/library" className={secondaryButton}>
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
