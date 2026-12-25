import type { SettingsFormScope } from '@deepseek-ai/dsh-client-ui-primitives'
import { DEFAULT_CONFIG, resolveConfig, type PrismPetsConfig } from '../config.ts'

const STORAGE_KEY = 'dsh-prism-pets:config:v2'
type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

function readStored(storage: StorageLike | undefined): unknown {
  try {
    const text = storage?.getItem(STORAGE_KEY)
    return text ? JSON.parse(text) : undefined
  } catch {
    return undefined
  }
}

function writeStored(storage: StorageLike | undefined, value: PrismPetsConfig): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(value))
  } catch {
    // The in-memory snapshot remains authoritative when browser storage is unavailable.
  }
}

export function createPrismPetsConfigStore(storage?: StorageLike) {
  const targetStorage = storage ?? (typeof window === 'undefined' ? undefined : window.localStorage)
  let revision = 0
  let current = resolveConfig(readStored(targetStorage))
  const listeners = new Set<() => void>()
  const publish = (): void => { for (const listener of [...listeners]) listener() }
  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
  }
  const scope: SettingsFormScope<PrismPetsConfig> = {
    getSnapshot: () => ({
      status: 'ready', value: current, base: DEFAULT_CONFIG,
      user: current, writable: true, revision,
    }),
    subscribe,
    async mutate(ops, expectedRevision) {
      if (expectedRevision !== undefined && expectedRevision !== revision) return false
      const next = { ...current } as Record<string, unknown>
      for (const op of ops) {
        const key = op.path[0]
        if (!key) continue
        if (op.op === 'set') next[key] = op.value
        else delete next[key]
      }
      current = resolveConfig(next)
      revision += 1
      writeStored(targetStorage, current)
      publish()
      return true
    },
  }
  return { scope, getConfig: () => current, subscribe }
}
