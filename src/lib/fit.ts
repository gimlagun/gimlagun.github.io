/**
 * Minimal FIT encoder: enough of the binary format to write workout files.
 *
 * A FIT file is a 14-byte header, a stream of definition/data records and a
 * trailing CRC. Everything here is little endian, which is what Garmin devices
 * and Garmin Connect expect.
 */

export const fitBaseType = {
  enum: 0x00,
  uint8: 0x02,
  uint16: 0x84,
  uint32: 0x86,
  uint32z: 0x8c,
  string: 0x07,
} as const

/** Sentinel values FIT uses for "field not set". */
export const fitInvalid = {
  enum: 0xff,
  uint8: 0xff,
  uint16: 0xffff,
  uint32: 0xffffffff,
} as const

export type FitField = {
  /** Field definition number from the FIT profile. */
  num: number
  size: number
  baseType: number
}

export type FitValue = number | string

const HEADER_SIZE = 14
const PROTOCOL_VERSION = 0x20
const PROFILE_VERSION = 2100

/** FIT timestamps count seconds since 1989-12-31T00:00:00Z, not the Unix epoch. */
const FIT_EPOCH_OFFSET_SECONDS = 631065600

export function fitTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000) - FIT_EPOCH_OFFSET_SECONDS
}

const CRC_TABLE = [
  0x0000, 0xcc01, 0xd801, 0x1400, 0xf001, 0x3c00, 0x2800, 0xe401, 0xa001, 0x6c00, 0x7800, 0xb401,
  0x5000, 0x9c01, 0x8801, 0x4400,
]

/** The CRC-16 Garmin uses for both the header and the whole file. */
export function fitCrc16(bytes: ArrayLike<number>, initial = 0): number {
  let crc = initial

  for (let index = 0; index < bytes.length; index += 1) {
    const byte = bytes[index] ?? 0
    let temp = CRC_TABLE[crc & 0xf] ?? 0
    crc = (crc >> 4) & 0x0fff
    crc = crc ^ temp ^ (CRC_TABLE[byte & 0xf] ?? 0)
    temp = CRC_TABLE[crc & 0xf] ?? 0
    crc = (crc >> 4) & 0x0fff
    crc = crc ^ temp ^ (CRC_TABLE[(byte >> 4) & 0xf] ?? 0)
  }

  return crc
}

const textEncoder = new TextEncoder()

/** FIT strings are NUL padded to the field size, cut on a character boundary. */
function encodeString(value: string, size: number): number[] {
  const encoded = textEncoder.encode(value)
  let end = Math.min(encoded.length, size)

  // Do not split a multi-byte character when truncating.
  while (end > 0 && end < encoded.length && ((encoded[end] ?? 0) & 0xc0) === 0x80) {
    end -= 1
  }

  const bytes = new Array<number>(size).fill(0)
  for (let index = 0; index < end; index += 1) {
    bytes[index] = encoded[index] ?? 0
  }
  return bytes
}

/**
 * Writes FIT records into a byte stream.
 *
 * `define` emits a definition message and returns the local message type to
 * pass to `write`; every data message must match its definition's fields.
 */
export class FitEncoder {
  private data: number[] = []
  private definitions = new Map<number, FitField[]>()
  private nextLocal = 0

  define(globalNum: number, fields: FitField[]): number {
    if (this.nextLocal > 15) {
      throw new Error('FIT files support at most 16 local message types')
    }

    const local = this.nextLocal
    this.nextLocal += 1
    this.definitions.set(local, fields)

    this.data.push(0x40 | local, 0, 0) // definition header, reserved, little endian
    this.pushUint(globalNum, 2)
    this.data.push(fields.length)
    for (const field of fields) {
      this.data.push(field.num, field.size, field.baseType)
    }

    return local
  }

  write(local: number, values: FitValue[]): void {
    const fields = this.definitions.get(local)
    if (!fields) {
      throw new Error(`FIT message ${local} has no definition`)
    }
    if (values.length !== fields.length) {
      throw new Error('FIT message values do not match its definition')
    }

    this.data.push(local)
    fields.forEach((field, index) => {
      const value = values[index]
      if (typeof value === 'string') {
        this.data.push(...encodeString(value, field.size))
      } else {
        this.pushUint(value ?? 0, field.size)
      }
    })
  }

  finish(): Uint8Array {
    const header: number[] = [
      HEADER_SIZE,
      PROTOCOL_VERSION,
      PROFILE_VERSION & 0xff,
      (PROFILE_VERSION >> 8) & 0xff,
    ]
    const dataSize = this.data.length
    for (let index = 0; index < 4; index += 1) {
      header.push(Math.floor(dataSize / 2 ** (8 * index)) % 256)
    }
    header.push(0x2e, 0x46, 0x49, 0x54) // ".FIT"

    const headerCrc = fitCrc16(header)
    const bytes = [...header, headerCrc & 0xff, (headerCrc >> 8) & 0xff, ...this.data]
    const fileCrc = fitCrc16(bytes)
    bytes.push(fileCrc & 0xff, (fileCrc >> 8) & 0xff)

    return Uint8Array.from(bytes)
  }

  private pushUint(value: number, size: number): void {
    for (let index = 0; index < size; index += 1) {
      this.data.push(Math.floor(value / 2 ** (8 * index)) % 256)
    }
  }
}
