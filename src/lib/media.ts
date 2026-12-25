import { createStore, get, set, del, keys, clear } from 'idb-keyval'
import { useEffect, useState } from 'react'
import { exportAll, importAll, uid, utuh } from './store'
import { ITER, fromB64, kunci, saltBaru, toB64, turunkan, buka, type Sandi } from './crypto'

/* Foto, rekaman, dan tanda tangan disimpan terpisah dari catatan. Catatan dimuat ke memori saat aplikasi dibuka;
   ratusan foto tidak boleh ikut. Catatan hanya menyimpan kuncinya, misalnya "m:lx3k2a9f". */
let st: ReturnType<typeof createStore> | null = null
const db = () => (st ??= createStore('laci-media', 'f'))
export const KUNCI = /m:[a-z0-9]{8,}/g

export async function simpanMedia(b: Blob): Promise<string> {
  const k = 'm:' + uid()
  try { await set(k, b, db()) } catch { throw new Error('Tidak tersimpan. Penyimpanan HP mungkin penuh: kosongkan sedikit ruang, lalu ulangi.') }
  return k
}
export const ambilMedia = (k: string) => get<Blob>(k, db())
export const wajibMedia = async (k: string) => { const b = await ambilMedia(k); if (!b) throw new Error('Satu berkas hilang dari penyimpanan HP. Pulihkan dari cadangan kalau ada.'); return b }
export const hapusMedia = (k: string) => del(k, db())
export const kosongkanMedia = () => clear(db())

export function useMedia(k?: string) {
  const [u, setU] = useState('')
  useEffect(() => { if (!k) return setU(''); let url = '', hidup = true; ambilMedia(k).then(b => { if (b && hidup) setU(url = URL.createObjectURL(b)) }, () => {}); return () => { hidup = false; if (url) URL.revokeObjectURL(url) } }, [k])
  return u
}

/** Membuang media yang tidak lagi disebut catatan mana pun. Yang berumur di bawah sehari dibiarkan: mungkin penghapusannya masih bisa diurungkan. */
export async function sapu(sekarang = Date.now()) {
  if (!utuh) return
  const dipakai = new Set(JSON.stringify(exportAll()).match(KUNCI) ?? [])
  for (const k of await keys<string>(db())) if (!dipakai.has(k) && sekarang - parseInt(k.slice(2, 10), 36) > 864e5) await hapusMedia(k)
}

/* ---- Cadangan versi 2: satu baris JSON (catatan terkunci + daftar media), lalu isi tiap media yang dikunci satu per satu.
   Versi 1 (tanpa media) tetap bisa dibuka. ---- */
interface Kepala { laci: 1 | 2; dibuat: string; isi: Sandi; media?: { k: string; t: string; iv: string; n: number }[] }
export async function buatCadangan(sandi: string, dibuat: string, maju?: (p: number) => void, iter = ITER): Promise<Blob> {
  const salt = saltBaru(), key = await turunkan(sandi, salt, iter), data = exportAll(), ks = [...new Set(JSON.stringify(data).match(KUNCI) ?? [])]
  const media: NonNullable<Kepala['media']> = [], isi: Blob[] = []
  for (const [i, k] of ks.entries()) {
    const b = await ambilMedia(k); if (!b) continue
    const iv = crypto.getRandomValues(new Uint8Array(12)), ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(k) }, key, await b.arrayBuffer())
    media.push({ k, t: b.type, iv: toB64(iv), n: ct.byteLength }); isi.push(new Blob([ct])); maju?.((i + 1) / ks.length) // Blob, bukan ArrayBuffer: browser boleh menaruhnya di disk.
  }
  return new Blob([JSON.stringify({ laci: 2, dibuat, isi: await kunci(data, key, salt, iter), media } satisfies Kepala) + '\n', ...isi], { type: 'application/octet-stream' })
}
export async function bacaKepala(f: Blob): Promise<{ kepala: Kepala; awal: number }> {
  const potong = 1 << 20, dec = new TextDecoder(); let t = '', i = 0
  for (; i < f.size; i += potong) {
    const u = new Uint8Array(await f.slice(i, i + potong).arrayBuffer()), n = u.indexOf(10); t += dec.decode(n < 0 ? u : u.subarray(0, n), { stream: n < 0 })
    if (i === 0 && !t.startsWith('{"laci":')) break
    if (n >= 0) { i += n + 1; break }
  }
  let k: Kepala; try { k = JSON.parse(t); if (![1, 2].includes(k.laci) || !k.isi?.ct) throw 0 } catch { throw new Error('Ini bukan berkas cadangan Laci.') }
  if (k.media && i + k.media.reduce((a, m) => a + m.n, 0) > f.size) throw new Error('Berkas cadangan ini terpotong. Unduh atau salin ulang berkasnya.')
  return { kepala: k, awal: Math.min(i, f.size) }
}
/** Mengembalikan isi cadangan. Media ditulis lebih dulu dan data lama baru diganti di langkah terakhir, jadi kegagalan di tengah tidak merusak apa pun. */
export async function bukaCadangan(f: Blob, sandi: string) {
  const { kepala: h, awal } = await bacaKepala(f), key = await turunkan(sandi, fromB64(h.isi.salt), h.isi.iter)
  let isi: Record<string, unknown>; try { isi = await buka(h.isi, key) } catch { throw new Error('Kata sandi salah atau berkasnya rusak.') }
  return { isi, foto: h.media?.length ?? 0, pulihkan: async (maju?: (p: number) => void) => {
    let o = awal
    for (const [i, m] of (h.media ?? []).entries()) {
      let pt: ArrayBuffer; try { pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(m.iv) as BufferSource, additionalData: new TextEncoder().encode(m.k) }, key, await f.slice(o, o + m.n).arrayBuffer()) } catch { throw new Error('Sebagian isi cadangan rusak. Datamu yang sekarang tidak diubah.') }
      await set(m.k, new Blob([pt], { type: m.t }), db()); o += m.n; maju?.((i + 1) / h.media!.length)
    }
    await importAll(isi)
  } }
}
