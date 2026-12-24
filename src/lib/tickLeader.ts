/** The subset of the Web Locks API this module uses, so a test can stand in for it. */
export type LockManagerLike = {
  request(
    name: string,
    options: { signal?: AbortSignal; steal?: boolean },
    callback: () => Promise<void>,
  ): Promise<unknown>
}

/** A tab's place in the queue for ticking the workout. */
export type TickSeat = {
  /** An attended tab takes over from one that is hidden or away from the workout page. */
  claim(): void
  /** Gives the seat up, handing it to the next tab waiting. */
  leave(): void
}

const LOCK_NAME = 'gimlagun:workout-ticker'

function browserLocks(): LockManagerLike | null {
  return typeof navigator !== 'undefined' && 'locks' in navigator
    ? (navigator.locks as LockManagerLike)
    : null
}

/**
 * Of all the tabs that are open, one at a time ticks the workout and plays its cues; the
 * others follow through the storage event. The seat is a Web Lock: a tab that closes, or is
 * discarded, frees it for the next in line. `onLeader` says whether this tab holds it now.
 * Without Web Locks every tab ticks, as if it were alone.
 */
export function joinTicking(
  onLeader: (leader: boolean) => void,
  locks: LockManagerLike | null = browserLocks(),
): TickSeat {
  if (!locks) {
    onLeader(true)
    return { claim() {}, leave() {} }
  }

  let open = true
  let leader = false
  let queued: AbortController | null = null
  let release: (() => void) | null = null

  function setLeader(value: boolean) {
    if (leader !== value) {
      leader = value
      onLeader(value)
    }
  }

  /** Runs while this tab holds the lock; resolving the promise gives the lock up. */
  function hold(): Promise<void> {
    if (!open) {
      return Promise.resolve()
    }

    setLeader(true)
    return new Promise<void>((resolve) => {
      release = () => {
        release = null
        resolve()
      }
    })
  }

  function lost() {
    release = null
    setLeader(false)
    if (open) {
      queue()
    }
  }

  function queue() {
    const controller = new AbortController()
    queued = controller
    locks?.request(LOCK_NAME, { signal: controller.signal }, hold).then(
      () => {
        queued = null
      },
      () => {
        // A request cancelled by this tab is no loss; a lock taken away from it is.
        if (!controller.signal.aborted && leader) {
          lost()
        }
      },
    )
  }

  queue()

  return {
    claim() {
      if (!open || leader) {
        return
      }

      queued?.abort()
      queued = null
      // Stealing hands the lock over at once; the tab that had it queues up again.
      locks.request(LOCK_NAME, { steal: true }, hold).then(undefined, () => {
        // Taken away in its turn, or refused: back in the queue either way.
        if (leader) {
          lost()
        } else if (open && queued === null) {
          queue()
        }
      })
    },
    leave() {
      open = false
      queued?.abort()
      queued = null
      release?.()
      setLeader(false)
    },
  }
}
