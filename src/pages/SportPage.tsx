import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { BackLink } from '@/components/BackLink'
import { PlanRows, RoutineRows } from '@/components/RelatedList'
import { SportAnswers, SportTraining } from '@/components/SportHub'
import { localizedText } from '@/data/exercises'
import { sportPageById } from '@/data/sportPages'
import { primaryButton, textLink } from '@/lib/styles'

const points = ['why', 'train', 'when'] as const

/** Only decoration, so it has no text of its own. The one that is not shown is not downloaded either. */
function SportPicture({ name }: { name: string }) {
  const look = 'mt-4 h-auto w-full rounded-2xl'
  return (
    <>
      <img
        src={`/pictures/${name}.svg`}
        alt=""
        width={1250}
        height={530}
        loading="lazy"
        className={`${look} dark:hidden`}
      />
      <img
        src={`/pictures/${name}-dark.svg`}
        alt=""
        width={1250}
        height={530}
        loading="lazy"
        className={`${look} hidden dark:block`}
      />
    </>
  )
}

/** A sport: how to train for it, and the plans and routines for it. */
export function SportPage() {
  const { t, i18n } = useTranslation()
  const { sportId } = useParams()
  const language = i18n.resolvedLanguage ?? i18n.language
  const page = useMemo(() => sportPageById(sportId), [sportId])

  if (!page) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-title font-semibold">{t('sportPage.notFound')}</h1>
        <Link to="/library" className={primaryButton}>
          {t('library.backToLibrary')}
        </Link>
      </div>
    )
  }

  const librarySearch = `?sport=${page.sports.join(',')}`

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 pb-6">
      <header>
        <BackLink to="/library">{t('library.backToLibrary')}</BackLink>
        <h1 className="text-title font-semibold tracking-tight text-balance">
          {localizedText(page.title, language)}
        </h1>
        <p className="mt-2 text-reading">{localizedText(page.intro, language)}</p>
        {page.picture ? <SportPicture name={page.picture} /> : null}
      </header>

      {page.hub ? (
        <SportTraining hub={page.hub} rule={page.when} />
      ) : (
        points.map((point) => (
          <section key={point} className="flex flex-col gap-1">
            <h2 className="text-heading font-semibold tracking-tight">{t(`sportPage.${point}`)}</h2>
            <p className="text-reading">{localizedText(page[point], language)}</p>
          </section>
        ))
      )}

      <PlanRows id="sport-plans" title={t('sportPage.plans')} plans={page.plans} />

      <div className="flex flex-col gap-2">
        <RoutineRows
          id="sport-routines"
          title={t('sportPage.routines')}
          routines={page.routines}
          librarySearch={librarySearch}
        />
        <Link to={{ pathname: '/library', search: librarySearch }} className={`${textLink} w-fit`}>
          {t('sportPage.filter')}
        </Link>
      </div>

      {page.alsoUseful.length > 0 ? (
        <RoutineRows
          id="sport-also-useful"
          title={t('sportPage.alsoUseful')}
          routines={page.alsoUseful}
          librarySearch={librarySearch}
        />
      ) : null}

      {page.hub ? <SportAnswers hub={page.hub} /> : null}
    </div>
  )
}
