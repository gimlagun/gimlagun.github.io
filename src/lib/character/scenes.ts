/**
 * The exercises shown with the character instead of the mannequin. Every other exercise keeps the
 * mannequin, so moving one over means adding it here. See `docs/exercise-figures.md`.
 */
import { findExerciseAnimation, type ExerciseAnimation } from '@/lib/exerciseAnimation'
import type { Body, V3 } from './body'
import { projector, type Camera } from './draw'
import { lift, liftFront, type LiftHints } from './lift'
import { bicycleCrunch } from './movements/bicycleCrunch'
import { rotationalThrow } from './movements/rotationalThrow'
import { russianTwist } from './movements/russianTwist'
import { turkishGetUp } from './movements/turkishGetUp'
import { perform, type Movement } from './perform'

export type CharacterScene = {
  /** The body at a loop time in [0, 1]. */
  body: (t: number) => Body
  camera: Camera
  /** Loop time of the most telling pose, shown when motion is reduced. */
  still: number
  /** x of the face of a wall that the figure works against. */
  wall?: number
  /** The mannequin animation that the body is converted from, if it is not authored. */
  source?: ExerciseAnimation
}

type View = Omit<CharacterScene, 'body' | 'source'>

/** A movement written for the character, for exercises that turn. */
const authored = (movement: Movement, view: View): CharacterScene => ({
  ...view,
  body: (t) => perform(movement, t),
})

/** The mannequin's own side or front animation, given depth. */
export function converted(
  animation: ExerciseAnimation,
  { hints, ...view }: View & { hints?: LiftHints },
): CharacterScene {
  return {
    ...view,
    source: animation,
    body: (t) => (animation.view === 'front' ? liftFront(animation, t) : lift(animation, t, hints)),
  }
}

/** `converted`, for an exercise that is known to have an animation. */
function convertedById(catalogId: string, view: View & { hints?: LiftHints }): CharacterScene {
  const animation = findExerciseAnimation(catalogId)
  if (!animation) {
    throw new Error(`No animation to convert: ${catalogId}`)
  }
  return converted(animation, view)
}

export const characterScenes: ReadonlyMap<string, CharacterScene> = new Map([
  ['russian-twist', authored(russianTwist, { camera: { yaw: 42, pitch: 14 }, still: 0.25 })],
  ['bicycle-crunch', authored(bicycleCrunch, { camera: { yaw: 26, pitch: 24 }, still: 0.06 })],
  ['turkish-get-up', authored(turkishGetUp, { camera: { yaw: -26, pitch: 12 }, still: 0.395 })],
  [
    'medicine-ball-rotational-throw',
    authored(rotationalThrow, { camera: { yaw: 8, pitch: 6 }, still: 0.34, wall: -1.42 }),
  ],
  [
    'bulgarian-split-squat',
    // The bench stands across, behind the shin, with the laces of the back foot on it.
    convertedById('bulgarian-split-squat', {
      camera: { yaw: 32, pitch: 10 },
      still: 0.5,
      hints: { bellsBeside: 0.265, benchAcross: { from: 0.33, to: 0.63, top: 0.413 } },
    }),
  ],
])

export function findCharacterScene(catalogId: string): CharacterScene | undefined {
  return characterScenes.get(catalogId)
}

/** Every point of the body and its equipment that the picture has to hold. */
function extent(body: Body): V3[] {
  const points = [body.head, body.hip]
  for (const side of ['L', 'R'] as const) {
    points.push(body.arms[side].mid, body.arms[side].tip)
    points.push(body.legs[side].mid, ...body.legs[side].shoe)
  }
  if (body.ball) points.push(body.ball)
  if (body.bell) points.push(body.bell)
  for (const item of body.gear ?? []) {
    if (item.kind === 'rod') points.push(item.a, item.b)
    else if (item.kind === 'box') points.push(item.min, item.max)
    else points.push(item.at)
  }
  return points
}

/** left, top, width and height of the picture that holds the whole loop, in metres. */
export function sceneBox({ body, camera, wall }: CharacterScene): [number, number, number, number] {
  const { to } = projector(camera)
  const xs = wall === undefined ? [] : [wall - 0.05]
  const ys = [0.12]
  for (let step = 0; step < 24; step += 1) {
    for (const p of extent(body(step / 24)).map(to)) {
      xs.push(p.x - 0.16, p.x + 0.16)
      ys.push(p.y - 0.16, p.y + 0.1)
    }
  }
  const [x, y] = [Math.min(...xs), Math.min(...ys)]
  return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]
}
