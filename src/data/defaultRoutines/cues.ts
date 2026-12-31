import type { LocalizedText } from '../exercises'

export const routineCueIds = [
  'learn',
  'strength',
  'hypertrophy',
  'maintain',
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
    en: 'Pick a weight where you could still do 2 or 3 more reps when you stop. When you complete every set, add a little weight next time.',
    es: 'Elige un peso con el que aún podrías hacer 2 o 3 repeticiones más cuando pares. Cuando completes todas las series, sube un poco el peso la próxima vez.',
    eu: 'Aukeratu gelditzean oraindik 2 edo 3 errepikapen gehiago egin ahal izango zenituzkeen pisua. Serie guztiak osatzean, igo pixka bat pisua hurrengoan.',
  },
  strength: {
    en: 'Stop each set when you could still do 1 or 2 more reps. When you complete them all, add 2.5 kg next time.',
    es: 'Termina cada serie cuando aún podrías hacer 1 o 2 repeticiones más. Cuando las completes todas, sube 2,5 kg la próxima vez.',
    eu: 'Amaitu serie bakoitza oraindik 1 edo 2 errepikapen gehiago egin zenitzakeenean. Guztiak osatzean, igo 2,5 kg hurrengoan.',
  },
  hypertrophy: {
    en: 'Finish each set when you could still do 1 or 2 more reps. When you complete every set, add a rep or a little weight next time.',
    es: 'Termina cada serie cuando aún podrías hacer 1 o 2 repeticiones más. Cuando completes todas las series, añade una repetición o un poco de peso la próxima vez.',
    eu: 'Amaitu serie bakoitza oraindik 1 edo 2 errepikapen gehiago egin zenitzakeenean. Serie guztiak osatzean, gehitu errepikapen bat edo pisu pixka bat hurrengoan.',
  },
  maintain: {
    en: 'Use your usual weight, one where you could still do 2 or 3 more reps when you stop. The aim is to keep your strength, not to add to it.',
    es: 'Usa tu peso habitual, uno con el que aún podrías hacer 2 o 3 repeticiones más cuando pares. El objetivo es mantener tu fuerza, no aumentarla.',
    eu: 'Erabili zure ohiko pisua, gelditzean oraindik 2 edo 3 errepikapen gehiago egin ahal izango zenituzkeena. Helburua indarra mantentzea da, ez handitzea.',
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
    en: 'Keep a pace where you could still talk. When it feels easy, add 2 or 3 minutes.',
    es: 'Mantén un ritmo en el que aún podrías hablar. Cuando te resulte fácil, añade 2 o 3 minutos.',
    eu: 'Eutsi oraindik hitz egiteko moduko erritmoari. Erraza egiten zaizunean, gehitu 2 edo 3 minutu.',
  },
  easy: {
    en: 'Move slowly, keep breathing and stop before it hurts.',
    es: 'Muévete despacio, sigue respirando y para antes de que duela.',
    eu: 'Mugitu poliki, jarraitu arnasa hartzen eta gelditu mina izan aurretik.',
  },
}
