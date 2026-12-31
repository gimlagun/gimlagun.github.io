import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { CopyRoutine } from '@/components/CopyRoutine'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import { RoutineBlockSummary } from '@/components/RoutineBlockSummary'
import { RoutineStats } from '@/components/RoutineStats'
import { ShareLibraryRoutine } from '@/components/ShareLibraryRoutine'
import {
  createRoutineFromDefault,
  defaultRoutines,
  type DefaultRoutine,
} from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { useRoutines } from '@/hooks/useRoutines'
import { useAddLibraryRoutine, useStartLibraryRoutine } from '@/hooks/useStartLibraryRoutine'
import { bottomBar, primaryButton, secondaryButton } from '@/lib/styles'
import { isRecord } from '@/lib/validators'

function LibraryRoutineView({ routine }: { routine: DefaultRoutine }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { routines } = useRoutines()
  const startRoutine = useStartLibraryRoutine()
  const addRoutine = useAddLibraryRoutine()
  const language = i18n.resolvedLanguage ?? i18n.language
  // The library passes its filters along, so going back returns to the same list.
  const librarySearch =
    isRecord(location.state) && typeof location.state.librarySearch === 'string'
      ? location.state.librarySearch
      : ''

  const original = useMemo(() => createRoutineFromDefault(routine, language), [routine, language])
  const saved = routines.find((item) => item.libraryRoutineId === routine.id)
  const shown = saved ?? original

  function handleAdd() {
    const added = addRoutine(routine.id)
    if (added) {
      void navigate(`/routines/${added.id}`, { state: { added: true } })
    }
  }

  return (
    <div className="flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <BackLink to={{ pathname: '/library', search: librarySearch }}>
          {t('library.backToLibrary')}
        </BackLink>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{shown.name}</h1>
        <p className="mt-2 text-lg">{localizedText(routine.purpose, language)}</p>
        <p className="mt-2 text-ink-muted">{shown.description}</p>
        <LibraryRoutineTags routine={routine} className="mt-3" />
        <RoutineStats routine={shown} className="mt-2" />
        {saved ? (
          <p className="mt-2 text-sm font-semibold text-accent">{t('library.added')}</p>
        ) : null}
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t('routines.blocksHeading')}</h2>
        {shown.blocks.map((block) => (
          <RoutineBlockSummary key={block.id} block={block} />
        ))}
        <Link
          to={`/routines/import?library=${routine.id}`}
          className="inline-flex min-h-11 w-fit items-center text-sm font-medium text-ink-muted underline underline-offset-4 transition-colors hover:text-ink"
        >
          {t('library.changeWithAi')}
        </Link>
      </section>

      <div data-bottom-bar className={`${bottomBar} max-sm:gap-2`}>
        <button
          type="button"
          onClick={() => startRoutine(routine.id)}
          className={`${primaryButton} max-sm:px-4`}
        >
          {t('routines.start')}
        </button>
        {saved ? (
          <Link to={`/routines/${saved.id}`} className={`${secondaryButton} max-sm:px-3`}>
            {t('library.open')}
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            className={`${secondaryButton} max-sm:min-w-0 max-sm:flex-1 max-sm:px-2 max-sm:leading-tight`}
          >
            {t('library.add')}
          </button>
        )}
        <CopyRoutine routine={shown} />
        <ShareLibraryRoutine libraryId={routine.id} name={shown.name} />
      </div>
    </div>
  )
}

export function LibraryRoutinePage() {
  const { t } = useTranslation()
  const { routineId } = useParams()
  const routine = defaultRoutines.find((item) => item.id === routineId)

  if (!routine) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-2xl font-semibold">{t('library.notFound')}</h1>
        <Link to="/library" className={primaryButton}>
          {t('library.backToLibrary')}
        </Link>
      </div>
    )
  }

  return <LibraryRoutineView key={routine.id} routine={routine} />
}
