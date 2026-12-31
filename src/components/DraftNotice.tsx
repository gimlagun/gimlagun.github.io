import { useTranslation } from 'react-i18next'
import { compactButton, compactPrimaryButton } from '@/lib/styles'

/** Offers the unsaved changes of an earlier visit, and warns when a draft cannot be stored. */
export function DraftNotice({
  offered,
  saveFailed,
  onRestore,
  onDiscard,
}: {
  offered: boolean
  saveFailed: boolean
  onRestore: () => void
  onDiscard: () => void
}) {
  const { t } = useTranslation()

  return (
    <>
      {offered ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail"
        >
          <span>{t('drafts.found')}</span>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onRestore} className={compactPrimaryButton}>
              {t('drafts.restore')}
            </button>
            <button type="button" onClick={onDiscard} className={compactButton}>
              {t('drafts.discard')}
            </button>
          </div>
        </div>
      ) : null}
      {saveFailed ? (
        <p role="alert" className="text-detail font-medium text-danger">
          {t('drafts.notSaved')}
        </p>
      ) : null}
    </>
  )
}
