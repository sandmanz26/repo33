import { ITER, saltBaru, turunkan } from './crypto'
/* Format .kunci: "LACI1" · iterasi PBKDF2 (u32) · salt 16 · iv 12 · AES-256-GCM dari [panjang nama u16 · nama UTF-8 · isi]. */
const CAP = new TextEncoder().encode('LACI1'), KEPALA = 5 + 4 + 16 + 12
export async function gembok(f: File | { name: string; blob: Blob }, sandi: string, iter = ITER): Promise<Blob> {
  const isi = new Uint8Array(await ('blob' in f ? f.blob : f).arrayBuffer()), nama = new TextEncoder().encode(f.name), p = new Uint8Array(2 + nama.length + isi.length)
  new DataView(p.buffer).setUint16(0, nama.length); p.set(nama, 2); p.set(isi, 2 + nama.length)
  const salt = saltBaru(), iv = crypto.getRandomValues(new Uint8Array(12)), h = new Uint8Array(KEPALA); h.set(CAP); new DataView(h.buffer).setUint32(5, iter); h.set(salt, 9); h.set(iv, 25)
  return new Blob([h, await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: h }, await turunkan(sandi, salt, iter), p)], { type: 'application/octet-stream' })
}
export const bergembok = async (f: Blob) => { const u = new Uint8Array(await f.slice(0, 5).arrayBuffer()); return u.length === 5 && CAP.every((c, i) => u[i] === c) }
export async function bukaGembok(f: Blob, sandi: string): Promise<{ name: string; data: Uint8Array }> {
  const u = new Uint8Array(await f.arrayBuffer()), h = u.slice(0, KEPALA), iter = new DataView(h.buffer).getUint32(5)
  if (iter > 5_000_000) throw new Error('Berkas ini rusak.')
  let p: Uint8Array
  try { p = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: h.slice(25, 37), additionalData: h }, await turunkan(sandi, h.slice(9, 25), iter), u.subarray(KEPALA))) } catch { throw new Error('Kata sandi salah, atau berkasnya rusak.') }
  const n = new DataView(p.buffer).getUint16(0); return { name: new TextDecoder().decode(p.subarray(2, 2 + n)), data: p.subarray(2 + n) }
}
