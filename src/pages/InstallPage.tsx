import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { BackLink } from '@/components/BackLink'
import { ShareResult } from '@/components/ShareParts'
import { useInstallWay } from '@/hooks/useInstallPrompt'
import { promptInstall } from '@/lib/installPrompt'
import { currentLanguage } from '@/lib/locale'
import { publicAddress } from '@/lib/publicAddress'
import { copyLink } from '@/lib/shareLink'
import { primaryButton } from '@/lib/styles'

const stepWays = ['iphone', 'android', 'computer', 'macSafari'] as const
const steps = ['s1', 's2', 's3'] as const

const cardClass = 'rounded-2xl border border-line bg-surface-raised p-5'

function InstallSteps({ way }: { way: (typeof stepWays)[number] }) {
  const { t } = useTranslation()

  return (
    <section className={cardClass}>
      <h2 className="font-semibold">{t(`install.ways.${way}.title`)}</h2>
      <ol className="mt-3 flex list-decimal flex-col gap-2 pl-5 marker:text-ink-muted">
        {steps.map((step) => (
          <li key={step}>{t(`install.ways.${way}.${step}`)}</li>
        ))}
      </ol>
      {way === 'iphone' ? (
        <p className="mt-4 text-sm text-ink-muted">{t('install.startsEmpty')}</p>
      ) : null}
    </section>
  )
}

/** For the browsers inside other apps, where the only way on is out. */
function OpenInBrowser() {
  const { t } = useTranslation()
  const [result, setResult] = useState<'copied' | 'failed' | null>(null)
  const url = new URL(publicAddress('/install', currentLanguage()), window.location.origin).href

  return (
    <section className={`${cardClass} flex flex-col items-start gap-3`}>
      <h2 className="font-semibold">{t('install.inApp.title')}</h2>
      <p>{t('install.inApp.body')}</p>
      <button
        type="button"
        onClick={() => void copyLink(url).then(setResult)}
        className={primaryButton}
      >
        {t('sharedRoutine.copyLink')}
      </button>
      <ShareResult result={result} url={url} />
    </section>
  )
}

/** What installing gives, and how to do it in this browser. */
export function InstallPage() {
  const { t } = useTranslation()
  const way = useInstallWay()
  const [dismissed, setDismissed] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  async function handleInstall() {
    setDismissed(false)
    const outcome = await promptInstall()
    setDismissed(outcome === 'dismissed')
    // The browser's offer works once, so the button that was pressed is gone.
    headingRef.current?.focus({ preventScroll: true })
  }

  const message =
    way === 'installed' || way === 'done'
      ? t(`install.${way}`)
      : dismissed
        ? t('install.dismissed')
        : ''

  return (
    <div className="flex max-w-3xl flex-col gap-6 pb-6">
      <header>
        <BackLink to="/settings">{t('data.backToSettings')}</BackLink>
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-3xl font-semibold tracking-tight sm:text-4xl"
        >
          {t('install.title')}
        </h1>
        <p className="mt-3 text-ink-muted">{t('install.intro')}</p>
      </header>

      <p role="status" className="font-medium empty:hidden">
        {message}
      </p>

      {way === 'prompt' ? (
        <button
          type="button"
          onClick={() => void handleInstall()}
          className={`${primaryButton} self-start`}
        >
          {t('install.action')}
        </button>
      ) : null}
      {way === 'inApp' ? <OpenInBrowser /> : null}
      {stepWays
        .filter((stepWay) => way === null || (way === stepWay && !dismissed))
        .map((stepWay) => (
          <InstallSteps key={stepWay} way={stepWay} />
        ))}
    </div>
  )
}
