import { createStore, entries, set as idbSet, del as idbDel, clear as idbClear, setMany } from 'idb-keyval'
import { useCallback, useState, useSyncExternalStore } from 'react'

/* Semua data pengguna hidup di IndexedDB perangkat. Saat aplikasi dibuka, isinya dimuat ke memori
   supaya layar tidak pernah berkedip menunggu data. */
const cache = new Map<string, unknown>()
const subs = new Map<string, Set<() => void>>()
let db: ReturnType<typeof createStore> | null = null
export let tersimpan = true

export async function initStore() {
  try {
    db = createStore('laci', 'kv')
    for (const [k, v] of await entries<string, unknown>(db)) cache.set(k, v)
    navigator.storage?.persist?.().catch(() => {})
  } catch {
    db = null
    tersimpan = false
  }
}

const notify = (k: string) => subs.get(k)?.forEach(f => f())

export const getVal = <T,>(k: string, def: T): T => (cache.has(k) ? (cache.get(k) as T) : def)

export function setVal<T>(k: string, v: T) {
  cache.set(k, v)
  notify(k)
  if (db) idbSet(k, v, db).catch(() => { tersimpan = false })
}

export function delVal(k: string) {
  cache.delete(k)
  notify(k)
  if (db) idbDel(k, db).catch(() => {})
}

export function useStored<T>(k: string, awal: T): [T, (v: T | ((old: T) => T)) => void] {
  // Nilai bawaan dibekukan: objek baru di tiap render akan memicu ulang semua efek yang bergantung padanya.
  const [def] = useState(awal)
  const val = useSyncExternalStore(
    useCallback(cb => {
      if (!subs.has(k)) subs.set(k, new Set())
      subs.get(k)!.add(cb)
      return () => void subs.get(k)!.delete(cb)
    }, [k]),
    () => cache.get(k),
  )
  const set = useCallback((v: T | ((old: T) => T)) => setVal(k, typeof v === 'function' ? (v as (o: T) => T)(getVal(k, def)) : v), [k]) // eslint-disable-line
  return [(val === undefined ? def : val) as T, set]
}

export const exportAll = () => Object.fromEntries(cache)

export async function importAll(data: Record<string, unknown>) {
  if (db) { await idbClear(db); await setMany(Object.entries(data), db) }
  cache.clear()
  for (const [k, v] of Object.entries(data)) cache.set(k, v)
  subs.forEach((_, k) => notify(k))
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
