import { selisih } from './format'
/* ---- Lembur menurut PP 35/2021 pasal 31. ---- */
export type JenisHari = 'kerja' | 'libur'
/** Pengali upah sejam untuk jam ke-n lembur. Hari kerja: 1,5 lalu 2. Hari libur: tergantung pola kerja 5 atau 6 hari seminggu. */
const TINGKAT: Record<'kerja' | 'libur5' | 'libur6', [number, number][]> = { kerja: [[1, 1.5], [99, 2]], libur5: [[8, 2], [1, 3], [99, 4]], libur6: [[7, 2], [1, 3], [99, 4]] }
export function faktorLembur(jam: number, j: JenisHari, pola: 5 | 6) { let s = jam, f = 0; for (const [n, k] of TINGKAT[j === 'kerja' ? 'kerja' : pola === 5 ? 'libur5' : 'libur6']) { const x = Math.min(s, n); f += x * k; s -= x; if (s <= 0) break } return f }
/** Upah sejam = 1/173 upah sebulan (pokok + tunjangan tetap). Kalau itu kurang dari 75% seluruh upah, dasarnya 75% seluruh upah. */
export const upahSejam = (tetap: number, tidakTetap = 0) => Math.max(tetap, tidakTetap > 0 ? .75 * (tetap + tidakTetap) : 0) / 173
export interface Absen { id: string; hari: string; masuk: number; keluar?: number; rehat: number; libur?: boolean; ket: string }
export interface AturKerja { pola: 5 | 6; normal: number; tetap: number; tidak: number; perJam: number; cara: 'uu' | 'jam'; nama: string }
export const lamaKerja = (a: Absen, kini = Date.now()) => Math.max(0, ((a.keluar ?? kini) - a.masuk) / 36e5 - a.rehat / 60)
/** Beberapa sesi di hari yang sama dihitung sebagai satu hari. */
export function rekapKerja(l: Absen[], o: AturKerja) {
  const m = new Map<string, { jam: number; libur: boolean }>(); for (const a of l) { if (!a.keluar) continue; const h = m.get(a.hari) ?? { jam: 0, libur: false }; m.set(a.hari, { jam: h.jam + lamaKerja(a), libur: h.libur || !!a.libur }) }
  const hari = [...m].map(([t, h]) => { const lembur = h.libur ? h.jam : Math.max(0, h.jam - o.normal), uang = o.cara === 'jam' ? h.jam * o.perJam : faktorLembur(lembur, h.libur ? 'libur' : 'kerja', o.pola) * upahSejam(o.tetap, o.tidak); return { hari: t, ...h, lembur, uang } }).sort((a, b) => a.hari.localeCompare(b.hari))
  return { hari, jam: hari.reduce((a, h) => a + h.jam, 0), lembur: hari.reduce((a, h) => a + h.lembur, 0), uang: Math.round(hari.reduce((a, h) => a + h.uang, 0)), lewat: hari.filter(h => !h.libur && h.lembur > 4).map(h => h.hari) }
}
/** Batas periode gajian, misalnya 21 bulan lalu sampai 20 bulan ini. mulai = 1 berarti bulan kalender. */
export function periode(hari: string, mulai: number, mundur = 0): [string, string] {
  const [y, m, d] = hari.split('-').map(Number), i = y * 12 + m - 1 - (d < mulai ? 1 : 0) - mundur, akhirBln = (k: number) => new Date(Date.UTC(Math.floor(k / 12), (k % 12) + 1, 0)).getUTCDate(), f = (k: number, t: number) => `${Math.floor(k / 12)}-${String((k % 12) + 1).padStart(2, '0')}-${String(Math.min(t, akhirBln(k))).padStart(2, '0')}`
  if (mulai === 1) return [f(i, 1), f(i, 31)]
  const s = f(i + 1, mulai), e = new Date(s + 'T00:00:00Z'); e.setUTCDate(e.getUTCDate() - 1); return [f(i, mulai), e.toISOString().slice(0, 10)]
}

/* ---- BBM ---- */
export interface Isi { id: string; hari: string; odo: number; liter: number; rp: number; penuh: boolean; kend: string; foto?: string[]; /** tidak ditagihkan ke kantor */ pribadi?: boolean }
/** Konsumsi hanya benar dari pengisian penuh ke pengisian penuh berikutnya. Pengisian sebagian di antaranya ikut dijumlah. */
export function konsumsi(l: Isi[]) {
  const s = l.filter(x => x.odo > 0 && x.liter > 0).sort((a, b) => a.odo - b.odo || selisih(b.hari, a.hari)), o: { id: string; km: number; liter: number; kml: number }[] = []; let dari: number | null = null, liter = 0
  for (const x of s) { if (dari !== null) liter += x.liter; if (!x.penuh) continue; if (dari !== null && x.odo > dari) o.push({ id: x.id, km: x.odo - dari, liter, kml: (x.odo - dari) / liter }); dari = x.odo; liter = 0 }
  const km = o.reduce((a, x) => a + x.km, 0), lt = o.reduce((a, x) => a + x.liter, 0); return { isi: o, rata: lt ? km / lt : null }
}

/* ---- Membaca struk ---- */
const BLN: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, mei: 5, may: 5, jun: 6, jul: 7, agu: 8, ags: 8, aug: 8, sep: 9, okt: 10, oct: 10, nov: 11, des: 12, dec: 12 }
const uangDi = (s: string) => [...s.matchAll(/(?<![\d.,/:-])(?:rp\.?\s*)?(\d{1,3}(?:[.,\s]\d{3})+|\d{3,9})(?:[.,]\d{2})?(?![\d/:-])/gi)].map(m => Number(m[1].replace(/\D/g, ''))).filter(n => n >= 100 && n < 1e9)
/** Menebak total, tanggal, dan nama toko. Hasilnya selalu diperlihatkan untuk diperiksa; tebakan yang tidak yakin dikosongkan. */
export function bacaStruk(teks: string, hariIni: string): { total: number; hari: string; toko: string; kat: string } {
  const b = teks.split('\n').map(x => x.trim()).filter(Boolean); let total = 0, skor = 0
  b.forEach((s, i) => {
    const k = s.toLowerCase().replace(/[|!1](?=ota)/g, 't').replace(/0/g, 'o'); if (/sub\s*-?t[o]t|total\s*(item|qty|disc|diskon|hemat|barang)|hemat|kembali|change|ppn|dpp|poin/.test(k)) return
    const w = /grand\s*t[o]tal|total\s*(bayar|belanja|tagihan|pembayaran|harga|akhir)|jumlah\s*(bayar|tagihan)|total\s*rp/.test(k) ? 4 : /\bt[o]tal\b|amount|jumlah/.test(k) ? 3 : /\b(tunai|cash|debit|qris|bayar)\b/.test(k) ? 1 : 0; if (!w) return
    const n = uangDi(s).at(-1) ?? (w > 1 ? uangDi(b[i + 1] ?? '').at(-1) : undefined); if (n && (w > skor || (w === skor && w > 1))) { total = n; skor = w }
  })
  let hari = ''; for (const s of b) {
    let m = s.match(/(?<!\d)(\d{1,2})[/.\- ](\d{1,2})[/.\- ](\d{4}|\d{2})(?!\d)/), y = 0, mo = 0, d = 0; if (m) [d, mo, y] = [+m[1], +m[2], +m[3]]
    else if ((m = s.match(/(?<!\d)(20\d{2})[/.-](\d{1,2})[/.-](\d{1,2})(?!\d)/))) [y, mo, d] = [+m[1], +m[2], +m[3]]
    else if ((m = s.match(/(?<!\d)(\d{1,2})[ -]([a-z]{3})[a-z]*[ -,]*(\d{4}|\d{2})(?!\d)/i)) && BLN[m[2].toLowerCase()]) [d, mo, y] = [+m[1], BLN[m[2].toLowerCase()], +m[3]]
    if (y && y < 100) y += 2000; const h = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (y > 2000 && mo >= 1 && mo <= 12 && d >= 1 && d <= new Date(y, mo, 0).getDate() && h <= hariIni) { hari = h; break }
  }
  const toko = b.slice(0, 5).find(s => (s.match(/[a-z]/gi)?.length ?? 0) >= 4 && !/^(jl|jalan|telp|npwp|struk|nota|no\b|tanggal)/i.test(s)) ?? '', t = teks.toLowerCase()
  const kat = /spbu|pertamina|pertalite|pertamax|solar|shell|bp-?akr|vivo/.test(t) ? 'BBM' : /\btol\b|jasa ?marga|gerbang|e-?toll/.test(t) ? 'Tol dan parkir' : /parkir/.test(t) ? 'Tol dan parkir' : /hotel|penginapan|homestay/.test(t) ? 'Penginapan' : /gojek|grab|taksi|taxi|kereta|\bkai\b|tiket|airlines|damri/.test(t) ? 'Transportasi' : /resto|warung|cafe|kopi|makan|rumah makan|nasi|bakery/.test(t) ? 'Makan' : ''
  return { total, hari, toko: toko.replace(/[^\p{L}\p{N} .,&'()/-]/gu, '').trim().slice(0, 60), kat }
}
