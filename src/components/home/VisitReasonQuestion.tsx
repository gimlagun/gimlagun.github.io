import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { sportsWithRoutines } from '@/data/sportsWithRoutines'
import { choiceChip } from '@/lib/styles'
import {
  answerVisitReason,
  isVisitReasonAnswered,
  visitReasonPaths,
  visitReasons,
} from '@/lib/visitReason'

/** First-run home: an optional question that leads somewhere useful and is not asked again. */
export function VisitReasonQuestion() {
  const { t } = useTranslation()
  const [answered] = useState(isVisitReasonAnswered)
  const [choosingSport, setChoosingSport] = useState(false)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // The button that was pressed is gone: its focus goes to what took its place.
  useEffect(() => {
    if (choosingSport) {
      headingRef.current?.focus({ preventScroll: true })
    }
  }, [choosingSport])

  if (answered) {
    return null
  }

  return (
    <section aria-labelledby="visit-reason" className="flex flex-col gap-3">
      <div>
        <h2
          id="visit-reason"
          ref={headingRef}
          tabIndex={-1}
          className="text-heading font-semibold tracking-tight"
        >
          {t(choosingSport ? 'home.reason.sportTitle' : 'home.reason.title')}
        </h2>
        {choosingSport ? null : (
          <p className="text-reading text-ink-muted">{t('home.reason.hint')}</p>
        )}
      </div>
      <ul className="flex flex-wrap gap-2">
        {choosingSport
          ? sportsWithRoutines.map((sport) => (
              <li key={sport} className="flex">
                <Link to={`/library?sport=${sport}`} className={choiceChip(false)}>
                  {t(`catalog.sports.${sport}`)}
                </Link>
              </li>
            ))
          : visitReasons.map((reason) => (
              <li key={reason} className="flex">
                {reason === 'sport' ? (
                  <button
                    type="button"
                    onClick={() => {
                      answerVisitReason(reason)
                      setChoosingSport(true)
                    }}
                    className={choiceChip(false)}
                  >
                    {t('home.reason.answers.sport')}
                  </button>
                ) : (
                  <Link
                    to={visitReasonPaths[reason]}
                    onClick={() => answerVisitReason(reason)}
                    className={choiceChip(false)}
                  >
                    {t(`home.reason.answers.${reason}`)}
                  </Link>
                )}
              </li>
            ))}
      </ul>
    </section>
  )
}
