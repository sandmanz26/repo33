import { useSyncExternalStore } from 'react'
import { native } from './files'
import { Hp, ambilBerkasLokal } from './hp'
import { getVal, setVal, uid } from './store'
import { simpanMedia } from './media'
import { layarMenyala } from './notif'

export interface Rekaman { id: string; k: string; nama: string; t: number; detik: number; /** kekerasan tiap 0,2 detik, 0–100 */ gel: number[]; tanda: number[]; tipe: string }
interface Kerja { mulai: number; gel: number[]; tanda: number[]; jeda: number | null; hilang: number }
/* Perekam hidup di luar layar alat: pindah layar tidak menghentikannya. Di Android memakai layanan native supaya tetap jalan saat layar mati. */
let k: Kerja | null = null, versi = 0, henti: () => Promise<Blob | null> = async () => null, lanjutJeda: (j: boolean) => void = () => {}, selesaiKah = false
const dengar = new Set<() => void>(), siar = () => { versi++; dengar.forEach(f => f()) }
export const lamaRekam = (x: Kerja) => ((x.jeda ?? Date.now()) - x.mulai - x.hilang) / 1000
/** Skala desibel supaya bisikan tetap tampak: −50 dB jadi 0, 0 dB jadi 100. */
const skala = (a: number) => Math.round(Math.max(0, Math.min(100, 100 + 40 * Math.log10(Math.max(a, 1e-5)))))
async function pantauNative(mulai: number) {
  let dari = 0, sibuk = false; const tarik = async () => { const { baris } = await Hp.layananBaris({ jenis: 'rekam', dari }); dari += baris.length; k?.gel.push(...baris.map(b => skala(Number(b) / 32768))) }
  k ??= { mulai, gel: [], tanda: getVal('rekam-tanda', []), jeda: null, hilang: 0 }
  const id = setInterval(async () => { if (sibuk || !k) return; sibuk = true; try { await tarik(); siar(); const s = await Hp.layananStatus(); if (s.jenis !== 'rekam' && Date.now() - k.mulai > 3000 && !selesaiKah) await selesaiRekam() } catch { /* coba lagi detik berikutnya */ } finally { sibuk = false } }, 500)
  henti = async () => { clearInterval(id); if ((await Hp.layananStatus()).jenis === 'rekam') { await Hp.layananHenti({ jenis: 'rekam' }); for (let i = 0; i < 40 && (await Hp.layananStatus()).jenis; i++) await new Promise(r => setTimeout(r, 100)) } await tarik().catch(() => {}); return ambilNative() }
}
async function ambilNative() { const r = await Hp.rekamanBerkas(); return r.ada ? keM4a(await ambilBerkasLokal(r.path, 'rekaman.aac', 'audio/aac')) : null }
/** Perekam Android menulis AAC mentah supaya selamat kalau prosesnya mati. Isinya dipindah ke M4A tanpa dikodekan ulang supaya bisa digeser-geser dan dibuka aplikasi lain. */
export async function keM4a(b: Blob): Promise<Blob> {
  const m = await import('mediabunny'), i = new m.Input({ source: new m.BlobSource(b), formats: [m.ADTS] })
  try {
    const tr = await i.getPrimaryAudioTrack(), cfg = await tr?.getDecoderConfig(); if (!tr || !cfg) return b
    const target = new m.BufferTarget(), o = new m.Output({ format: new m.Mp4OutputFormat({ fastStart: 'in-memory' }), target }), src = new m.EncodedAudioPacketSource('aac'); o.addAudioTrack(src); await o.start()
    let awal = true; for await (const p of new m.EncodedPacketSink(tr).packets()) { await src.add(p, awal ? { decoderConfig: cfg } : undefined); awal = false }
    await o.finalize(); return target.buffer ? new Blob([target.buffer], { type: 'audio/mp4' }) : b
  } catch (e) { console.error(e); return b } finally { i.dispose() }
}
export async function mulaiRekam() {
  if (k || membuka) return; if (gantung) throw new Error('Rekaman sebelumnya belum tersimpan. Simpan atau buang dulu.'); membuka = true; try { await buka() } finally { membuka = false }
}
let membuka = false
async function buka() {
  selesaiKah = false
  if (native) { await Hp.layananMulai({ jenis: 'rekam', judul: 'Merekam suara' }); setVal('rekam-tanda', []); await pantauNative(Date.now()); return siar() }
  let s: MediaStream; try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }) } catch { throw new Error('Mikrofon tidak diizinkan. Buka izin mikrofon untuk aplikasi ini.') }
  const tipe = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(s, { mimeType: tipe, audioBitsPerSecond: 80_000 }), o: Blob[] = [], c = new AudioContext(), an = c.createAnalyser(), b = new Float32Array(2048); an.fftSize = 2048; c.createMediaStreamSource(s).connect(an); r.ondataavailable = e => o.push(e.data); r.start(1000); layarMenyala(true, 'rekam')
  k = { mulai: Date.now(), gel: [], tanda: [], jeda: null, hilang: 0 }
  const id = setInterval(() => { if (!k || k.jeda) return; an.getFloatTimeDomainData(b); const n = Math.floor(lamaRekam(k) * 5), v = skala(b.reduce((a, x) => Math.max(a, Math.abs(x)), 0)); while (k.gel.length < n) k.gel.push(v); siar() }, 100)
  s.getAudioTracks()[0].onended = () => void selesaiRekam()
  lanjutJeda = j => (j ? r.pause() : r.resume())
  henti = () => new Promise(ok => { clearInterval(id); layarMenyala(false, 'rekam'); r.onstop = () => { s.getTracks().forEach(t => t.stop()); c.close(); ok(o.length ? new Blob(o, { type: (tipe ?? 'audio/webm').split(';')[0] }) : null) }; if (r.state === 'inactive') r.onstop(new Event('stop')); else r.stop() })
  siar()
}
/** Jeda hanya di browser; perekam Android terus berjalan dan bagian heningnya bisa dilewati saat diputar. */
export const bisaJeda = !native
export function jedaRekam() { if (!k) return; if (k.jeda) { k.hilang += Date.now() - k.jeda; k.jeda = null; lanjutJeda(false) } else { k.jeda = Date.now(); lanjutJeda(true) } siar() }
export function tandaiRekam() { if (!k) return; k.tanda.push(Math.round(lamaRekam(k) * 10) / 10); setVal('rekam-tanda', [...k.tanda]); siar() }
async function simpan(b: Blob, x: { gel: number[]; tanda: number[]; mulai: number; detik: number }) { const r: Rekaman = { id: uid(), k: await simpanMedia(b), nama: '', t: x.mulai, detik: x.detik, gel: x.gel, tanda: x.tanda, tipe: b.type }; setVal('rekaman', [...getVal<Rekaman[]>('rekaman', []), r]); if (native) await Hp.layananBuang({ jenis: 'rekam' }).catch(() => {}); return r.id }
export async function selesaiRekam() { if (!k || selesaiKah) return null; selesaiKah = true; const x = k, detik = lamaRekam(x); try { const b = await henti(); return b ? await coba(b, { ...x, detik: native && x.gel.length ? x.gel.length / 5 : detik }) : null } finally { k = null; siar() } }
/** Rekaman yang sudah selesai tetapi belum berhasil disimpan, misalnya karena penyimpanan penuh. Tidak dibuang sampai pengguna memutuskan. */
let gantung: { b: Blob; x: Parameters<typeof simpan>[1] } | null = null
async function coba(b: Blob, x: Parameters<typeof simpan>[1]) { gantung = { b, x }; const id = await simpan(b, x); gantung = null; return id }
export const rekamanGantung = () => gantung?.b ?? null
export const simpanGantung = async () => { const g = gantung; if (!g) return null; const id = await coba(g.b, g.x); siar(); return id }
export const buangGantung = () => { gantung = null; siar() }
/** Aplikasi sempat ditutup sistem: sambung ke perekam yang masih jalan, atau selamatkan berkas yang tertinggal. */
export async function pulihkanRekam() {
  if (!native || k) return false; const s = await Hp.layananStatus(); if (s.jenis === 'rekam') { selesaiKah = false; await pantauNative(s.mulai); siar(); return false }
  const b = await ambilNative(); if (!b) return false; const { baris } = await Hp.layananBaris({ jenis: 'rekam', dari: 0 }); await coba(b, { gel: baris.map(q => skala(Number(q) / 32768)), tanda: getVal('rekam-tanda', []), mulai: Date.now() - baris.length * 200, detik: baris.length / 5 }); return true
}
export const useRekam = () => { useSyncExternalStore(f => { dengar.add(f); return () => void dengar.delete(f) }, () => versi); return k }

/** Bagian hening lebih dari 1,2 detik, menyisakan 0,3 detik di tiap ujung supaya tidak terdengar terpotong. */
export function hening(gel: number[]): [number, number][] {
  if (gel.length < 10) return []; const u = [...gel].sort((a, b) => a - b), dasar = u[Math.floor(u.length * .1)], atas = u[Math.floor(u.length * .95)]; if (atas - dasar < 15) return []
  const amb = dasar + (atas - dasar) * .3, o: [number, number][] = []; let m = -1; gel.concat(100).forEach((g, i) => { if (g < amb && i < gel.length) { if (m < 0) m = i } else { if (m >= 0 && i - m >= 6) o.push([m / 5 + .3, i / 5 - .3]); m = -1 } }); return o
}
