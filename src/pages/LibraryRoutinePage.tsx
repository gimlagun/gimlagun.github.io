import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { LibraryRoutineTags } from '@/components/LibraryRoutineTags'
import { RoutineStats } from '@/components/RoutineStats'
import { SavedRoutineBlocks } from '@/components/SavedRoutineBlocks'
import { ShareLibraryRoutine } from '@/components/ShareLibraryRoutine'
import { TailorBlocks } from '@/components/TailorBlocks'
import {
  createRoutineFromDefault,
  defaultRoutines,
  type DefaultRoutine,
} from '@/data/defaultRoutines'
import { localizedText } from '@/data/exercises'
import { useRoutines } from '@/hooks/useRoutines'
import { useLibraryRoutineCopy, useStartLibraryRoutine } from '@/hooks/useStartLibraryRoutine'
import {
  blocksChanged,
  loadLibraryDraft,
  removeLibraryDraft,
  saveLibraryDraft,
} from '@/lib/libraryVersion'
import type { RoutineBlock } from '@/lib/routines'
import { bottomBar, primaryButton, secondaryButton } from '@/lib/styles'
import { isRecord } from '@/lib/validators'

function LibraryRoutineView({ routine }: { routine: DefaultRoutine }) {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const { routines } = useRoutines()
  const startRoutine = useStartLibraryRoutine()
  const copyOf = useLibraryRoutineCopy()
  const language = i18n.resolvedLanguage ?? i18n.language
  // The library passes its filters along, so going back returns to the same list.
  const librarySearch =
    isRecord(location.state) && typeof location.state.librarySearch === 'string'
      ? location.state.librarySearch
      : ''

  // Made once: every call gives new ids, and the blocks on screen are told apart by them.
  const original = useMemo(() => createRoutineFromDefault(routine, language), [routine, language])
  const saved = routines.find((item) => item.libraryId === routine.id)
  const [draft, setDraft] = useState<RoutineBlock[] | null>(() => loadLibraryDraft(routine.id))

  const shown = saved ?? { ...original, blocks: draft ?? original.blocks }
  const showDraft = !saved && draft !== null

  function writeDraft(blocks: RoutineBlock[]) {
    if (blocksChanged(blocks, original.blocks)) {
      saveLibraryDraft(routine.id, blocks)
      setDraft(blocks)
    } else {
      removeLibraryDraft(routine.id)
      setDraft(null)
    }
  }

  function handleAdd() {
    const added = copyOf(routine.id)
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
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {saved ? saved.name : localizedText(routine.name, language)}
        </h1>
        <p className="mt-2 text-ink-muted">{shown.description}</p>
        <LibraryRoutineTags routine={routine} equipment={[]} className="mt-3" />
        <RoutineStats routine={shown} className="mt-2" />
        {saved ? (
          <p className="mt-2 text-sm font-semibold text-accent">{t('library.added')}</p>
        ) : null}
      </header>

      <section className="flex flex-col gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t('routines.blocksHeading')}</h2>
        {saved ? (
          <SavedRoutineBlocks routine={saved} />
        ) : (
          <TailorBlocks name={shown.name} blocks={shown.blocks} onChange={writeDraft} />
        )}
      </section>

      <div data-bottom-bar className={`${bottomBar} max-sm:gap-2`}>
        <button type="button" onClick={() => startRoutine(routine.id)} className={primaryButton}>
          {t('routines.start')}
        </button>
        {saved ? (
          <Link to={`/routines/${saved.id}`} className={`${secondaryButton} max-sm:px-3`}>
            {t('library.open')}
          </Link>
        ) : (
          <button type="button" onClick={handleAdd} className={`${secondaryButton} max-sm:px-3`}>
            {t('library.add')}
          </button>
        )}
        <ShareLibraryRoutine
          libraryId={routine.id}
          name={localizedText(routine.name, language)}
          changed={saved ? blocksChanged(saved.blocks, original.blocks) : showDraft}
        />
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
