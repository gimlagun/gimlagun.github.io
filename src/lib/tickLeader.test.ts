import { describe, expect, it } from 'vitest'
import { joinTicking, type LockManagerLike } from './tickLeader'

type Request = {
  options: { signal?: AbortSignal; steal?: boolean }
  callback: () => Promise<void>
  settle: { resolve: (value: unknown) => void; reject: (error: unknown) => void }
}

/** The part of Web Locks the app relies on: one holder, a queue, abort and steal. */
class FakeLocks implements LockManagerLike {
  holder: Request | null = null
  queue: Request[] = []

  request(
    _name: string,
    options: { signal?: AbortSignal; steal?: boolean },
    callback: () => Promise<void>,
  ): Promise<unknown> {
    return new Promise((resolve, reject) => {
      const request: Request = { options, callback, settle: { resolve, reject } }

      options.signal?.addEventListener('abort', () => {
        const index = this.queue.indexOf(request)
        if (index >= 0) {
          this.queue.splice(index, 1)
          reject(new DOMException('aborted', 'AbortError'))
        }
      })

      if (options.steal) {
        const previous = this.holder
        this.holder = null
        previous?.settle.reject(new DOMException('stolen', 'AbortError'))
        this.grant(request)
      } else if (this.holder) {
        this.queue.push(request)
      } else {
        this.grant(request)
      }
    })
  }

  private grant(request: Request) {
    this.holder = request
    void request.callback().then(() => {
      if (this.holder === request) {
        this.holder = null
        request.settle.resolve(undefined)
        const next = this.queue.shift()
        if (next) {
          this.grant(next)
        }
      }
    })
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

function tab(locks: FakeLocks) {
  const log: boolean[] = []
  const seat = joinTicking((leader) => log.push(leader), locks)
  return { seat, log, leader: () => log.at(-1) === true }
}

describe('joinTicking', () => {
  it('lets every tab tick when Web Locks are missing', () => {
    const first = tab(undefined as unknown as FakeLocks)
    expect(first.leader()).toBe(true)
    first.seat.claim()
    first.seat.leave()
  })

  it('lets one tab tick and queues the others', async () => {
    const locks = new FakeLocks()
    const first = tab(locks)
    const second = tab(locks)
    await settle()

    expect(first.leader()).toBe(true)
    expect(second.log).toEqual([])
  })

  it('hands the seat to the next tab when the leader leaves', async () => {
    const locks = new FakeLocks()
    const first = tab(locks)
    const second = tab(locks)
    await settle()

    first.seat.leave()
    await settle()
    expect(first.leader()).toBe(false)
    expect(second.leader()).toBe(true)
  })

  it('lets an attended tab take the seat from a hidden one, which then queues up again', async () => {
    const locks = new FakeLocks()
    const hidden = tab(locks)
    const visible = tab(locks)
    await settle()
    expect(hidden.leader()).toBe(true)

    visible.seat.claim()
    await settle()
    expect(visible.leader()).toBe(true)
    expect(hidden.leader()).toBe(false)

    // The tab that lost is waiting, not gone: it gets the seat when the other leaves.
    visible.seat.leave()
    await settle()
    expect(hidden.leader()).toBe(true)
  })

  it('does nothing when the tab already leads, and does not ping-pong between claims', async () => {
    const locks = new FakeLocks()
    const first = tab(locks)
    await settle()
    first.seat.claim()
    await settle()
    expect(first.log).toEqual([true])

    const second = tab(locks)
    second.seat.claim()
    await settle()
    first.seat.claim()
    await settle()
    expect(first.leader()).toBe(true)
    expect(second.leader()).toBe(false)
  })

  it('does not take the seat after leaving', async () => {
    const locks = new FakeLocks()
    const first = tab(locks)
    const second = tab(locks)
    await settle()

    second.seat.leave()
    second.seat.claim()
    await settle()
    expect(first.leader()).toBe(true)
    expect(second.leader()).toBe(false)
  })
})
