/**
 * Every exercise animation, one module per catalog exercise.
 *
 * The file name mirrors the exercise's catalog id. Add an animation by
 * creating `<catalog-id>.ts` next to this file and registering it below.
 */
import type { ExerciseAnimation } from '../exerciseAnimation'
import { backSquat } from './back-squat'
import { pushUp } from './push-up'
import { diamondPushUp } from './diamond-push-up'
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
import { arnoldPress } from './arnold-press'
import { backExtension } from './back-extension'
import { bandAnkleMobility } from './band-ankle-mobility'
import { bandHamstringStretch } from './band-hamstring-stretch'
import { bandRow } from './band-row'
import { benchDip } from './bench-dip'
import { benchThoracicExtension } from './bench-thoracic-extension'
import { bikeSprints } from './bike-sprints'
import { boxShuffle } from './box-shuffle'
import { burpeePullUp } from './burpee-pull-up'
import { cableCrunch } from './cable-crunch'
import { cableCurl } from './cable-curl'
import { cableLateralRaise } from './cable-lateral-raise'
import { chestSupportedRow } from './chest-supported-row'
import { clean } from './clean'
import { closeGripBenchPress } from './close-grip-bench-press'
import { concentrationCurl } from './concentration-curl'
import { couchStretch } from './couch-stretch'
import { cubanPress } from './cuban-press'
import { declineBenchPress } from './decline-bench-press'
import { declinePushUp } from './decline-push-up'
import { devilPress } from './devil-press'
import { doubleUnders } from './double-unders'
import { dumbbellClean } from './dumbbell-clean'
import { dumbbellFly } from './dumbbell-fly'
import { dumbbellKickback } from './dumbbell-kickback'
import { dumbbellPullover } from './dumbbell-pullover'
import { dumbbellShrug } from './dumbbell-shrug'
import { floorPress } from './floor-press'
import { gobletSquat } from './goblet-squat'
import { hackSquat } from './hack-squat'
import { hangingWindshieldWiper } from './hanging-windshield-wiper'
import { hipThrust } from './hip-thrust'
import { inclineDumbbellCurl } from './incline-dumbbell-curl'
import { inclineDumbbellPress } from './incline-dumbbell-press'
import { kettlebellCleanAndJerk } from './kettlebell-clean-and-jerk'
import { landminePress } from './landmine-press'
import { lateralLunge } from './lateral-lunge'
import { leanAwayLateralRaise } from './lean-away-lateral-raise'
import { legCurl } from './leg-curl'
import { legExtension } from './leg-extension'
import { lungeToPress } from './lunge-to-press'
import { machineChestPress } from './machine-chest-press'
import { manMaker } from './man-maker'
import { medicineBallSlam } from './medicine-ball-slam'
import { overheadCableExtension } from './overhead-cable-extension'
import { overheadSquat } from './overhead-squat'
import { pecDeck } from './pec-deck'
import { rackPull } from './rack-pull'
import { rearDeltMachine } from './rear-delt-machine'
import { reverseCrunch } from './reverse-crunch'
import { reverseCurl } from './reverse-curl'
import { reverseLunge } from './reverse-lunge'
import { rowingIntervals } from './rowing-intervals'
import { russianTwist } from './russian-twist'
import { saxonSideBend } from './saxon-side-bend'
import { seatedCableRow } from './seated-cable-row'
import { seatedCalfRaise } from './seated-calf-raise'
import { singleArmDumbbellRow } from './single-arm-dumbbell-row'
import { snatch } from './snatch'
import { spiderCurl } from './spider-curl'
import { stairSprints } from './stair-sprints'
import { standingCalfRaise } from './standing-calf-raise'
import { straightArmPulldown } from './straight-arm-pulldown'
import { suitcaseCarry } from './suitcase-carry'
import { sumoDeadlift } from './sumo-deadlift'
import { tBarRow } from './t-bar-row'
import { toesToBar } from './toes-to-bar'
import { uprightRow } from './upright-row'
import { wallChestStretch } from './wall-chest-stretch'
import { woodChop } from './wood-chop'
import { wristCurl } from './wrist-curl'
import { pikeHold } from './pike-hold'
import { singleLegGluteBridge } from './single-leg-glute-bridge'
import { archerPushUp } from './archer-push-up'
import { pseudoPlanchePushUp } from './pseudo-planche-push-up'
import { splitSquat } from './split-squat'
import { shrimpSquat } from './shrimp-squat'
import { jumpLunge } from './jump-lunge'
import { proneRow } from './prone-row'
import { dumbbellRomanianDeadlift } from './dumbbell-romanian-deadlift'
import { bandLatPulldown } from './band-lat-pulldown'
import { bandAssistedPullUp } from './band-assisted-pull-up'
import { goodMorning } from './good-morning'
import { oneArmInvertedRow } from './one-arm-inverted-row'
import { archerPullUp } from './archer-pull-up'
import { dumbbellFloorPress } from './dumbbell-floor-press'
import { kettlebellDeadlift } from './kettlebell-deadlift'
import { bandOverheadPress } from './band-overhead-press'
import { halfKneelingDumbbellPress } from './half-kneeling-dumbbell-press'
import { negativePullUp } from './negative-pull-up'
import { handstandPushUp } from './handstand-push-up'
import { curtsyLunge } from './curtsy-lunge'
import { birdDog } from './bird-dog'
import { superman } from './superman'
import { plankShoulderTap } from './plank-shoulder-tap'
import { crabWalk } from './crab-walk'
import { singleLegBalance } from './single-leg-balance'
import { stepDown } from './step-down'
import { sitToStand } from './sit-to-stand'
import { lateralBandWalk } from './lateral-band-walk'
import { kettlebellHalo } from './kettlebell-halo'
import { kettlebellWindmill } from './kettlebell-windmill'
import { kettlebellClean } from './kettlebell-clean'
import { kettlebellPress } from './kettlebell-press'
import { frontRackCarry } from './front-rack-carry'
import { halfKneelingLift } from './half-kneeling-lift'
import { bandWoodChop } from './band-wood-chop'
import { sideLyingExternalRotation } from './side-lying-external-rotation'
import { medicineBallRotationalThrow } from './medicine-ball-rotational-throw'
import { walking } from './walking'
import { swimming } from './swimming'
import { elliptical } from './elliptical'
import { mountainClimber } from './mountain-climber'
import { jumpingJack } from './jumping-jack'
import { highKnees } from './high-knees'
import { machineShoulderPress } from './machine-shoulder-press'
import { seatedMachineRow } from './seated-machine-row'
import { assistedPullUpMachine } from './assisted-pull-up-machine'
import { hipAbductionMachine } from './hip-abduction-machine'
import { hipAdductionMachine } from './hip-adduction-machine'
import { bandSquat } from './band-squat'
import { kettlebellFrontSquat } from './kettlebell-front-squat'
import { kettlebellRow } from './kettlebell-row'
import { nordicCurl } from './nordic-curl'
import { tableRow } from './table-row'
import { floorDip } from './floor-dip'
import { doorRow } from './door-row'
import { doorPulldown } from './door-pulldown'
import { wallPushUp } from './wall-push-up'
import { kneePushUp } from './knee-push-up'
import { chinOverBarHold } from './chin-over-bar-hold'
import { splitSquatHold } from './split-squat-hold'
import { calfRaiseHold } from './calf-raise-hold'
import { singleLegBridgeHold } from './single-leg-bridge-hold'
import { raisedPikePushUp } from './raised-pike-push-up'
import { straightLegTableRow } from './straight-leg-table-row'
import { fistPushUp } from './fist-push-up'
import { towelFloorPulldown } from './towel-floor-pulldown'
import { reverseSnowAngel } from './reverse-snow-angel'
import { squatJump } from './squat-jump'
import { cossackSquat } from './cossack-squat'
import { slidingLegCurl } from './sliding-leg-curl'
import { hamstringWalkout } from './hamstring-walkout'
import { singleLegCalfRaise } from './single-leg-calf-raise'
import { tibialisRaise } from './tibialis-raise'
import { hinduPushUp } from './hindu-push-up'
import { bodyweightTricepsExtension } from './bodyweight-triceps-extension'
import { dumbbellFrontSquat } from './dumbbell-front-squat'
import { dumbbellSumoSquat } from './dumbbell-sumo-squat'
import { singleArmFloorPress } from './single-arm-floor-press'
import { staggeredDumbbellRomanianDeadlift } from './staggered-dumbbell-romanian-deadlift'
import { pendlayRow } from './pendlay-row'
import { renegadeRow } from './renegade-row'
import { neutralGripPulldown } from './neutral-grip-pulldown'
import { pushPress } from './push-press'
import { skaterJump } from './skater-jump'
import { shadowBoxing } from './shadow-boxing'
import { inclineWalk } from './incline-walk'
import { tandemStance } from './tandem-stance'
import { singleLegReach } from './single-leg-reach'
import { hopAndHold } from './hop-and-hold'
import { broadJump } from './broad-jump'
import { fastSitToStand } from './fast-sit-to-stand'
import { sprint } from './sprint'
import { hillSprint } from './hill-sprint'
import { runningIntervals } from './running-intervals'
import { shuttleRun } from './shuttle-run'
import { lateralShuffle } from './lateral-shuffle'
import { aSkip } from './a-skip'
import { pogoJump } from './pogo-jump'
import { dropJump } from './drop-jump'
import { depthDrop } from './depth-drop'
import { snapDown } from './snap-down'
import { plyometricPushUp } from './plyometric-push-up'
import { medicineBallChestPass } from './medicine-ball-chest-pass'
import { deadHang } from './dead-hang'
import { reverseWristCurl } from './reverse-wrist-curl'
import { internalRotation } from './internal-rotation'
import { clamshell } from './clamshell'
import { bandHipFlexorMarch } from './band-hip-flexor-march'
import { ankleEversion } from './ankle-eversion'
import { neckIsometric } from './neck-isometric'
import { sunSalutation } from './sun-salutation'
import { warriorTwo } from './warrior-two'
import { treePose } from './tree-pose'
import { bicycleCrunch } from './bicycle-crunch'
import { reversePlank } from './reverse-plank'
import { lineHop } from './line-hop'
import { tuckHold } from './tuck-hold'
import { jumpTurn } from './jump-turn'
import { reverseNordic } from './reverse-nordic'
import { surfPopUp } from './surf-pop-up'
import { bandedSquatJump } from './banded-squat-jump'
import { dumbbellBoxStepOver } from './dumbbell-box-step-over'
import { birdDogRow } from './bird-dog-row'

export const exerciseAnimations: ExerciseAnimation[] = [
  backSquat,
  pushUp,
  diamondPushUp,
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
  arnoldPress,
  backExtension,
  bandAnkleMobility,
  bandHamstringStretch,
  bandRow,
  benchDip,
  benchThoracicExtension,
  bikeSprints,
  boxShuffle,
  burpeePullUp,
  cableCrunch,
  cableCurl,
  cableLateralRaise,
  chestSupportedRow,
  clean,
  closeGripBenchPress,
  concentrationCurl,
  couchStretch,
  cubanPress,
  declineBenchPress,
  declinePushUp,
  devilPress,
  doubleUnders,
  dumbbellClean,
  dumbbellFly,
  dumbbellKickback,
  dumbbellPullover,
  dumbbellShrug,
  floorPress,
  gobletSquat,
  hackSquat,
  hangingWindshieldWiper,
  hipThrust,
  inclineDumbbellCurl,
  inclineDumbbellPress,
  kettlebellCleanAndJerk,
  landminePress,
  lateralLunge,
  leanAwayLateralRaise,
  legCurl,
  legExtension,
  lungeToPress,
  machineChestPress,
  manMaker,
  medicineBallSlam,
  overheadCableExtension,
  overheadSquat,
  pecDeck,
  rackPull,
  rearDeltMachine,
  reverseCrunch,
  reverseCurl,
  reverseLunge,
  rowingIntervals,
  russianTwist,
  saxonSideBend,
  seatedCableRow,
  seatedCalfRaise,
  singleArmDumbbellRow,
  snatch,
  spiderCurl,
  stairSprints,
  standingCalfRaise,
  straightArmPulldown,
  suitcaseCarry,
  sumoDeadlift,
  tBarRow,
  toesToBar,
  uprightRow,
  wallChestStretch,
  woodChop,
  wristCurl,
  pikeHold,
  singleLegGluteBridge,
  archerPushUp,
  pseudoPlanchePushUp,
  splitSquat,
  shrimpSquat,
  jumpLunge,
  proneRow,
  dumbbellRomanianDeadlift,
  bandLatPulldown,
  bandAssistedPullUp,
  goodMorning,
  oneArmInvertedRow,
  archerPullUp,
  dumbbellFloorPress,
  kettlebellDeadlift,
  bandOverheadPress,
  halfKneelingDumbbellPress,
  negativePullUp,
  handstandPushUp,
  curtsyLunge,
  birdDog,
  superman,
  plankShoulderTap,
  crabWalk,
  singleLegBalance,
  stepDown,
  sitToStand,
  lateralBandWalk,
  kettlebellHalo,
  kettlebellWindmill,
  kettlebellClean,
  kettlebellPress,
  frontRackCarry,
  halfKneelingLift,
  medicineBallRotationalThrow,
  walking,
  swimming,
  elliptical,
  mountainClimber,
  jumpingJack,
  highKnees,
  machineShoulderPress,
  seatedMachineRow,
  assistedPullUpMachine,
  hipAbductionMachine,
  hipAdductionMachine,
  bandSquat,
  kettlebellFrontSquat,
  kettlebellRow,
  nordicCurl,
  tableRow,
  floorDip,
  doorRow,
  doorPulldown,
  wallPushUp,
  kneePushUp,
  chinOverBarHold,
  splitSquatHold,
  calfRaiseHold,
  singleLegBridgeHold,
  raisedPikePushUp,
  straightLegTableRow,
  fistPushUp,
  towelFloorPulldown,
  reverseSnowAngel,
  squatJump,
  cossackSquat,
  slidingLegCurl,
  hamstringWalkout,
  singleLegCalfRaise,
  tibialisRaise,
  hinduPushUp,
  bodyweightTricepsExtension,
  dumbbellFrontSquat,
  dumbbellSumoSquat,
  singleArmFloorPress,
  staggeredDumbbellRomanianDeadlift,
  pendlayRow,
  renegadeRow,
  neutralGripPulldown,
  pushPress,
  skaterJump,
  shadowBoxing,
  inclineWalk,
  tandemStance,
  singleLegReach,
  hopAndHold,
  broadJump,
  fastSitToStand,
  sprint,
  hillSprint,
  runningIntervals,
  shuttleRun,
  lateralShuffle,
  aSkip,
  pogoJump,
  dropJump,
  depthDrop,
  snapDown,
  plyometricPushUp,
  medicineBallChestPass,
  deadHang,
  reverseWristCurl,
  internalRotation,
  clamshell,
  bandHipFlexorMarch,
  ankleEversion,
  neckIsometric,
  sunSalutation,
  warriorTwo,
  treePose,
  bicycleCrunch,
  reversePlank,
  lineHop,
  tuckHold,
  jumpTurn,
  reverseNordic,
  surfPopUp,
  bandedSquatJump,
  dumbbellBoxStepOver,
  birdDogRow,
  bandWoodChop,
  sideLyingExternalRotation,
]
