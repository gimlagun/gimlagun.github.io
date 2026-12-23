/**
 * Every exercise animation, one module per catalog exercise.
 *
 * The file name mirrors the exercise's catalog id. Add an animation by
 * creating `<catalog-id>.ts` next to this file and registering it below.
 */
import type { ExerciseAnimation } from '../exerciseAnimation'
import { backSquat } from './back-squat'
import { pushUp } from './push-up'
import { deadlift } from './deadlift'
import { pullUp } from './pull-up'
import { overheadPress } from './overhead-press'
import { barbellCurl } from './barbell-curl'
import { plank } from './plank'
import { hangingLegRaise } from './hanging-leg-raise'
import { running } from './running'
import { catCow } from './cat-cow'
import { turkishGetUp } from './turkish-get-up'
import { benchPress } from './bench-press'
import { inclineBenchPress } from './incline-bench-press'
import { dumbbellBenchPress } from './dumbbell-bench-press'
import { cableFly } from './cable-fly'
import { chestDip } from './chest-dip'
import { chinUp } from './chin-up'
import { latPulldown } from './lat-pulldown'
import { barbellRow } from './barbell-row'
import { dumbbellRow } from './dumbbell-row'
import { frontSquat } from './front-squat'
import { romanianDeadlift } from './romanian-deadlift'
import { legPress } from './leg-press'
import { walkingLunge } from './walking-lunge'
import { bulgarianSplitSquat } from './bulgarian-split-squat'
import { dumbbellShoulderPress } from './dumbbell-shoulder-press'
import { lateralRaise } from './lateral-raise'
import { frontRaise } from './front-raise'
import { reverseFly } from './reverse-fly'
import { facePull } from './face-pull'
import { hammerCurl } from './hammer-curl'
import { tricepsPushdown } from './triceps-pushdown'
import { overheadTricepsExtension } from './overhead-triceps-extension'
import { skullCrusher } from './skull-crusher'
import { preacherCurl } from './preacher-curl'
import { bandCurl } from './band-curl'
import { sidePlank } from './side-plank'
import { deadBug } from './dead-bug'
import { hollowHold } from './hollow-hold'
import { abWheelRollout } from './ab-wheel-rollout'
import { rowing } from './rowing'
import { cycling } from './cycling'
import { jumpRope } from './jump-rope'
import { assaultBike } from './assault-bike'
import { stairClimbing } from './stair-climbing'
import { worldGreatestStretch } from './world-greatest-stretch'
import { hipFlexorStretch } from './hip-flexor-stretch'
import { thoracicRotation } from './thoracic-rotation'
import { hamstringStretch } from './hamstring-stretch'
import { shoulderDislocate } from './shoulder-dislocate'
import { burpee } from './burpee'
import { kettlebellSwing } from './kettlebell-swing'
import { thruster } from './thruster'
import { wallBall } from './wall-ball'
import { farmerCarry } from './farmer-carry'
import { boxJump } from './box-jump'
import { inclinePushUp } from './incline-push-up'
import { pikePushUp } from './pike-push-up'
import { handstandHold } from './handstand-hold'
import { tricepsDip } from './triceps-dip'
import { invertedRow } from './inverted-row'
import { muscleUp } from './muscle-up'
import { frontLever } from './front-lever'
import { lSit } from './l-sit'
import { hangingKneeRaise } from './hanging-knee-raise'
import { hollowBodyRock } from './hollow-body-rock'
import { airSquat } from './air-squat'
import { pistolSquat } from './pistol-squat'
import { gluteBridge } from './glute-bridge'
import { wallSit } from './wall-sit'
import { inchworm } from './inchworm'
import { ankleRock } from './ankle-rock'
import { hip9090Switch } from './hip-90-90-switch'
import { deepSquatHold } from './deep-squat-hold'
import { pigeonStretch } from './pigeon-stretch'
import { cobraPressUp } from './cobra-press-up'
import { wallSlide } from './wall-slide'
import { childsPose } from './childs-pose'
import { armCircles } from './arm-circles'
import { legSwings } from './leg-swings'
import { hipCircles } from './hip-circles'
import { standingSideBend } from './standing-side-bend'
import { supineTwist } from './supine-twist'
import { downwardDog } from './downward-dog'
import { butterflyStretch } from './butterfly-stretch'
import { quadStretch } from './quad-stretch'
import { crossBodyShoulderStretch } from './cross-body-shoulder-stretch'
import { wristStretch } from './wrist-stretch'
import { neckStretch } from './neck-stretch'
import { calfStretch } from './calf-stretch'
import { bandPullApart } from './band-pull-apart'
import { externalRotation } from './external-rotation'
import { yTWRaise } from './y-t-w-raise'
import { bottomsUpCarry } from './bottoms-up-carry'
import { wallAngel } from './wall-angel'
import { scapularPushUp } from './scapular-push-up'
import { scapularPullUp } from './scapular-pull-up'
import { copenhagenPlank } from './copenhagen-plank'
import { pallofPress } from './pallof-press'
import { bearCrawl } from './bear-crawl'
import { overheadCarry } from './overhead-carry'
import { dumbbellSnatch } from './dumbbell-snatch'
import { cleanAndPress } from './clean-and-press'
import { singleLegRomanianDeadlift } from './single-leg-romanian-deadlift'
import { stepUp } from './step-up'

export const exerciseAnimations: ExerciseAnimation[] = [
  backSquat,
  pushUp,
  deadlift,
  pullUp,
  overheadPress,
  barbellCurl,
  plank,
  hangingLegRaise,
  running,
  catCow,
  turkishGetUp,
  benchPress,
  inclineBenchPress,
  dumbbellBenchPress,
  cableFly,
  chestDip,
  chinUp,
  latPulldown,
  barbellRow,
  dumbbellRow,
  frontSquat,
  romanianDeadlift,
  legPress,
  walkingLunge,
  bulgarianSplitSquat,
  dumbbellShoulderPress,
  lateralRaise,
  frontRaise,
  reverseFly,
  facePull,
  hammerCurl,
  tricepsPushdown,
  overheadTricepsExtension,
  skullCrusher,
  preacherCurl,
  bandCurl,
  sidePlank,
  deadBug,
  hollowHold,
  abWheelRollout,
  rowing,
  cycling,
  jumpRope,
  assaultBike,
  stairClimbing,
  worldGreatestStretch,
  hipFlexorStretch,
  thoracicRotation,
  hamstringStretch,
  shoulderDislocate,
  burpee,
  kettlebellSwing,
  thruster,
  wallBall,
  farmerCarry,
  boxJump,
  inclinePushUp,
  pikePushUp,
  handstandHold,
  tricepsDip,
  invertedRow,
  muscleUp,
  frontLever,
  lSit,
  hangingKneeRaise,
  hollowBodyRock,
  airSquat,
  pistolSquat,
  gluteBridge,
  wallSit,
  inchworm,
  ankleRock,
  hip9090Switch,
  deepSquatHold,
  pigeonStretch,
  cobraPressUp,
  wallSlide,
  childsPose,
  armCircles,
  legSwings,
  hipCircles,
  standingSideBend,
  supineTwist,
  downwardDog,
  butterflyStretch,
  quadStretch,
  crossBodyShoulderStretch,
  wristStretch,
  neckStretch,
  calfStretch,
  bandPullApart,
  externalRotation,
  yTWRaise,
  bottomsUpCarry,
  wallAngel,
  scapularPushUp,
  scapularPullUp,
  copenhagenPlank,
  pallofPress,
  bearCrawl,
  overheadCarry,
  dumbbellSnatch,
  cleanAndPress,
  singleLegRomanianDeadlift,
  stepUp,
]
