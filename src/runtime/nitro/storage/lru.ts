import { LRUCache } from 'lru-cache'
import type { LRUDriverOptions } from 'unstorage/drivers/lru-cache'

export default function lruStorage(options: LRUDriverOptions = {}) {
  const cache = new LRUCache<string, any>({
    max: 1000,
    ...(options.maxSize || options.maxEntrySize ? {
      sizeCalculation: (value: unknown, key: string) => key.length + new TextEncoder().encode(typeof value === 'string' ? value : JSON.stringify(value)).length
    } : {}),
    ...options
  })
  const getItem = (key: string) => cache.get(key) ?? null
  const setItem = (key: string, value: unknown) => { cache.set(key, value) }
  const clear = () => cache.clear()
  return {
    name: 'lru-cache',
    options,
    getInstance: () => cache,
    hasItem: (key: string) => cache.has(key),
    getItem,
    getItemRaw: getItem,
    setItem,
    setItemRaw: setItem,
    removeItem: (key: string) => { cache.delete(key) },
    getKeys: () => [...cache.keys()],
    clear,
    dispose: clear
  }
}
