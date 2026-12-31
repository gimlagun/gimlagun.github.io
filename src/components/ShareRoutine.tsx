import { useEffect, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { encodeRoutine, hasWeights, sharedRoutinePath } from '@/lib/routineLink'
import type { Routine } from '@/lib/routines'
import { shareLink } from '@/lib/shareLink'
import { primaryButton, secondaryButton } from '@/lib/styles'
import { ShareIcon, ShareResult } from './ShareParts'

/**
 * Shares one of the user's routines as a link that carries it. A routine with weights asks first
 * whether to include them. Made for the bottom bar, like `ShareLibraryRoutine`.
 */
export function ShareRoutine({ routine }: { routine: Routine }) {
  const { t } = useTranslation()
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const [includeWeights, setIncludeWeights] = useState(false)
  // Made before the press: Safari only shares or copies right after one. Null is too long.
  const [link, setLink] = useState<string | null | undefined>(undefined)
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)
  const [tooLong, setTooLong] = useState(false)
  const weighted = hasWeights(routine.blocks)

  useEffect(() => {
    let current = true
    setLink(undefined)
    setResult(null)
    setTooLong(false)
    encodeRoutine(routine, { includeWeights }).then(
      (code) => {
        if (current) {
          setLink(code && new URL(sharedRoutinePath(code), window.location.origin).href)
        }
      },
      () => {
        if (current) {
          setLink(null)
        }
      },
    )
    return () => {
      current = false
    }
  }, [routine, includeWeights])

  async function handleShare() {
    if (link === undefined) {
      return
    }
    if (link === null) {
      setTooLong(true)
      return
    }

    setResult(null)
    const outcome = await shareLink(routine.name, link)
    setResult(outcome === 'copied' || outcome === 'failed' ? outcome : null)
  }

  return (
    <>
      <button
        type="button"
        onClick={() => (weighted ? setOpen((value) => !value) : void handleShare())}
        aria-expanded={weighted ? open : undefined}
        aria-controls={weighted && open ? panelId : undefined}
        className={`${secondaryButton} gap-2 max-sm:w-11 max-sm:px-0`}
      >
        <ShareIcon />
        <span className="max-sm:sr-only">{t('library.share')}</span>
      </button>
      {weighted && open ? (
        <div id={panelId} className="flex basis-full flex-wrap items-center gap-x-4 gap-y-2">
          <label className="flex min-h-11 items-center gap-2 text-detail font-medium">
            <input
              type="checkbox"
              checked={includeWeights}
              onChange={(event) => setIncludeWeights(event.target.checked)}
              className="size-5 accent-accent"
            />
            {t('sharedRoutine.includeWeights')}
          </label>
          <button type="button" onClick={() => void handleShare()} className={primaryButton}>
            {t('sharedRoutine.shareLink')}
          </button>
        </div>
      ) : null}
      {tooLong ? (
        <p role="alert" className="text-detail font-medium text-danger">
          {t('sharedRoutine.tooLong')}
        </p>
      ) : null}
      <ShareResult result={result} url={link ?? ''} />
    </>
  )
}
