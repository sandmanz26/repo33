import { dari, geser, selisih, ymd } from './format'

export interface Kebiasaan { id: string; nama: string; hari: number[]; target: number; satuan: string; mulai: string; arsip?: boolean; /** HH:MM */ jam?: string }
/** log[id][tanggal] = jumlah */
export type Log = Record<string, Record<string, number>>
export const selesai = (k: Kebiasaan, log: Log, t: string) => (log[k.id]?.[t] ?? 0) >= k.target
/** Hari ini yang belum dikerjakan tidak memutus rentetan; hari di luar jadwal dilewati. */
export function rentetan(k: Kebiasaan, log: Log, hari = ymd()) {
  let n = 0, t = hari
  if (!selesai(k, log, t)) t = geser(t, -1)
  for (let i = 0; i < 3650; i++, t = geser(t, -1)) { if (!k.hari.includes(dari(t).getDay())) continue; if (selesai(k, log, t)) n++; else break }
  return n
}
export function rekor(k: Kebiasaan, log: Log) {
  const d = Object.keys(log[k.id] ?? {}).filter(t => selesai(k, log, t)).sort(); if (!d.length) return 0
  let best = 0, cur = 0
  for (let t = d[0], end = d.at(-1)!; t <= end; t = geser(t, 1)) { if (selesai(k, log, t)) { cur++; best = Math.max(best, cur) } else if (k.hari.includes(dari(t).getDay())) cur = 0 }
  return best
}

export interface Haid { mulai: string; lama: number }
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
/** Median 6 siklus terakhir: satu siklus aneh tidak merusak perkiraan. Siklus di luar 15–60 hari dianggap lupa dicatat. */
export function siklus(list: Haid[], hari = ymd()) {
  const s = [...list].sort((a, b) => a.mulai.localeCompare(b.mulai))
  const gaps = s.slice(1).map((x, i) => selisih(s[i].mulai, x.mulai)).filter(g => g >= 15 && g <= 60).slice(-6)
  const panjang = gaps.length ? Math.round(median(gaps)) : 28, lama = s.length ? Math.round(median(s.slice(-6).map(x => x.lama))) : 5
  const last = s.at(-1)
  if (!last) return { panjang, lama, gaps, last: null, berikut: null, hariKe: 0, ovulasi: null, subur: null, goyang: 0 }
  const berikut = geser(last.mulai, panjang), ovulasi = geser(berikut, -14)
  return { panjang, lama, gaps, last, berikut, hariKe: selisih(last.mulai, hari) + 1, ovulasi, subur: [geser(ovulasi, -5), geser(ovulasi, 1)] as [string, string], goyang: gaps.length > 1 ? Math.max(...gaps) - Math.min(...gaps) : 0 }
}
