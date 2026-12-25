// Looks for faults over a whole loop. Pure: a scene goes in, a list of findings comes out.
import { MANNEQUIN } from '@/lib/exerciseAnimation'
import {
  add,
  BALL,
  cross,
  dot,
  lerp,
  PAINT,
  sub,
  unit,
  type Body,
  type Frame,
  type Gear,
  type Limb,
  type Side,
  type V3,
} from '../body'
import type { CharacterScene } from '../scene'
import {
  bottom,
  contactOf,
  gearBottom,
  gearOf,
  overlap,
  partsOf,
  sinks,
  toGear,
  type Capsule,
  type Parts,
} from './shapes'
import type { Finding, Part, Rule, SceneChecks } from './types'

/** Smaller faults are not visible. In cm, and in degrees for the bends. */
export const LIMITS = {
  /** A planted point moves. */
  slide: 1.5,
  /** Between a planted point and its support, or a hand and what it holds. */
  gap: 2.5,
  floor: 1.5,
  /** Clothes and flesh give way this much. */
  through: 3,
  /** A hand travels along a bar. */
  along: 3,
  /** Movement of a joint from one frame to the next, at the app's 24 frames per second. */
  step: 12,
  /** Change of that movement between two frames: an elbow that flips sides shows here. */
  change: 6,
  /** An elbow or knee against the ends of its own limb: how fast it may swing round. */
  flip: 9,
  elbow: 150,
  knee: 155,
  /** Between the pelvis and the chest. */
  twist: 60,
  bone: 0.5,
  /** Converted bones: the width that the conversion adds makes them a little longer. */
  convertedBone: 3,
} as const

const SIDES = ['L', 'R'] as const
const MIN_SAMPLES = 48

type Fault = Pick<Finding, 'rule' | 'part' | 'what' | 'amount' | 'unit'>
type Moment = { t: number; body: Body; parts: Parts; gear: Map<string, Gear[]> }

const within = (t: number, { from = 0, to = 1 }: { from?: number; to?: number }) =>
  from <= to ? t >= from && t <= to : t >= from || t <= to
const length = (a: V3, b: V3) => Math.hypot(...sub(a, b))
const cm = (metres: number) => metres * 100
const deepest = (one: Capsule[], other: Capsule[]) =>
  Math.max(...one.flatMap((a) => other.map((b) => overlap(a, b))))
const sinksInto = (solids: Capsule[], gear: Gear[]) =>
  Math.max(...solids.flatMap((solid) => gear.map((item) => sinks(solid, item))))
const LIMBS = ['upper', 'fore', 'hand', 'thigh', 'shin', 'shoe'] as const
const PARTS: Part[] = [
  'torso',
  'head',
  ...SIDES.flatMap((k) => LIMBS.map((limb) => `${limb}${k}` as const)),
]

/** Pairs of body parts that are not joined to each other. */
function* bodyPairs(parts: Parts): Generator<[Part, Part, Capsule[], Capsule[]]> {
  const { outer } = parts
  for (const k of SIDES) {
    yield [`upper${k}`, 'torso', outer[`upper${k}`], parts.torso]
    // The thigh folds against the belly, so only the chest counts.
    yield [`thigh${k}`, 'torso', outer[`thigh${k}`], parts.chest]
    for (const limb of ['fore', 'hand', 'shin', 'shoe'] as const) {
      yield [`${limb}${k}`, 'torso', parts[`${limb}${k}`], parts.torso]
    }
    for (const limb of LIMBS) yield [`${limb}${k}`, 'head', parts[`${limb}${k}`], parts.head]
    for (const arm of ['upper', 'fore', 'hand'] as const) {
      for (const side of SIDES) {
        for (const leg of ['thigh', 'shin', 'shoe'] as const) {
          yield [`${arm}${k}`, `${leg}${side}`, parts[`${arm}${k}`], parts[`${leg}${side}`]]
        }
      }
    }
  }
  for (const group of [
    ['upper', 'fore', 'hand'],
    ['thigh', 'shin', 'shoe'],
  ] as const) {
    for (const left of group) {
      for (const right of group) {
        // The shorts of both legs are one piece of cloth.
        const bare = left === 'thigh' && right === 'thigh'
        yield [
          `${left}L`,
          `${right}R`,
          bare ? outer.thighL : parts[`${left}L`],
          bare ? outer.thighR : parts[`${right}R`],
        ]
      }
    }
  }
}

/** Limbs through the body and through equipment. */
function throughFaults({ t, body, parts, gear }: Moment, checks: SceneChecks): Fault[] {
  const holds = checks.holds.filter((hold) => within(t, hold))
  const faults: Fault[] = []
  const report = (a: Part, b: string, depth: number) => {
    const allowed = checks.touching?.find(
      ({ parts: [one, other] }) => (one === a && other === b) || (one === b && other === a),
    )
    if (cm(depth) > (allowed?.upTo ?? LIMITS.through)) {
      faults.push({
        rule: 'through',
        part: `${a}-${b}`,
        what: `${a} goes into ${b}`,
        amount: cm(depth),
        unit: 'cm',
      })
    }
  }
  const [left, right] = SIDES.map((k) => holds.filter((h) => h.hand === k).map((h) => h.what))
  const together = left?.some((what) => right?.includes(what))
  for (const [a, b, one, other] of bodyPairs(parts)) {
    // Two hands on the same thing touch each other.
    if (!(together && a === 'handL' && b === 'handR')) report(a, b, deepest(one, other))
  }
  for (const [name, items] of gear) {
    const holders = holds.filter(({ what }) => what === name).map(({ hand }) => hand)
    // The bell hangs from the hand it was made for.
    if (name === 'bell' && body.bell) {
      const { bell } = body
      holders.push(length(body.arms.L.end, bell) < length(body.arms.R.end, bell) ? 'L' : 'R')
    }
    for (const part of PARTS) {
      if (holders.some((k) => part === `hand${k}` || part === `fore${k}`)) continue
      report(part, name, sinksInto(parts[part], items))
    }
  }
  return faults
}

function groundFaults({ body, parts, gear }: Moment, wall: number | undefined): Fault[] {
  const faults: Fault[] = []
  const report = (rule: 'floor' | 'wall', part: string, depth: number) => {
    if (cm(depth) > LIMITS.floor) {
      faults.push({
        rule,
        part,
        what: `${part} goes through the ${rule}`,
        amount: cm(depth),
        unit: 'cm',
      })
    }
  }
  for (const part of PARTS) {
    const solids = parts[part]
    if (!part.startsWith('shoe')) report('floor', part, -Math.min(...solids.map(bottom)))
    if (wall !== undefined) {
      const reach = Math.min(...solids.flatMap(({ a, b, ra, rb }) => [a[0] - ra, b[0] - rb]))
      report('wall', part, wall - reach)
    }
  }
  for (const k of SIDES) {
    const lowest = Math.min(...body.legs[k].shoe.map((p) => p[2])) - PAINT.shoeEdge / 2
    report('floor', `shoe${k}`, -lowest)
  }
  for (const [name, items] of gear) report('floor', name, -Math.min(...items.map(gearBottom)))
  if (wall !== undefined && body.ball) report('wall', 'ball', wall - body.ball[0] + BALL)
  return faults
}

const turned = (value: number) => (Math.acos(Math.max(-1, Math.min(1, value))) * 180) / Math.PI

/** `v` after the shortest turn that takes the direction `from` to `to`. */
function carried(v: V3, from: V3, to: V3): V3 {
  const axis = cross(from, to)
  const c = dot(from, to)
  if (c < -0.9999) return v
  const k = dot(axis, v) / (1 + c)
  const turnedV = cross(axis, v)
  return [0, 1, 2].map(
    (i) => (v[i] as number) * c + (turnedV[i] as number) + (axis[i] as number) * k,
  ) as V3
}

/** Which way a joint points, away from the line between the ends of its limb. */
function pointing({ root, mid, end }: Limb): { way: V3; out: number } {
  const along = unit(sub(end, root))
  const arm = sub(mid, root)
  const off = add(arm, along, -dot(arm, along))
  return { way: unit(off), out: Math.hypot(...off) }
}

export function bendFaults({ body }: Pick<Moment, 'body'>): Fault[] {
  const faults: Fault[] = []
  const report = (part: string, what: string, amount: number) =>
    faults.push({ rule: 'bend', part, what, amount, unit: '°' })
  const minus = (v: V3): V3 => [-v[0], -v[1], -v[2]]
  const joint = (name: string, limb: Limb, frame: Frame, front: 1 | -1, most: number) => {
    const flexed = turned(dot(unit(sub(limb.mid, limb.root)), unit(sub(limb.end, limb.mid))))
    if (flexed > most) report(name, `${name} folds past ${most}°`, flexed - most)
    const { way, out } = pointing(limb)
    const upper = unit(sub(limb.mid, limb.root))
    const lifted = turned(dot(upper, minus(frame.u)))
    // Overhead an arm turns freely, and a straight limb has no direction.
    if (out < 0.03 || (front < 0 && lifted > 100)) return
    const ahead = carried(frame.f, minus(frame.u), upper)
    const off = turned(front * dot(way, ahead))
    if (off > 120) report(name, `${name} bends backwards`, off - 120)
  }
  for (const k of SIDES) {
    joint(`knee${k}`, body.legs[k], body.pelvis, 1, LIMITS.knee)
    joint(`elbow${k}`, body.arms[k], body.chest, -1, LIMITS.elbow)
  }
  const twist = turned(dot(carried(body.pelvis.f, body.pelvis.u, body.chest.u), body.chest.f))
  if (twist > LIMITS.twist)
    report('spine', `spine turns past ${LIMITS.twist}°`, twist - LIMITS.twist)
  return faults
}

/** The front view flattens the limbs, so its bones have no fixed length. */
function boneFaults({ body }: Moment, { source }: CharacterScene): Fault[] {
  if (source?.view === 'front') return []
  const limit = source ? LIMITS.convertedBone : LIMITS.bone
  const { upperArm, forearm, thigh, shin } = MANNEQUIN
  return SIDES.flatMap((k) => {
    const { arms, legs } = body
    const bones: [Part, V3, V3, number][] = [
      [`upper${k}`, arms[k].root, arms[k].mid, upperArm],
      [`fore${k}`, arms[k].mid, arms[k].end, forearm],
      [`thigh${k}`, legs[k].root, legs[k].mid, thigh],
      [`shin${k}`, legs[k].mid, legs[k].end, shin],
    ]
    return bones.flatMap(([part, a, b, right]): Fault[] => {
      const amount = cm(length(a, b) - right)
      const what = amount > 0 ? `${part} stretches` : `${part} shrinks`
      return Math.abs(amount) > limit
        ? [{ rule: 'bone', part, what, amount: Math.abs(amount), unit: 'cm' }]
        : []
    })
  })
}

type AtMoment = (moment: Moment, index: number) => Fault[]

function plantedFaults(moments: Moment[], checks: SceneChecks): AtMoment {
  const spots = checks.planted.map((contact) => {
    const during = moments.filter(({ t }) => within(t, contact))
    const places = during.map(({ body, parts }) => contactOf(body, parts, contact.point).at)
    const spot = places.reduce<V3>((sum, p) => add(sum, p, 1 / places.length), [0, 0, 0])
    return { ...contact, spot }
  })
  return ({ t, body, parts, gear }) =>
    spots.flatMap((contact): Fault[] => {
      if (!within(t, contact)) return []
      const { point, on, spot } = contact
      const { at, solids } = contactOf(body, parts, point)
      const [dx, dy, dz] = sub(at, spot)
      const faults: Fault[] = []
      const report = (what: string, metres: number, limit: number) => {
        if (cm(metres) > limit) {
          faults.push({ rule: 'planted', part: point, what, amount: cm(metres), unit: 'cm' })
        }
      }
      const other = PARTS.find((part) => part === on)
      if (other) {
        // A body part may move, and what lies on it moves along.
        report(`${point} does not reach ${on}`, -deepest(solids, parts[other]), LIMITS.gap)
        return faults
      }
      report(`${point} slides`, Math.hypot(dx, dy), LIMITS.slide)
      report(`${point} lifts or sinks`, Math.abs(dz), LIMITS.slide)
      const support = on ? gear.get(on) : []
      if (!support) report(`${point} stands on ${on}, which is not there`, 1, 0)
      else if (on) report(`${point} does not reach ${on}`, -sinksInto(solids, support), LIMITS.gap)
      else {
        // The whole of a planted foot is down, not just its lowest end.
        const highest = point.startsWith('foot')
          ? Math.max(...solids.flatMap(({ a, b, ra, rb }) => [a[2] - ra, b[2] - rb]))
          : Math.min(...solids.map(bottom))
        report(`${point} is above the floor`, highest, LIMITS.gap)
      }
      return faults
    })
}

function holdFaults(moments: Moment[], checks: SceneChecks): AtMoment {
  /** Where along a bar the hand is, from each of its ends. */
  const along = ({ body }: Moment, k: Side, items: Gear[]): [number, number] | undefined => {
    const hand = lerp(body.arms[k].end, body.arms[k].tip, 0.3)
    const rods = items.filter((item) => item.kind === 'rod' && length(item.a, item.b) > 0.01)
    const [bar] = rods.sort((a, b) => toGear(hand, a) - toGear(hand, b))
    if (bar?.kind !== 'rod') return undefined
    const way = unit(sub(bar.b, bar.a))
    return [dot(sub(hand, bar.a), way), dot(sub(bar.b, hand), way)]
  }
  const grips = checks.holds.map((hold) => {
    const first = moments.find((moment) => within(moment.t, hold) && moment.gear.has(hold.what))
    return { ...hold, start: first && along(first, hold.hand, first.gear.get(hold.what) ?? []) }
  })
  return (moment) =>
    grips.flatMap((hold): Fault[] => {
      if (!within(moment.t, hold)) return []
      const { hand, what, start, slides } = hold
      const part = `hand${hand}`
      const items = moment.gear.get(what)
      const fault = (text: string, metres: number): Fault => ({
        rule: 'hold',
        part: `${part}-${what}`,
        what: `${part} ${text}`,
        amount: cm(metres),
        unit: 'cm',
      })
      if (!items) return [fault(`holds ${what}, which is not there`, 1)]
      const faults: Fault[] = []
      const deep = sinksInto(moment.parts[`hand${hand}`], items)
      if (cm(-deep) > LIMITS.gap) faults.push(fault(`leaves ${what}`, -deep))
      // The middle of the hand stays outside a ball.
      if (what === 'ball' && cm(deep) > cm(PAINT.hand[0]) + LIMITS.through) {
        faults.push(fault(`sinks into ${what}`, deep - PAINT.hand[0]))
      }
      const now = start && !slides ? along(moment, hand, items) : undefined
      if (start && now) {
        const slid = Math.min(Math.abs(now[0] - start[0]), Math.abs(now[1] - start[1]))
        if (cm(slid) > LIMITS.along) faults.push(fault(`slides along ${what}`, slid))
      }
      return faults
    })
}

/** Elbows and knees that swing round their own limb too fast, however fast the body moves. */
function flipFaults(moments: Moment[], perFrame: number): AtMoment {
  return ({ body }, index) => {
    const before = (moments[(index || moments.length) - 1] as Moment).body
    const swing = (now: Limb, then: Limb) => {
      const [a, b] = [pointing(now), pointing(then)]
      const [from, to] = [unit(sub(then.end, then.root)), unit(sub(now.end, now.root))]
      return Math.min(a.out, b.out) * length(a.way, carried(b.way, from, to))
    }
    return SIDES.flatMap((k) =>
      (
        [
          [`elbow${k}`, swing(body.arms[k], before.arms[k])],
          [`knee${k}`, swing(body.legs[k], before.legs[k])],
        ] as const
      ).flatMap(([part, metres]): Fault[] => {
        const amount = cm(metres) / perFrame
        const what = `${part} flips to another side`
        return amount > LIMITS.flip ? [{ rule: 'jump', part, what, amount, unit: 'cm' }] : []
      }),
    )
  }
}

function jumpFaults(moments: Moment[], perFrame: number, quick: number | undefined): AtMoment {
  const joints = ({ body }: Moment): [string, V3 | undefined][] => [
    ['hip', body.hip],
    ['neck', body.neck],
    ['head', body.head],
    ['ball', body.ball],
    ['bell', body.bell],
    ...SIDES.flatMap((k): [string, V3][] => [
      [`elbow${k}`, body.arms[k].mid],
      [`hand${k}`, body.arms[k].end],
      [`knee${k}`, body.legs[k].mid],
      [`foot${k}`, body.legs[k].end],
      [`toe${k}`, body.legs[k].shoe[2] as V3],
    ]),
  ]
  const all = moments.map(joints)
  const at = (i: number) => all[(i + all.length) % all.length] ?? []
  const most = quick ?? LIMITS.step
  // A quicker exercise also turns round quicker.
  const mostChange = (LIMITS.change * most) / LIMITS.step
  return (_, index) =>
    at(index).flatMap(([part, now], i): Fault[] => {
      const [before, after] = [at(index - 1)[i]?.[1], at(index + 1)[i]?.[1]]
      if (!now || !before || !after) return []
      const step = cm(length(now, before)) / perFrame
      const change = cm(Math.hypot(...add(sub(after, now), sub(now, before), -1))) / perFrame ** 2
      const faults: Fault[] = []
      if (step > most) {
        faults.push({ rule: 'jump', part, what: `${part} jumps`, amount: step, unit: 'cm' })
      }
      if (change > mostChange) {
        const what = `${part} changes speed at once`
        faults.push({ rule: 'jump', part, what, amount: change, unit: 'cm' })
      }
      return faults
    })
}

const isWhole = ({ hip, waist, neck, head, arms, legs }: Moment['body']) =>
  [
    ...[hip, waist, neck, head],
    ...[arms.L, arms.R].flatMap(({ root, mid, end, tip }) => [root, mid, end, tip]),
    ...[legs.L, legs.R].flatMap(({ root, mid, end, shoe }) => [root, mid, end, ...shoe]),
  ].every((point) => point.every(Number.isFinite))

/**
 * Every fault of a scene over its loop of `frames` frames, worst moment of each stretch. Findings the
 * scene accepts carry the reason.
 */
export function checkScene(scene: CharacterScene, frames: number, checks: SceneChecks): Finding[] {
  // Always whole frames, so that jumps are the ones people see, but never fewer than 48 moments.
  const finer = Math.ceil(MIN_SAMPLES / frames)
  const count = frames * finer
  const moments = Array.from({ length: count }, (_, i): Moment => {
    const body = scene.body(i / count)
    return { t: i / count, body, parts: partsOf(body), gear: gearOf(body) }
  })
  // Comparisons with NaN are never true, so no other rule would notice a figure that is not there.
  const lost = moments.find(({ body }) => !isWhole(body))
  if (lost) {
    const { t } = lost
    const what = 'the figure has places that are not numbers'
    return [{ rule: 'bone', part: 'figure', what, amount: 0, unit: 'cm', t, from: t, to: t }]
  }
  const rules: AtMoment[] = [
    plantedFaults(moments, checks),
    (moment) => groundFaults(moment, scene.wall),
    (moment) => throughFaults(moment, checks),
    holdFaults(moments, checks),
    jumpFaults(moments, 1 / finer, checks.quick),
    flipFaults(moments, 1 / finer),
    bendFaults,
    (moment) => boneFaults(moment, scene),
  ]
  const findings: Finding[] = []
  const open = new Map<string, { finding: Finding; last: number }>()
  moments.forEach((moment, index) => {
    const { t } = moment
    for (const fault of rules.flatMap((rule) => rule(moment, index))) {
      const known = open.get(fault.what)
      if (known && index - known.last <= 2 * finer) {
        const { finding } = known
        known.last = index
        finding.to = t
        if (fault.amount > finding.amount) Object.assign(finding, { amount: fault.amount, t })
      } else {
        const finding: Finding = { ...fault, t, from: t, to: t }
        findings.push(finding)
        open.set(fault.what, { finding, last: index })
      }
    }
  })
  for (const finding of findings) {
    const { rule, part, amount } = finding
    const reason = checks.accepted?.find(
      (item) => item.rule === rule && item.parts.includes(part) && amount <= item.upTo,
    )
    if (reason) Object.assign(finding, { accepted: reason.why, todo: reason.todo })
  }
  return findings
}

/** Accepted findings that the scene no longer has, so that old excuses do not hide new faults. */
export const unusedReasons = (findings: Finding[], { accepted = [] }: SceneChecks): string[] =>
  accepted.flatMap(({ rule, parts }) =>
    parts
      .filter((part) => !findings.some((f) => f.rule === rule && f.part === part && f.accepted))
      .map((part) => `${rule}: ${part}`),
  )

export function describeFinding(finding: Finding): string {
  const { rule, what, t, from, to, amount, unit, accepted, todo } = finding
  const time = (value: number) => value.toFixed(2)
  const when = from === to ? time(t) : `${time(t)} (${time(from)} to ${time(to)})`
  const note = accepted ? ` [${todo ? 'to do' : 'accepted'}: ${accepted}]` : ''
  return `${rule}: ${what}, ${amount.toFixed(1)}${unit === 'cm' ? ' cm' : unit} at ${when}${note}`
}
export type { Finding, Rule, SceneChecks }
