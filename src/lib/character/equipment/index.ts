// Finds who draws the equipment of an animation. Each area lives in its own file: add drawing there.
import type { ExerciseAnimation, ExerciseProp } from '@/lib/exerciseAnimation'
import { furniture } from './furniture'
import { lines } from './lines'
import { machines } from './machines'
import type { AllProps, Drawn, Equipment, Figure, Load, View } from './types'
import { weights } from './weights'

// Typed in full, so a kind of equipment without an owner does not compile.
const props: AllProps = {
  ...weights.props,
  ...furniture.props,
  ...lines.props,
  ...machines.props,
}
const loads: { [K in Load]: Drawn<K> } = weights.loads

type Piece = {
  name: string
  /** Missing when the character cannot show it. */
  draw?: (figure: Figure) => Equipment
}

/** Everything the mannequin of `animation` holds or uses. */
export function pieces(animation: ExerciseAnimation, view: View): Piece[] {
  const piece = <Item>(name: string, item: Item, drawn: Drawn<Item>): Piece => {
    const missing = drawn.lacks?.(item, animation)
    const draw = drawn[view]
    if (missing) return { name: `${name} (${missing})` }
    return draw ? { name, draw: (figure) => draw(item, figure) } : { name: `${name} (${view})` }
  }
  const { load, band } = animation
  const hasBar = animation.barInHands || animation.keys.some((key) => key.bar)
  return [
    ...(hasBar ? [piece('barbell', 'bar', lines.bar)] : []),
    ...(load ? [piece(load, load, loads[load] as Drawn<Load>)] : []),
    ...(band ? [piece('body band', band, lines.band)] : []),
    ...(animation.props ?? []).map((prop) =>
      piece(prop.kind, prop, props[prop.kind] as Drawn<ExerciseProp>),
    ),
  ]
}

/** The equipment of a converted figure. */
export function equip(figure: Figure, view: View): Equipment {
  const all: Equipment = { gear: [] }
  for (const { name, draw } of pieces(figure.animation, view)) {
    const { gear, ...held } = draw?.(figure) ?? {}
    Object.assign(all, held)
    all.gear?.push(...(gear ?? []).map((item) => ({ name, ...item })))
  }
  return all
}
