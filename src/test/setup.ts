import { afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// Avoid loading jest-dom globally — it pulls ESM-only CSS packages that break
// under Vitest CJS + jsdom on some Node 20 setups. Use explicit asserts instead.

// Node 22.12+ / Node 25 exposes an unconfigured global `localStorage` getter
// that shadows happy-dom unless `--localstorage-file` is passed. Install a
// spec-compliant in-memory Storage fallback when `.clear` is missing.
if (
  typeof globalThis.localStorage === 'undefined' ||
  typeof globalThis.localStorage?.clear !== 'function'
) {
  const store = new Map<string, string>()
  const memoryStorage: Storage = {
    get length() {
      return store.size
    },
    clear: () => store.clear(),
    getItem: (k: string) => (store.has(String(k)) ? store.get(String(k))! : null),
    key: (i: number) => [...store.keys()][i] ?? null,
    removeItem: (k: string) => {
      store.delete(String(k))
    },
    setItem: (k: string, v: string) => {
      store.set(String(k), String(v))
    }
  }
  Object.defineProperty(globalThis, 'localStorage', {
    value: memoryStorage,
    configurable: true,
    writable: true
  })
  if (typeof window !== 'undefined') {
    Object.defineProperty(window, 'localStorage', {
      value: memoryStorage,
      configurable: true,
      writable: true
    })
  }
}

afterEach(() => {
  // Unmount React trees between tests (prevents "Should not already be working")
  cleanup()
  vi.restoreAllMocks()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})
