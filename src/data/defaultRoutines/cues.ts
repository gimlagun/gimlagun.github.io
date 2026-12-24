import type { LocalizedText } from '../exercises'

export const routineCueIds = [
  'learn',
  'strength',
  'hypertrophy',
  'technique',
  'control',
  'metcon',
  'intervals',
  'steady',
  'aerobic',
  'easy',
] as const

export type RoutineCueId = (typeof routineCueIds)[number]

/** How hard to work and how to progress, shared by the routines of a kind. */
export const routineCues: Record<RoutineCueId, LocalizedText> = {
  learn: {
    en: 'Pick a weight that leaves 2-3 reps in reserve. When you complete every set, add a little weight next time.',
    es: 'Elige un peso con el que te sobren 2-3 repeticiones. Cuando completes todas las series, sube un poco el peso la próxima vez.',
    eu: 'Aukeratu 2-3 errepikapen soberan uzten dizkizun pisua. Serie guztiak osatzean, igo pixka bat pisua hurrengoan.',
  },
  strength: {
    en: 'Leave 1-2 reps in reserve on every set. When you complete them all, add 2.5 kg next time.',
    es: 'Deja 1-2 repeticiones en reserva en cada serie. Cuando las completes todas, sube 2,5 kg la próxima vez.',
    eu: 'Utzi 1-2 errepikapen soberan serie bakoitzean. Guztiak osatzean, igo 2,5 kg hurrengoan.',
  },
  hypertrophy: {
    en: 'Finish each set with 1-2 reps in reserve. When you complete every set, add a rep or a little weight next time.',
    es: 'Termina cada serie con 1-2 repeticiones en reserva. Cuando completes todas las series, añade una repetición o un poco de peso la próxima vez.',
    eu: 'Amaitu serie bakoitza 1-2 errepikapen soberan dituzula. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat hurrengoan.',
  },
  technique: {
    en: 'Stop each set while every rep is still clean. Make it harder only when your technique holds to the last set.',
    es: 'Termina cada serie mientras las repeticiones sigan siendo limpias. Aumenta la dificultad solo cuando la técnica aguante hasta la última serie.',
    eu: 'Amaitu serie bakoitza errepikapenak oraindik garbiak direnean. Zaildu bakarrik teknikak azken serieraino eusten dionean.',
  },
  control: {
    en: 'Stop each set just before your form breaks. When every set feels easy, add reps or seconds, or pick a harder variation.',
    es: 'Para cada serie justo antes de perder la técnica. Cuando todas te resulten fáciles, añade repeticiones o segundos, o elige una variante más difícil.',
    eu: 'Gelditu serie bakoitza teknika galdu baino lehentxeago. Guztiak erraz egiten dituzunean, gehitu errepikapenak edo segundoak, edo aukeratu aldaera zailago bat.',
  },
  metcon: {
    en: 'Start at a pace you can hold to the end, and take short breaks before you have to stop. Next time, try to beat your result.',
    es: 'Empieza a un ritmo que puedas mantener hasta el final y haz pausas cortas antes de tener que parar. La próxima vez, intenta mejorar tu resultado.',
    eu: 'Hasi amaierara arte eutsi diezaiokezun erritmoan, eta egin atseden laburrak gelditu behar izan aurretik. Hurrengoan, saiatu zure emaitza hobetzen.',
  },
  intervals: {
    en: 'Make the last interval as fast as the first. When you manage it, go slightly faster next time.',
    es: 'Haz el último intervalo tan rápido como el primero. Cuando lo consigas, ve un poco más rápido la próxima vez.',
    eu: 'Egin azken tartea lehenengoa bezain azkar. Lortzen duzunean, joan pixka bat azkarrago hurrengoan.',
  },
  steady: {
    en: 'Work at a pace where you could still talk. When it feels easy, add a round.',
    es: 'Trabaja a un ritmo en el que aún podrías hablar. Cuando te resulte fácil, añade una ronda.',
    eu: 'Egin lan oraindik hitz egiteko moduko erritmoan. Erraza egiten zaizunean, gehitu erronda bat.',
  },
  aerobic: {
    en: 'Keep a pace where you could still talk. When it feels easy, add 5 minutes.',
    es: 'Mantén un ritmo en el que aún podrías hablar. Cuando te resulte fácil, añade 5 minutos.',
    eu: 'Eutsi oraindik hitz egiteko moduko erritmoari. Erraza egiten zaizunean, gehitu 5 minutu.',
  },
  easy: {
    en: 'Move slowly, keep breathing and stop before it hurts.',
    es: 'Muévete despacio, sigue respirando y para antes de que duela.',
    eu: 'Mugitu poliki, jarraitu arnasa hartzen eta gelditu mina izan aurretik.',
  },
}
