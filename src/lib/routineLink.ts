import { exerciseCatalogById } from '@/data/exercises'
import { formatKinds } from './blockHelpers'
import type { Block, Exercise, Target } from './blockModel'
import { isBlock } from './blockValidation'
import { pathOfAddress } from './publicAddress'
import { routineFormError, sanitizeBlock } from './routineForm'
import { createId, type Routine } from './routines'
import { upgradeSharedBlocks } from './upgrade/upgradeLink'
import { isRecord } from './validators'

/**
 * A routine inside a link: `/shared#r=<code>`. Browsers never send the part after `#`, so no
 * server sees it. The code is a version digit and the compressed routine (`docs/start-flow.md`).
 * Format 2 holds the blocks of the model with `docs/workout-model.md`, "The routine", leaving out ids and
 * every value that is the default; format 1, from before it, is read through the conversion.
 */
const FORMAT = '2'
const LEGACY_FORMAT = '1'
const MAX_CODE_LENGTH = 16_000
/** A short code can unpack into gigabytes, so unpacking stops here. */
const MAX_BYTES = 64_000

export type SharedRoutine = Pick<Routine, 'name' | 'description' | 'blocks'>

export type ReadRoutine =
  | { kind: 'routine'; routine: SharedRoutine }
  | { kind: 'damaged' }
  /** It uses a block, an exercise or a format that this version of the app does not have. */
  | { kind: 'unsupported' }

async function pipe(
  bytes: Uint8Array<ArrayBuffer>,
  { readable, writable }: CompressionStream | DecompressionStream,
  maxBytes: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const writer = writable.getWriter()
  // A failure also reaches the reader, which reports it.
  writer.write(bytes).catch(() => {})
  writer.close().catch(() => {})

  const reader: ReadableStreamDefaultReader<Uint8Array> = readable.getReader()
  const chunks: Uint8Array[] = []
  let length = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) {
      break
    }
    length += value.length
    if (length > maxBytes) {
      reader.cancel().catch(() => {})
      throw new Error('Too long')
    }
    chunks.push(value)
  }

  const result = new Uint8Array(length)
  let offset = 0
  for (const chunk of chunks) {
    result.set(chunk, offset)
    offset += chunk.length
  }
  return result
}

function toBase64Url(bytes: Uint8Array): string {
  const binary = Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

function fromBase64Url(text: string): Uint8Array<ArrayBuffer> {
  const binary = atob(text.replaceAll('-', '+').replaceAll('_', '/'))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

/** Whether any target or warm-up set has a weight, which a link leaves out unless asked. */
export function hasWeights(blocks: Block[]): boolean {
  return blocks.some((block) =>
    block.exercises.some(
      (exercise) =>
        exercise.targets.some((target) => target.weightKg !== null) ||
        exercise.warmup.some((set) => set.weightKg !== null),
    ),
  )
}

function compactTarget(target: Target, includeWeights: boolean): Record<string, unknown> {
  return {
    metric: target.metric,
    value: target.value,
    ...(includeWeights && target.weightKg !== null ? { weightKg: target.weightKg } : {}),
    ...(target.rpe !== null ? { rpe: target.rpe } : {}),
  }
}

function compactExercise(exercise: Exercise, includeWeights: boolean): Record<string, unknown> {
  const { ref } = exercise
  return {
    ref: ref.source === 'catalog' && ref.name === null ? { ...ref, name: undefined } : ref,
    ...(exercise.sides !== 'together' ? { sides: exercise.sides } : {}),
    ...(exercise.note !== '' ? { note: exercise.note } : {}),
    ...(exercise.warmup.length > 0
      ? {
          warmup: exercise.warmup.map((set) => ({
            value: set.value,
            ...(includeWeights && set.weightKg !== null ? { weightKg: set.weightKg } : {}),
          })),
        }
      : {}),
    targets: exercise.targets.map((target) => compactTarget(target, includeWeights)),
    ...(exercise.workSeconds !== null ? { workSeconds: exercise.workSeconds } : {}),
  }
}

function compactBlock(block: Block, includeWeights: boolean): Record<string, unknown> {
  const { format, repeat } = block
  return {
    exercises: block.exercises.map((exercise) => compactExercise(exercise, includeWeights)),
    format:
      (format.kind === 'timed' && format.restBetweenRounds === null) ||
      (format.kind === 'forTime' && format.capSeconds === null)
        ? { ...format, restBetweenRounds: undefined, capSeconds: undefined }
        : format,
    ...(repeat.times !== 1 || repeat.restSeconds !== 0 ? { repeat } : {}),
    ...(block.readySeconds !== null ? { readySeconds: block.readySeconds } : {}),
  }
}

/** The routine as the code of a link, or null when it is too long for one. */
export async function encodeRoutine(
  { name, description, blocks }: SharedRoutine,
  { includeWeights }: { includeWeights: boolean },
): Promise<string | null> {
  const json = JSON.stringify({
    name,
    description,
    blocks: blocks.map((block) => compactBlock(block, includeWeights)),
  })
  const bytes = new Uint8Array(new TextEncoder().encode(json))
  if (bytes.length > MAX_BYTES) {
    return null
  }

  const packed = await pipe(bytes, new CompressionStream('deflate-raw'), Infinity)
  const code = FORMAT + toBase64Url(packed)
  return code.length > MAX_CODE_LENGTH ? null : code
}

const withWeight = (value: unknown): unknown =>
  isRecord(value) ? { ...value, weightKg: value.weightKg ?? null } : value

const completeRef = (value: unknown): unknown =>
  isRecord(value) && value.source === 'catalog' ? { ...value, name: value.name ?? null } : value

const completeTarget = (value: unknown): unknown =>
  isRecord(value) ? { ...(withWeight(value) as object), rpe: value.rpe ?? null } : value

function completeExercise(value: unknown): unknown {
  if (!isRecord(value)) {
    return value
  }

  return {
    ...value,
    id: createId(),
    ref: completeRef(value.ref),
    sides: value.sides ?? 'together',
    note: value.note ?? '',
    warmup: Array.isArray(value.warmup) ? (value.warmup as unknown[]).map(withWeight) : [],
    targets: Array.isArray(value.targets) ? value.targets.map(completeTarget) : value.targets,
    workSeconds: value.workSeconds ?? null,
  }
}

function completeFormat(value: unknown): unknown {
  if (!isRecord(value)) {
    return value
  }

  switch (value.kind) {
    case 'timed':
      return { ...value, restBetweenRounds: value.restBetweenRounds ?? null }
    case 'forTime':
      return { ...value, capSeconds: value.capSeconds ?? null }
    default:
      return value
  }
}

/** Puts back what the link leaves out: ids, always new, and every default value. */
function completeBlock(value: unknown): unknown {
  if (!isRecord(value)) {
    return value
  }

  return {
    ...value,
    id: createId(),
    exercises: Array.isArray(value.exercises)
      ? (value.exercises as unknown[]).map(completeExercise)
      : value.exercises,
    format: completeFormat(value.format),
    repeat: value.repeat ?? { times: 1, restSeconds: 0 },
    readySeconds: value.readySeconds ?? null,
  }
}

/** Whether a block names a format this version of the app does not have. */
function hasUnknownFormat(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.format)) {
    return false
  }

  const { kind } = value.format
  return typeof kind === 'string' && !formatKinds.some((known) => known === kind)
}

/** Reads the code of a link. Anyone can write one, so it is held to the rules of the editor. */
export async function decodeRoutine(code: string): Promise<ReadRoutine> {
  if (code.length > MAX_CODE_LENGTH) {
    return { kind: 'damaged' }
  }

  const format = code.slice(0, 1)
  if (format !== FORMAT && format !== LEGACY_FORMAT) {
    return { kind: /^\d/.test(code) ? 'unsupported' : 'damaged' }
  }

  let value: unknown
  try {
    const packed = fromBase64Url(code.slice(1))
    const bytes = await pipe(packed, new DecompressionStream('deflate-raw'), MAX_BYTES)
    value = JSON.parse(new TextDecoder().decode(bytes))
  } catch {
    return { kind: 'damaged' }
  }

  if (
    !isRecord(value) ||
    typeof value.name !== 'string' ||
    typeof value.description !== 'string' ||
    !Array.isArray(value.blocks)
  ) {
    return { kind: 'damaged' }
  }

  let blocks: unknown[]
  if (format === LEGACY_FORMAT) {
    const upgraded = upgradeSharedBlocks(value.blocks as unknown[])
    if (!upgraded) {
      return { kind: 'damaged' }
    }
    blocks = upgraded
  } else {
    blocks = value.blocks.map(completeBlock)
    if (blocks.some(hasUnknownFormat)) {
      return { kind: 'unsupported' }
    }
  }

  if (!blocks.every(isBlock)) {
    return { kind: 'damaged' }
  }
  if (
    blocks
      .flatMap((block) => block.exercises)
      .some(({ ref }) => ref.source === 'catalog' && !exerciseCatalogById.has(ref.catalogId))
  ) {
    return { kind: 'unsupported' }
  }

  const name = value.name.trim()
  // The language only matters for catalog names, and every exercise is known by now.
  if (routineFormError({ name, blocks }, 'en')) {
    return { kind: 'damaged' }
  }

  return {
    kind: 'routine',
    routine: { name, description: value.description.trim(), blocks: blocks.map(sanitizeBlock) },
  }
}

/** The path of the page that opens a code. */
export function sharedRoutinePath(code: string): string {
  return `/shared#r=${code}`
}

/** The code in the hash of the address, or null. */
export function codeFromHash(hash: string): string | null {
  return /^#r=([\w-]+)/.exec(hash)?.[1] ?? null
}

/**
 * Where a pasted link leads inside the app, or null when it is not one of ours. It may come with
 * the rest of a message. Links to library routines work too, in any language.
 */
export function pathFromLink(text: string): string | null {
  const code = /\/shared#r=([\w-]+)/.exec(text)?.[1]
  if (code) {
    return sharedRoutinePath(code)
  }

  const address = /\/(?:es|eu)\/[\w-]+\/[\w-]+/.exec(text)?.[0]
  const libraryId = /(?<!\/plans)\/library\/([\w-]+)/.exec(
    address ? pathOfAddress(address) : text,
  )?.[1]
  return libraryId ? `/library/${libraryId}` : null
}
