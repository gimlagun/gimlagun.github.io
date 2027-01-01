import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FormattedText } from '@/components/FormattedText'
import { RoutineBlockSummary } from '@/components/RoutineBlockSummary'
import { RoutineStats } from '@/components/RoutineStats'
import { ShareResult } from '@/components/ShareParts'
import { useRoutines } from '@/hooks/useRoutines'
import { isBrowserBesideApp, isStandalone } from '@/lib/installPrompt'
import { blocksChanged } from '@/lib/libraryVersion'
import {
  codeFromHash,
  decodeRoutine,
  pathFromLink,
  type ReadRoutine,
  type SharedRoutine,
} from '@/lib/routineLink'
import { copyLink } from '@/lib/shareLink'
import { bottomBar, inputField, primaryButton, secondaryButton } from '@/lib/styles'
import { isRecord } from '@/lib/validators'

/** iPhones open links in the browser, which does not share its data with the installed app. */
function OpenInAppHint() {
  const { t } = useTranslation()
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)
  const url = window.location.href

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3">
      <p className="text-detail">{t('sharedRoutine.appHint')}</p>
      <button
        type="button"
        onClick={() => void copyLink(url).then(setResult)}
        className={secondaryButton}
      >
        {t('sharedRoutine.copyLink')}
      </button>
      <ShareResult result={result} url={url} />
    </div>
  )
}

function Preview({ routine, moveFocus }: { routine: SharedRoutine; moveFocus: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { routines, createRoutine } = useRoutines()
  const headingRef = useRef<HTMLHeadingElement>(null)
  // Opening the link again must not add a second copy. Weights do not count: they change.
  const saved = routines.find(
    (item) => item.name === routine.name && !blocksChanged(item.blocks, routine.blocks),
  )

  useEffect(() => {
    if (moveFocus) {
      headingRef.current?.focus({ preventScroll: true })
    }
  }, [moveFocus])

  function handleStart() {
    const { id } = saved ?? createRoutine(routine)
    void navigate(`/workout/${id}`, { replace: true })
  }

  function handleSave() {
    const { id } = createRoutine(routine)
    void navigate(`/routines/${id}`, { replace: true, state: { added: true } })
  }

  return (
    <>
      <div>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-title font-semibold tracking-tight break-words"
        >
          {routine.name}
        </h2>
        {routine.description ? (
          <FormattedText text={routine.description} className="mt-2 text-ink-muted" />
        ) : null}
        <RoutineStats routine={routine} className="mt-2" />
        {saved ? (
          <p className="mt-2 text-detail font-semibold">{t('sharedRoutine.alreadySaved')}</p>
        ) : null}
      </div>
      {isBrowserBesideApp() ? <OpenInAppHint /> : null}
      <div className="flex flex-col gap-3">
        {routine.blocks.map((block) => (
          <RoutineBlockSummary key={block.id} block={block} />
        ))}
      </div>
      <div data-bottom-bar className={bottomBar}>
        <button type="button" onClick={handleStart} className={primaryButton}>
          {t('routines.start')}
        </button>
        {saved ? (
          <Link to={`/routines/${saved.id}`} className={secondaryButton}>
            {t('library.open')}
          </Link>
        ) : (
          <button type="button" onClick={handleSave} className={secondaryButton}>
            {t('sharedRoutine.save')}
          </button>
        )}
      </div>
    </>
  )
}

function Problem({ kind }: { kind: 'damaged' | 'unsupported' }) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col items-start gap-4">
      <p role="alert">{t(`sharedRoutine.${kind}`)}</p>
      {kind === 'unsupported' ? (
        <Link to="/settings" className={primaryButton}>
          {t('nav.settings')}
        </Link>
      ) : (
        <Link to="/routines" className={primaryButton}>
          {t('routines.backToRoutines')}
        </Link>
      )}
    </div>
  )
}

/** Large, unless a routine is on screen: then its name is what matters. */
function PageTitle({ small = false }: { small?: boolean }) {
  const { t } = useTranslation()

  return (
    <h1 className={small ? 'text-detail font-semibold' : 'text-title font-semibold tracking-tight'}>
      {t('sharedRoutine.title')}
    </h1>
  )
}

function SharedRoutineView({ code, pasted }: { code: string; pasted: boolean }) {
  const { t } = useTranslation()
  const [read, setRead] = useState<ReadRoutine | null>(null)

  useEffect(() => {
    let current = true
    void decodeRoutine(code).then((result) => {
      if (current) {
        setRead(result)
      }
    })
    return () => {
      current = false
    }
  }, [code])

  return (
    <>
      <PageTitle small={!read || read.kind === 'routine'} />
      {!read ? (
        <p role="status" className="text-reading text-ink-muted">
          {t('common.loading')}
        </p>
      ) : read.kind === 'routine' ? (
        <Preview routine={read.routine} moveFocus={pasted} />
      ) : (
        <Problem kind={read.kind} />
      )}
    </>
  )
}

function PasteLink() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [text, setText] = useState('')
  const [invalid, setInvalid] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const path = pathFromLink(text)
    if (path) {
      void navigate(path, { state: { pasted: true } })
    } else {
      setInvalid(true)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col items-start gap-3">
      <label htmlFor="shared-link" className="text-detail font-semibold">
        {t('library.shareLink')}
      </label>
      <input
        id="shared-link"
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setInvalid(false)
        }}
        aria-invalid={invalid}
        className={inputField}
      />
      {invalid ? (
        <p role="alert" className="text-detail font-medium text-danger">
          {t('sharedRoutine.notALink')}
        </p>
      ) : null}
      <button type="submit" className={primaryButton}>
        {t('library.open')}
      </button>
    </form>
  )
}

/** Opens a routine that came in a link. Nothing is stored until the user starts or saves it. */
export function SharedRoutinePage() {
  const { hash, state } = useLocation()
  const code = codeFromHash(hash)

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 pb-6">
      {code ? null : <PageTitle />}
      {code ? (
        <SharedRoutineView
          key={code}
          code={code}
          pasted={isRecord(state) && state.pasted === true}
        />
      ) : isStandalone() ? (
        <PasteLink />
      ) : (
        <Problem kind="damaged" />
      )}
    </div>
  )
}
