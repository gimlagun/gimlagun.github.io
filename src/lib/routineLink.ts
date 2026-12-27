import { exerciseCatalogById } from '@/data/exercises'
import { blockExercises, isBlockKind } from './blocks'
import { routineFormError, sanitizeBlock } from './routineForm'
import { createId, type Routine, type RoutineBlock } from './routines'
import { isRecord, isRoutineBlock } from './validators'

/**
 * A routine inside a link: `/shared#r=<code>`. Browsers never send the part after `#`, so no
 * server sees it. The code is a version digit and the compressed routine (`docs/start-flow.md`).
 */
const FORMAT = '1'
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

/** Whether any exercise or warm-up set has a weight, which a link leaves out unless asked. */
export function hasWeights(blocks: RoutineBlock[]): boolean {
  return blocks.some(
    (block) =>
      blockExercises(block).some((exercise) => exercise.target.weightKg !== null) ||
      (block.kind === 'sets' && block.warmup.some((set) => set.weightKg !== null)),
  )
}

/** The routine as the code of a link, or null when it is too long for one. */
export async function encodeRoutine(
  { name, description, blocks }: SharedRoutine,
  { includeWeights }: { includeWeights: boolean },
): Promise<string | null> {
  const json = JSON.stringify({ name, description, blocks }, (key, value: unknown) =>
    key === 'id' || (key === 'weightKg' && (value === null || !includeWeights)) ? undefined : value,
  )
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

const completeExercise = (value: unknown): unknown =>
  isRecord(value) ? { ...value, id: createId(), target: withWeight(value.target) } : value

/** Puts back what the link leaves out: ids, always new, and missing weights. */
function completeBlock(value: unknown): unknown {
  if (!isRecord(value)) {
    return value
  }

  return {
    ...value,
    id: createId(),
    ...('exercise' in value ? { exercise: completeExercise(value.exercise) } : {}),
    ...(Array.isArray(value.exercises) ? { exercises: value.exercises.map(completeExercise) } : {}),
    ...(Array.isArray(value.warmup) ? { warmup: value.warmup.map(withWeight) } : {}),
  }
}

/** Reads the code of a link. Anyone can write one, so it is held to the rules of the editor. */
export async function decodeRoutine(code: string): Promise<ReadRoutine> {
  if (code.length > MAX_CODE_LENGTH) {
    return { kind: 'damaged' }
  }
  if (!code.startsWith(FORMAT)) {
    return { kind: /^\d/.test(code) ? 'unsupported' : 'damaged' }
  }

  let value: unknown
  try {
    const packed = fromBase64Url(code.slice(FORMAT.length))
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

  const blocks: unknown[] = value.blocks.map(completeBlock)
  if (
    blocks.some(
      (block) => isRecord(block) && typeof block.kind === 'string' && !isBlockKind(block.kind),
    )
  ) {
    return { kind: 'unsupported' }
  }
  if (!blocks.every(isRoutineBlock)) {
    return { kind: 'damaged' }
  }
  if (
    blocks
      .flatMap(blockExercises)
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
 * the rest of a message. Links to library routines work too.
 */
export function pathFromLink(text: string): string | null {
  const code = /\/shared#r=([\w-]+)/.exec(text)?.[1]
  if (code) {
    return sharedRoutinePath(code)
  }

  const libraryId = /\/library\/([\w-]+)/.exec(text)?.[1]
  return libraryId ? `/library/${libraryId}` : null
}
