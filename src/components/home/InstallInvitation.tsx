import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useInstallInvitable } from '@/hooks/useInstallPrompt'
import { useSessions } from '@/hooks/useSessions'
import { localDateKey } from '@/lib/dateKey'
import {
  endInstallInvitation,
  installInvitationDue,
  loadInstallInvitation,
  recordInvitationShown,
} from '@/lib/installInvitation'
import { isStandalone } from '@/lib/installPrompt'
import { compactButton } from '@/lib/styles'

/** The `display` breakpoint: a gym's screen on the wall is not somebody's device. */
const largeDisplay = '(min-width: 120rem)'

/** One quiet row for people who came back to train. It asks once and then leaves for good. */
export function InstallInvitation() {
  const { t } = useTranslation()
  const sessions = useSessions()
  const invitable = useInstallInvitable()
  const [today] = useState(() => localDateKey(new Date()))
  const [status, setStatus] = useState(loadInstallInvitation)
  const [large] = useState(() => window.matchMedia(largeDisplay).matches)
  const shown = invitable && !large && installInvitationDue(status, sessions, today)

  useEffect(() => {
    // On Android the browser shares its data with the installed app, so it stops asking too.
    if (isStandalone()) endInstallInvitation()
    else if (shown) recordInvitationShown(today)
  }, [shown, today])

  if (!shown) {
    return null
  }

  function decline() {
    endInstallInvitation()
    setStatus(loadInstallInvitation())
    // The button that was pressed is gone.
    const heading = document.querySelector('h1')
    if (heading) {
      heading.tabIndex = -1
      heading.focus({ preventScroll: true })
    }
  }

  return (
    <aside
      aria-label={t('home.install.label')}
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-surface-raised px-4 py-3 text-detail"
    >
      <p>{t('home.install.text')}</p>
      <div className="flex items-center gap-2">
        <Link to="/install" className={compactButton}>
          {t('home.install.see')}
        </Link>
        <button type="button" onClick={decline} className={compactButton}>
          {t('home.install.no')}
        </button>
      </div>
    </aside>
  )
}
