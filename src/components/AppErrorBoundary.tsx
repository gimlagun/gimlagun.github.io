import { Component, type ErrorInfo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { deleteAllData } from '@/lib/backup'
import { downloadRawData } from '@/lib/persistence'
import { dangerButton, primaryButton, secondaryButton } from '@/lib/styles'

type BoundaryProps = { children: ReactNode }
type BoundaryState = { error: Error | null }

class ErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { error: null }

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Gimlagun failed to render', error, info.componentStack)
  }

  render(): ReactNode {
    if (this.state.error) {
      return <ErrorFallback error={this.state.error} />
    }

    return this.props.children
  }
}

function ErrorFallback({ error }: { error: Error }) {
  const { t } = useTranslation()

  function handleDelete() {
    if (!window.confirm(t('error.deleteConfirm'))) {
      return
    }

    deleteAllData()
    window.location.reload()
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-surface px-4 py-10 text-ink">
      <div
        role="alert"
        className="w-full max-w-lg rounded-2xl border border-line bg-surface-raised p-6 sm:p-8"
      >
        <h1 className="text-2xl font-semibold tracking-tight">{t('error.title')}</h1>
        <p className="mt-2 text-sm text-ink-muted">{t('error.body')}</p>

        <details className="mt-4 text-xs text-ink-muted">
          <summary className="cursor-pointer font-medium">{t('error.details')}</summary>
          <pre className="mt-2 overflow-auto rounded-lg bg-surface p-3 whitespace-pre-wrap">
            {error.message}
          </pre>
        </details>

        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" onClick={() => window.location.reload()} className={primaryButton}>
            {t('error.reload')}
          </button>
          <button type="button" onClick={() => downloadRawData()} className={secondaryButton}>
            {t('error.download')}
          </button>
          <Link to="/data" className={secondaryButton}>
            {t('error.openData')}
          </Link>
          <button type="button" onClick={handleDelete} className={dangerButton}>
            {t('error.delete')}
          </button>
        </div>
      </div>
    </div>
  )
}

/**
 * Catches render errors anywhere below it, so a bad value never leaves the app
 * blank. It resets on navigation, letting the user reach the data page and
 * recover without a reload.
 */
export function AppErrorBoundary({ children }: { children: ReactNode }) {
  const location = useLocation()

  return <ErrorBoundary key={location.pathname}>{children}</ErrorBoundary>
}
