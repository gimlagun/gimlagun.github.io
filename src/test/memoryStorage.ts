// Node 26 ships an experimental `localStorage` global that is unavailable
// without --localstorage-file, and it shadows jsdom's implementation under
// Vitest. Install a small in-memory Storage first so i18n persistence works
// in tests. Imported before the i18n module from the test setup.
const store = new Map<string, string>()

const memoryStorage: Storage = {
  get length() {
    return store.size
  },
  clear: () => store.clear(),
  getItem: (key) => store.get(key) ?? null,
  key: (index) => [...store.keys()][index] ?? null,
  removeItem: (key) => {
    store.delete(key)
  },
  setItem: (key, value) => {
    store.set(key, String(value))
  },
}

const targets: object[] = [globalThis]
if (typeof window !== 'undefined') {
  targets.push(window)
}

for (const target of new Set(targets)) {
  try {
    Object.defineProperty(target, 'localStorage', {
      configurable: true,
      value: memoryStorage,
    })
  } catch {
    // Environment did not allow overriding storage; tests still run without persistence.
  }
}
