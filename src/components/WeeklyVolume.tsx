import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/locale'
import type { MuscleVolume } from '@/lib/planVolume'

/** Weekly working sets per muscle group, as chips. Nothing when there is no volume. */
export function WeeklyVolume({
  volume,
  folded = false,
}: {
  volume: MuscleVolume[]
  /** Behind one tap, where other things matter more. */
  folded?: boolean
}) {
  const { t } = useTranslation()

  if (volume.length === 0) {
    return null
  }

  const chips = (
    <ul className="flex flex-wrap gap-1.5">
      {volume.map(({ muscle, sets }) => (
        <li
          key={muscle}
          className="rounded-full border border-line px-2.5 py-0.5 text-detail font-medium text-ink-muted"
        >
          {t(`catalog.muscles.${muscle}`)} · {formatNumber(sets)}
        </li>
      ))}
    </ul>
  )

  return folded ? (
    <details>
      <summary className="cursor-pointer text-detail font-medium text-accent">
        {t('planGenerator.volumeTitle')}
      </summary>
      <div className="mt-2">{chips}</div>
    </details>
  ) : (
    <section className="flex flex-col gap-2">
      <h3 className="text-detail font-semibold">{t('planGenerator.volumeTitle')}</h3>
      {chips}
    </section>
  )
}
