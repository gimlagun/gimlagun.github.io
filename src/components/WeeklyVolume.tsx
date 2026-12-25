import { useTranslation } from 'react-i18next'
import { formatNumber } from '@/lib/locale'
import type { MuscleVolume } from '@/lib/planVolume'

/** Weekly working sets per muscle group, as chips. Nothing when there is no volume. */
export function WeeklyVolume({ volume }: { volume: MuscleVolume[] }) {
  const { t } = useTranslation()

  if (volume.length === 0) {
    return null
  }

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{t('planGenerator.volumeTitle')}</h3>
      <ul className="flex flex-wrap gap-1.5">
        {volume.map(({ muscle, sets }) => (
          <li
            key={muscle}
            className="rounded-full border border-line px-2.5 py-0.5 text-xs font-medium text-ink-muted"
          >
            {t(`catalog.muscles.${muscle}`)} · {formatNumber(sets)}
          </li>
        ))}
      </ul>
    </section>
  )
}
