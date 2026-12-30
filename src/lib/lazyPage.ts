import { createElement, lazy, type ComponentType } from 'react'

/** A page that loads on demand, or before the first render with `preload`, and then never suspends. */
export function lazyPage(load: () => Promise<ComponentType>) {
  let ready: ComponentType | undefined
  const Later = lazy(async () => ({ default: await load() }))

  function Page() {
    return createElement(ready ?? Later)
  }

  return Object.assign(Page, {
    preload: async () => {
      ready = await load()
    },
  })
}
