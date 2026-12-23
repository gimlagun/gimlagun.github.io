import {
  createId,
  type Exercise,
  type IntervalWork,
  type RoutineBlock,
  type RoutineInput,
  type Target,
} from '@/lib/routines'
import {
  exerciseCatalogById,
  localizedText,
  type EquipmentId,
  type LocalizedText,
  type SportId,
} from './exercises'

export const defaultRoutineCategoryIds = ['strength', 'conditioning', 'core', 'mobility'] as const

export type DefaultRoutineCategoryId = (typeof defaultRoutineCategoryIds)[number]

export const routineLevelIds = ['beginner', 'intermediate', 'advanced'] as const

export type RoutineLevelId = (typeof routineLevelIds)[number]

export type DefaultExercise = {
  catalogId: string
  target?: Partial<Target>
}

export type DefaultBlock =
  | { kind: 'sets'; exercise: DefaultExercise; sets: number; restSeconds: number }
  | {
      kind: 'circuit'
      exercises: DefaultExercise[]
      rounds: number
      restBetweenExercisesSeconds: number
      restBetweenRoundsSeconds: number
      roundDurationSeconds?: number | null
    }
  | {
      kind: 'interval'
      name: LocalizedText
      rounds: number
      work: IntervalWork
      restSeconds: number
    }
  | { kind: 'amrap'; exercises: DefaultExercise[]; durationSeconds: number }
  | { kind: 'emom'; exercises: DefaultExercise[]; rounds: number; everySeconds: number }
  | { kind: 'ladder'; exercises: DefaultExercise[]; scheme: number[] }
  | {
      kind: 'forTime'
      exercises: DefaultExercise[]
      rounds: number
      timeCapSeconds: number | null
    }

export type DefaultRoutine = {
  id: string
  category: DefaultRoutineCategoryId
  /** Fitness levels the routine suits. */
  levels: RoutineLevelId[]
  /** Sports the routine is useful for. */
  sports: SportId[]
  /** Equipment needed to run it. */
  equipment: EquipmentId[]
  name: LocalizedText
  description: LocalizedText
  blocks: DefaultBlock[]
}

function ex(catalogId: string, target?: Partial<Target>): DefaultExercise {
  return { catalogId, target }
}

// Every block format is represented at least once across the default routines.
export const defaultRoutines: DefaultRoutine[] = [
  {
    id: 'push-day',
    category: 'strength',
    levels: ['intermediate'],
    sports: ['basketball', 'martial-arts'],
    equipment: ['barbell', 'dumbbell', 'bench', 'cable'],
    name: { en: 'Push day', es: 'Día de empuje', eu: 'Bultza egiteko eguna' },
    description: {
      en: 'Chest, shoulders and triceps as straight strength sets.',
      es: 'Pecho, hombros y tríceps en series de fuerza.',
      eu: 'Bularra, sorbaldak eta tricepsa, indar-serieetan.',
    },
    blocks: [
      { kind: 'sets', exercise: ex('bench-press', { weightKg: 50 }), sets: 4, restSeconds: 120 },
      { kind: 'sets', exercise: ex('overhead-press', { weightKg: 30 }), sets: 4, restSeconds: 120 },
      {
        kind: 'sets',
        exercise: ex('dumbbell-bench-press', { weightKg: 20 }),
        sets: 3,
        restSeconds: 90,
      },
      { kind: 'sets', exercise: ex('lateral-raise', { weightKg: 8 }), sets: 3, restSeconds: 60 },
      { kind: 'sets', exercise: ex('triceps-pushdown'), sets: 3, restSeconds: 60 },
    ],
  },
  {
    id: 'pull-day',
    category: 'strength',
    levels: ['intermediate'],
    sports: ['climbing', 'rowing'],
    equipment: ['barbell', 'dumbbell', 'pull-up-bar', 'cable'],
    name: { en: 'Pull day', es: 'Día de tirón', eu: 'Tira egiteko eguna' },
    description: {
      en: 'Deadlift, vertical and horizontal pulls, arms.',
      es: 'Peso muerto, tirones verticales y horizontales, brazos.',
      eu: 'Pisu-hilak, tiraketa bertikalak eta horizontalak, besoak.',
    },
    blocks: [
      { kind: 'sets', exercise: ex('deadlift', { weightKg: 80 }), sets: 4, restSeconds: 150 },
      { kind: 'sets', exercise: ex('pull-up'), sets: 4, restSeconds: 120 },
      { kind: 'sets', exercise: ex('barbell-row', { weightKg: 40 }), sets: 4, restSeconds: 120 },
      { kind: 'sets', exercise: ex('face-pull'), sets: 3, restSeconds: 60 },
      { kind: 'sets', exercise: ex('hammer-curl', { weightKg: 10 }), sets: 3, restSeconds: 60 },
    ],
  },
  {
    id: 'leg-day',
    category: 'strength',
    levels: ['intermediate'],
    sports: ['running', 'skiing'],
    equipment: ['barbell', 'dumbbell', 'machine'],
    name: { en: 'Leg day', es: 'Día de pierna', eu: 'Hanka eguna' },
    description: {
      en: 'Squat, hinge and machine work for the lower body.',
      es: 'Sentadilla, bisagra y máquina para el tren inferior.',
      eu: 'Squat-a, aldaka-tolestura eta makina, beheko gorputzarentzat.',
    },
    blocks: [
      { kind: 'sets', exercise: ex('back-squat', { weightKg: 60 }), sets: 4, restSeconds: 150 },
      {
        kind: 'sets',
        exercise: ex('romanian-deadlift', { weightKg: 50 }),
        sets: 3,
        restSeconds: 120,
      },
      { kind: 'sets', exercise: ex('leg-press'), sets: 4, restSeconds: 120 },
      { kind: 'sets', exercise: ex('walking-lunge'), sets: 3, restSeconds: 90 },
    ],
  },
  {
    id: 'functional-circuit',
    category: 'conditioning',
    levels: ['beginner', 'intermediate'],
    sports: ['running', 'basketball'],
    equipment: ['bodyweight', 'kettlebell'],
    name: {
      en: 'Functional circuit',
      es: 'Circuito funcional',
      eu: 'Zirkuitu funtzionala',
    },
    description: {
      en: 'Four rounds mixing power, cardio and bodyweight.',
      es: 'Cuatro rondas mezclando potencia, cardio y peso corporal.',
      eu: 'Lau erronda, potentzia, kardioa eta gorputz-pisua nahastuta.',
    },
    blocks: [
      {
        kind: 'circuit',
        exercises: [
          ex('kettlebell-swing', { weightKg: 16 }),
          ex('push-up'),
          ex('burpee'),
          ex('walking-lunge'),
        ],
        rounds: 4,
        restBetweenExercisesSeconds: 15,
        restBetweenRoundsSeconds: 90,
      },
    ],
  },
  {
    id: 'core-circuit',
    category: 'core',
    levels: ['intermediate'],
    sports: ['running', 'swimming'],
    equipment: ['bodyweight', 'ab-wheel'],
    name: { en: 'Core circuit', es: 'Circuito de core', eu: 'Nukleoko zirkuitua' },
    description: {
      en: 'Three rounds of holds and raises for the whole trunk.',
      es: 'Tres rondas de isométricos y elevaciones para todo el tronco.',
      eu: 'Hiru erronda, enbor osoa lantzeko isometriko eta jasotzeekin.',
    },
    blocks: [
      {
        kind: 'circuit',
        exercises: [
          ex('plank', { value: 45 }),
          ex('side-plank', { value: 30 }),
          ex('dead-bug'),
          ex('hollow-hold', { value: 30 }),
          ex('ab-wheel-rollout'),
        ],
        rounds: 3,
        restBetweenExercisesSeconds: 10,
        restBetweenRoundsSeconds: 60,
      },
    ],
  },
  {
    id: 'track-intervals',
    category: 'conditioning',
    levels: ['intermediate'],
    sports: ['running'],
    equipment: ['bodyweight'],
    name: { en: 'Track intervals', es: 'Series en pista', eu: 'Pistako tarteak' },
    description: {
      en: 'Warm up, 8×400 m with 90 s rest, cool down.',
      es: 'Calentamiento, 8×400 m con 90 s de descanso y vuelta a la calma.',
      eu: 'Beroketa, 8×400 m 90 s atsedenarekin, eta lasaitzea.',
    },
    blocks: [
      { kind: 'sets', exercise: ex('running', { value: 1000 }), sets: 1, restSeconds: 0 },
      {
        kind: 'interval',
        name: { en: '8 × 400 m', es: '8 × 400 m', eu: '8 × 400 m' },
        rounds: 8,
        work: { metric: 'distance', value: 400 },
        restSeconds: 90,
      },
      { kind: 'sets', exercise: ex('running', { value: 1000 }), sets: 1, restSeconds: 0 },
    ],
  },
  {
    id: 'metcon-mix',
    category: 'conditioning',
    levels: ['advanced'],
    sports: ['running', 'rowing'],
    equipment: ['barbell', 'pull-up-bar', 'medicine-ball', 'box', 'rower'],
    name: { en: 'Metcon mix', es: 'Mezcla de metcon', eu: 'Metcon nahasketa' },
    description: {
      en: 'A ladder, an AMRAP, an EMOM and a for-time finisher.',
      es: 'Una escalera, un AMRAP, un EMOM y un final por tiempo.',
      eu: 'Eskailera bat, AMRAP bat, EMOM bat eta amaierako denborarakoa.',
    },
    blocks: [
      {
        kind: 'ladder',
        exercises: [ex('thruster', { weightKg: 20 }), ex('pull-up')],
        scheme: [21, 15, 9],
      },
      {
        kind: 'amrap',
        exercises: [ex('wall-ball'), ex('box-jump'), ex('burpee')],
        durationSeconds: 720,
      },
      {
        kind: 'emom',
        exercises: [ex('burpee')],
        rounds: 10,
        everySeconds: 60,
      },
      {
        kind: 'forTime',
        exercises: [ex('rowing', { value: 500 }), ex('wall-ball'), ex('box-jump'), ex('burpee')],
        rounds: 1,
        timeCapSeconds: 900,
      },
    ],
  },
  {
    id: 'three-minute-superset',
    category: 'conditioning',
    levels: ['beginner'],
    sports: ['basketball', 'martial-arts'],
    equipment: ['bodyweight', 'kettlebell'],
    name: {
      en: '3-minute superset',
      es: 'Superset de 3 minutos',
      eu: '3 minutuko superseriea',
    },
    description: {
      en: 'A base and a complementary exercise, 3 minutes per round, 3 rounds.',
      es: 'Un ejercicio base y uno complementario, 3 minutos por ronda, 3 rondas.',
      eu: 'Oinarrizko ariketa eta ariketa osagarria, 3 minutu erronda bakoitzeko, 3 erronda.',
    },
    blocks: [
      {
        kind: 'circuit',
        exercises: [ex('kettlebell-swing', { weightKg: 16 }), ex('push-up')],
        rounds: 3,
        restBetweenExercisesSeconds: 0,
        restBetweenRoundsSeconds: 0,
        roundDurationSeconds: 180,
      },
    ],
  },
  {
    id: 'mobility-flow',
    category: 'mobility',
    levels: ['beginner'],
    sports: ['yoga', 'climbing'],
    equipment: ['bodyweight'],
    name: { en: 'Mobility flow', es: 'Flujo de movilidad', eu: 'Mugikortasun fluxua' },
    description: {
      en: 'Two easy rounds to open hips, spine and shoulders.',
      es: 'Dos rondas suaves para abrir cadera, columna y hombros.',
      eu: 'Bi erronda arin, aldaka, bizkarrezurra eta sorbaldak irekitzeko.',
    },
    blocks: [
      {
        kind: 'circuit',
        exercises: [
          ex('world-greatest-stretch'),
          ex('hip-flexor-stretch'),
          ex('cat-cow'),
          ex('thoracic-rotation'),
          ex('hamstring-stretch'),
          ex('shoulder-dislocate'),
        ],
        rounds: 2,
        restBetweenExercisesSeconds: 0,
        restBetweenRoundsSeconds: 30,
      },
    ],
  },
]

function buildExercise(spec: DefaultExercise, language: string): Exercise {
  const catalog = exerciseCatalogById.get(spec.catalogId)

  if (!catalog) {
    throw new Error(`Unknown catalog exercise: ${spec.catalogId}`)
  }

  return {
    id: createId(),
    name: localizedText(catalog.name, language),
    description: localizedText(catalog.description, language),
    catalogId: catalog.id,
    perSide: catalog.perSide ?? false,
    target: {
      metric: catalog.metric,
      value: catalog.defaultValue,
      weightKg: null,
      ...spec.target,
    },
  }
}

function buildBlock(block: DefaultBlock, language: string): RoutineBlock {
  switch (block.kind) {
    case 'sets':
      return {
        id: createId(),
        kind: 'sets',
        exercise: buildExercise(block.exercise, language),
        sets: block.sets,
        restSeconds: block.restSeconds,
        setDurationSeconds: null,
      }
    case 'circuit':
      return {
        id: createId(),
        kind: 'circuit',
        exercises: block.exercises.map((exercise) => buildExercise(exercise, language)),
        rounds: block.rounds,
        restBetweenExercisesSeconds: block.restBetweenExercisesSeconds,
        restBetweenRoundsSeconds: block.restBetweenRoundsSeconds,
        roundDurationSeconds: block.roundDurationSeconds ?? null,
      }
    case 'interval':
      return {
        id: createId(),
        kind: 'interval',
        name: localizedText(block.name, language),
        rounds: block.rounds,
        work: block.work,
        restSeconds: block.restSeconds,
      }
    case 'amrap':
      return {
        id: createId(),
        kind: 'amrap',
        exercises: block.exercises.map((exercise) => buildExercise(exercise, language)),
        durationSeconds: block.durationSeconds,
      }
    case 'emom':
      return {
        id: createId(),
        kind: 'emom',
        exercises: block.exercises.map((exercise) => buildExercise(exercise, language)),
        rounds: block.rounds,
        everySeconds: block.everySeconds,
      }
    case 'ladder':
      return {
        id: createId(),
        kind: 'ladder',
        exercises: block.exercises.map((exercise) => buildExercise(exercise, language)),
        scheme: block.scheme,
      }
    case 'forTime':
      return {
        id: createId(),
        kind: 'forTime',
        exercises: block.exercises.map((exercise) => buildExercise(exercise, language)),
        rounds: block.rounds,
        timeCapSeconds: block.timeCapSeconds,
      }
  }
}

export function createRoutineFromDefault(routine: DefaultRoutine, language: string): RoutineInput {
  return {
    name: localizedText(routine.name, language),
    description: localizedText(routine.description, language),
    blocks: routine.blocks.map((block) => buildBlock(block, language)),
  }
}
