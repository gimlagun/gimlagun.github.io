/**
 * The recorded voice of a language no device speaks: one file with every clip, downloaded when
 * the voice is first needed and kept for use offline. One file, so the host never learns which
 * exercises somebody does. See "Voice" in `docs/workout-model.md`.
 */

/** A change to the clips is a new file name: a copy already downloaded is never looked at again. */
const PACK_URL = '/voice/eu-6.pack'

/** Kept apart from the caches of the service worker, which every release replaces. */
export const VOICE_CACHE = 'gimlagun-voice'

/** What the file weighs, to say so before it is downloaded. */
export const VOICE_PACK_MB = 5.5

/** `name` is the exercise name the clip says, to notice a catalog that has changed since. */
export type PackEntry = [offset: number, length: number, name?: string]

export type VoicePack = {
  index: Record<string, PackEntry>
  /** The MP3 file of a clip, or null when there is none. */
  clip: (id: string) => ArrayBuffer | null
}

/** 4 bytes with the length of the index, the index as JSON, and the clips in a row. */
export function parseVoicePack(file: ArrayBuffer): VoicePack {
  const headLength = new DataView(file).getUint32(0, true)
  const head = new TextDecoder().decode(new Uint8Array(file, 4, headLength))
  const index = JSON.parse(head) as Record<string, PackEntry>
  const start = 4 + headLength

  return {
    index,
    clip: (id) => {
      const entry = Object.hasOwn(index, id) ? index[id] : undefined
      return entry ? file.slice(start + entry[0], start + entry[0] + entry[1]) : null
    },
  }
}

export type VoicePackStatus = 'idle' | 'loading' | 'ready' | 'failed'

let status: VoicePackStatus = 'idle'
let loading: Promise<VoicePack | null> | null = null
const listeners = new Set<() => void>()

export const voicePackStatus = (): VoicePackStatus => status

export function subscribeVoicePack(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function setStatus(next: VoicePackStatus): void {
  status = next
  listeners.forEach((listener) => listener())
}

/** The cache is missing outside https and may be refused in private windows: then it is only slower. */
async function openCache(): Promise<Cache | null> {
  try {
    return 'caches' in window ? await caches.open(VOICE_CACHE) : null
  } catch {
    return null
  }
}

async function readPack(): Promise<VoicePack> {
  const cache = await openCache()
  const kept = await cache?.match(PACK_URL)
  if (kept) {
    try {
      return parseVoicePack(await kept.arrayBuffer())
    } catch {
      // A copy that cannot be read is downloaded again.
    }
  }

  const response = await fetch(PACK_URL)
  if (!response.ok) {
    throw new Error(`Server answered ${response.status}`)
  }
  const file = await response.arrayBuffer()
  const pack = parseVoicePack(file)

  try {
    const old = (await cache?.keys()) ?? []
    await Promise.all(old.map((request) => cache?.delete(request)))
    await cache?.put(PACK_URL, new Response(file))
  } catch {
    // No room: it works until the app is closed.
  }
  return pack
}

/** The pack, from this device when it is there. Null when it cannot be had; asking again retries. */
export function loadVoicePack(): Promise<VoicePack | null> {
  if (!loading) {
    setStatus('loading')
    loading = readPack().then(
      (pack) => {
        setStatus('ready')
        return pack
      },
      () => {
        loading = null
        setStatus('failed')
        return null
      },
    )
  }
  return loading
}

/** The pack when it was already asked for: speaking never starts a download by itself. */
export const currentVoicePack = (): Promise<VoicePack | null> => loading ?? Promise.resolve(null)
