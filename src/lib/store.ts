import { createStore, entries, get as idbGet, set as idbSet, del as idbDel, promisifyRequest } from 'idb-keyval'
import { useCallback, useState, useSyncExternalStore } from 'react'
import { kabar } from '../ui/dialog'

/* Semua data pengguna hidup di IndexedDB perangkat. Saat aplikasi dibuka, isinya dimuat ke memori
   supaya layar tidak pernah berkedip menunggu data. */
const cache = new Map<string, unknown>()
const subs = new Map<string, Set<() => void>>()
let db: ReturnType<typeof createStore> | null = null
export let tersimpan = true
/** Semua catatan berhasil dibaca saat aplikasi dibuka. Kalau tidak, tidak boleh ada pembersihan: catatan yang gagal dibaca akan tampak seperti tidak ada. */
export let utuh = false
const notify = (k: string) => subs.get(k)?.forEach(f => f())
/** Laci bisa terbuka di dua tab sekaligus. Tab lain diberi tahu supaya tidak menimpa dengan data lama. */
const kanal = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('laci')
const luar = new Map<string, () => void>()
/** Dipanggil saat kunci ini diubah dari tab lain. */
export const saatDiubahTabLain = (k: string, f: () => void) => void luar.set(k, f)
if (kanal) kanal.onmessage = async e => {
  if (!db) return
  const ks: string[] = e.data === '*' ? [...new Set([...cache.keys(), ...(await entries<string, unknown>(db)).map(x => x[0])])] : [e.data]
  for (const k of ks) { const v = await idbGet(k, db); if (v === undefined) cache.delete(k); else cache.set(k, v); luar.get(k)?.(); notify(k) }
}
const gagal = () => { tersimpan = false; kabar('Perubahan terakhir TIDAK tersimpan. Penyimpanan HP mungkin penuh: kosongkan sedikit ruang, lalu ulangi.', true) }

export async function initStore() {
  try {
    db = createStore('laci', 'kv')
    const baca = () => entries<string, unknown>(db!)
    for (const [k, v] of await baca().catch(() => new Promise(r => setTimeout(r, 400)).then(baca))) cache.set(k, v)
    utuh = true
    navigator.storage?.persist?.().catch(() => {})
  } catch {
    // Tanpa db, tidak ada yang ditulis: catatan lama di perangkat tetap utuh dan terbaca lagi saat dibuka ulang.
    db = null
    tersimpan = false
  }
}

export const getVal = <T,>(k: string, def: T): T => (cache.has(k) ? (cache.get(k) as T) : def)

export function setVal<T>(k: string, v: T) {
  cache.set(k, v)
  notify(k)
  if (db) idbSet(k, v, db).then(() => { tersimpan = true; kanal?.postMessage(k) }, gagal)
}

export function delVal(k: string) {
  cache.delete(k)
  notify(k)
  if (db) idbDel(k, db).then(() => kanal?.postMessage(k), gagal)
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

/** Tidak ikut cadangan karena hanya benar untuk perangkat ini. */
const LOKAL = ['mesin-siap']
export const exportAll = () => Object.fromEntries([...cache].filter(([k]) => !LOKAL.includes(k)))
/** Mengembalikan satu butir yang dihapus tanpa mengusik perubahan lain sesudahnya. */
export const sisipkan = <T extends { id?: string }>(l: T[], x: T, i: number): T[] => (l.some(y => y.id === x.id) ? l : [...l.slice(0, i), x, ...l.slice(i)])

export async function importAll(data: Record<string, unknown>) {
  data = { ...data }; for (const k of LOKAL) { delete data[k]; if (cache.has(k)) data[k] = cache.get(k) }
  // Satu transaksi: kalau penulisan gagal di tengah, data lama tetap utuh.
  if (db) await db('readwrite', s => { try { s.clear(); for (const [k, v] of Object.entries(data)) s.put(v, k) } catch (e) { s.transaction.abort(); throw e } return promisifyRequest(s.transaction) })
  cache.clear()
  for (const [k, v] of Object.entries(data)) cache.set(k, v)
  subs.forEach((_, k) => notify(k)); kanal?.postMessage('*')
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
