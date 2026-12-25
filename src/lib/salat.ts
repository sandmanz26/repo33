import { NAMA_SALAT, hariZona, jadwalSalat, jamZona, type Waktu } from './langit'
import { batalIngatkan, bisaIngatkan, ingatkan } from './notif'
import { getVal, setVal } from './store'
import { geser, num } from './format'

export interface Tempat { nama: string; lat: number; lon: number; zona: number; gps?: boolean }
export const WIB: Record<number, string> = { 7: 'WIB', 8: 'WITA', 9: 'WIT' }
export const namaZona = (z: number) => WIB[z] ?? `UTC${z < 0 ? '−' : '+'}${num(Math.abs(z), 2)}`
export const LIMA: Waktu[] = ['subuh', 'zuhur', 'asar', 'magrib', 'isya']
export interface OpsiS { subuh: number; isya: number; bayangan: 1 | 2; koreksi: Partial<Record<Waktu, number>>; ingat: Waktu[]; sebelum: number }
export const OPSI_AWAL: OpsiS = { subuh: 20, isya: 18, bayangan: 1, koreksi: {}, ingat: [], sebelum: 0 }
export const waktuBerikut = (t: Tempat, o: OpsiS, kini = Date.now()) => { for (const d of [0, 1]) { const j = jadwalSalat(geser(hariZona(kini, t.zona), d), t.lat, t.lon, t.zona, o); if (!j) return null; const w = LIMA.find(x => j[x] > kini); if (w) return { w, t: j[w] } } return null }
/** Bunyi pengingat berikutnya, hanya dari salat yang diminta dan sudah dikurangi menit lebih awalnya. */
export const pengingatBerikut = (t: Tempat, o: OpsiS, kini = Date.now()) => { for (const d of [0, 1]) { const j = jadwalSalat(geser(hariZona(kini, t.zona), d), t.lat, t.lon, t.zona, o); if (!j) return null; const w = LIMA.find(x => o.ingat.includes(x) && j[x] - o.sebelum * 6e4 > kini); if (w) return { w, t: j[w] - o.sebelum * 6e4 } } return null }
/** Pengingat dijadwalkan 6 hari ke depan karena jamnya bergeser tiap hari. Diperpanjang setiap kali aplikasi dibuka. */
let antreIngat: Promise<unknown> = Promise.resolve()
export const jadwalkanSalat = () => (antreIngat = antreIngat.then(async () => {
  if (!bisaIngatkan) return; const o = { ...OPSI_AWAL, ...getVal<Partial<OpsiS>>('salat', {}) }, t = getVal<Tempat | null>('tempat', null); if (!t) return
  const lama = getVal<string[]>('salat-ingat', []); for (const k of lama) await batalIngatkan(k); const baru: string[] = []
  if (o.ingat.length) for (let d = 0; d < 6; d++) { const h = geser(hariZona(Date.now(), t.zona), d), j = jadwalSalat(h, t.lat, t.lon, t.zona, o); if (!j) break; for (const w of o.ingat) { const k = `salat-${h}-${w}`; if (await ingatkan(k, o.sebelum ? `${NAMA_SALAT[w]} ${o.sebelum} menit lagi` : `Waktu ${NAMA_SALAT[w]}`, `${jamZona(j[w], t.zona)} ${namaZona(t.zona)}, ${t.nama}`, new Date(j[w] - o.sebelum * 6e4))) baru.push(k) } }
  setVal('salat-ingat', baru)
}).catch(() => {}))
