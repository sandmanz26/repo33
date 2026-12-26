import { dari, geser, selisih, tambahBulan, ymd } from './format'
/* Hitungan untuk alat-alat kecil. Semuanya tanpa tampilan supaya bisa diuji. */

/* ---- Acak ---- */
/** Bilangan bulat 0..n-1 yang benar-benar rata. Sisa bagi biasa membuat angka kecil sedikit lebih sering keluar. */
export function acak(n: number) { const maks = Math.floor(2 ** 32 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= maks); return a[0] % n }
export function kocok<T>(l: readonly T[]) { const o = [...l]; for (let i = o.length - 1; i > 0; i--) { const j = acak(i + 1); [o[i], o[j]] = [o[j], o[i]] } return o }
/** Selisih anggota antartim paling banyak satu. */
export const bagiTim = <T,>(l: readonly T[], n: number) => { const o: T[][] = Array.from({ length: n }, () => []); kocok(l).forEach((x, i) => o[i % n].push(x)); return o }

const HURUF = { kecil: 'abcdefghijkmnopqrstuvwxyz', besar: 'ABCDEFGHJKLMNPQRSTUVWXYZ', angka: '23456789', simbol: '!@#$%&*?-+=' }
export interface AturSandi { n: number; besar: boolean; angka: boolean; simbol: boolean }
/** Tiap jenis yang dipilih pasti muncul. Huruf yang mudah tertukar (l, 1, I, O, 0) tidak dipakai. */
export function buatSandi({ n, ...o }: AturSandi) { const j = [HURUF.kecil, ...(['besar', 'angka', 'simbol'] as const).filter(k => o[k]).map(k => HURUF[k])], semua = j.join(''), ambil = (s: string) => s[acak(s.length)]; return kocok([...j.map(ambil), ...Array.from({ length: Math.max(0, n - j.length) }, () => ambil(semua))]).join('') }
export const bitSandi = ({ n, besar, angka, simbol }: AturSandi) => n * Math.log2(25 + (besar ? 24 : 0) + (angka ? 8 : 0) + (simbol ? 11 : 0))

/* ---- Tanggal ---- */
/** Umur kalender: tahun, bulan, lalu sisa hari. */
export function umur(lahir: string, kini = ymd()) {
  const h = dari(lahir).getDate(); let bln = (dari(kini).getFullYear() - dari(lahir).getFullYear()) * 12 + dari(kini).getMonth() - dari(lahir).getMonth(); if (tambahBulan(lahir, bln, h) > kini) bln--
  const thn = Math.floor(bln / 12); let ultah = tambahBulan(lahir, thn * 12, h); if (ultah < kini) ultah = tambahBulan(lahir, (thn + 1) * 12, h)
  return { thn, bln: bln % 12, hari: selisih(tambahBulan(lahir, bln, h), kini), total: selisih(lahir, kini), ultah, ke: Math.round(dari(ultah).getFullYear() - dari(lahir).getFullYear()) }
}
export const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'] as const, HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const
const NEPTU_HARI = [5, 4, 3, 7, 8, 6, 9], NEPTU_PASAR = [5, 9, 7, 4, 8]
/** Patokannya 17 Agustus 1945, Jumat Legi. */
export function weton(s: string) { const h = dari(s).getDay(), p = ((selisih('1945-08-17', s) % 5) + 5) % 5; return { hari: HARI[h], pasaran: PASARAN[p], neptu: NEPTU_HARI[h] + NEPTU_PASAR[p] } }
/** Hari wafat dihitung sebagai hari pertama. */
export const SELAMATAN = [['3 hari', 2], ['7 hari', 6], ['40 hari', 39], ['100 hari', 99], ['Pendhak 1', 353], ['Pendhak 2', 707], ['1000 hari', 999]] as const
export const selamatan = (s: string) => SELAMATAN.map(([n, d]) => ({ n, tgl: geser(s, d) }))
const fHijriah = new Intl.DateTimeFormat('id-ID-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }), BULAN_H = ['Muharam', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah']
export function hijriah(s: string) { const p = Object.fromEntries(fHijriah.formatToParts(dari(s)).map(x => [x.type, x.value])); return `${p.day} ${BULAN_H[Number(p.month) - 1]} ${parseInt(p.year)} H` }

/* ---- Satuan ---- */
export const SATUAN: Record<string, { nama: string; isi: [string, string, number][] }> = {
  panjang: { nama: 'Panjang', isi: [['cm', 'cm', .01], ['m', 'meter', 1], ['km', 'km', 1000], ['mm', 'mm', .001], ['inci', 'inci', .0254], ['kaki', 'kaki (ft)', .3048], ['yard', 'yard', .9144], ['mil', 'mil', 1609.344]] },
  berat: { nama: 'Berat', isi: [['kg', 'kg', 1], ['g', 'gram', .001], ['ons', 'ons', .1], ['kuintal', 'kuintal', 100], ['ton', 'ton', 1000], ['mg', 'mg', 1e-6], ['pon', 'pon (lb)', .45359237], ['oz', 'ounce (oz)', .028349523125]] },
  luas: { nama: 'Luas', isi: [['m2', 'm²', 1], ['ha', 'hektare', 10000], ['are', 'are', 100], ['tumbak', 'tumbak (ubin)', 14.0625], ['km2', 'km²', 1e6], ['ft2', 'ft²', .09290304], ['acre', 'acre', 4046.8564224]] },
  isi: { nama: 'Isi', isi: [['l', 'liter', 1], ['ml', 'ml (cc)', .001], ['sdm', 'sendok makan', .015], ['sdt', 'sendok teh', .005], ['cup', 'cup', .24], ['galon', 'galon air (19 L)', 19], ['usgal', 'galon AS', 3.785411784], ['m3', 'm³', 1000]] },
  laju: { nama: 'Kecepatan', isi: [['kmj', 'km/jam', 1], ['ms', 'm/detik', 3.6], ['mph', 'mil/jam', 1.609344], ['knot', 'knot', 1.852]] },
  data: { nama: 'Data', isi: [['mb', 'MB', 1], ['gb', 'GB', 1000], ['tb', 'TB', 1e6], ['kb', 'KB', .001], ['mbit', 'megabit', .125]] },
  suhu: { nama: 'Suhu', isi: [['c', '°C', 0], ['f', '°F', 0], ['k', 'kelvin', 0]] },
}
const keC: Record<string, (x: number) => number> = { c: x => x, f: x => (x - 32) / 1.8, k: x => x - 273.15 }, dariC: Record<string, (x: number) => number> = { c: x => x, f: x => x * 1.8 + 32, k: x => x + 273.15 }
export const ubahSatuan = (jns: string, v: number, a: string, b: string) => { if (jns === 'suhu') return dariC[b](keC[a](v)); const f = (x: string) => SATUAN[jns].isi.find(y => y[0] === x)![2]; return (v * f(a)) / f(b) }
/** Enam angka penting, tanpa 0,30000000000000004. */
export const rapi = (n: number) => { const a = Math.abs(n); return a && (a >= 1e15 || a < 1e-6) ? n.toExponential(4).replace('.', ',') : new Intl.NumberFormat('id-ID', { maximumFractionDigits: a >= 1000 ? 2 : a >= 1 ? 4 : 8, maximumSignificantDigits: a >= 1e5 ? undefined : 6 }).format(n) }

/* ---- Uang ---- */
/** Diskon bertingkat: "50% + 20%" memotong sisanya, jadi 60%, bukan 70%. */
export const potong = (harga: number, d: number[]) => Math.round(d.reduce((a, x) => a * (1 - Math.min(100, x) / 100), harga))
export const PECAHAN = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100]
/** Tarif PLN rumah tangga, Oktober sampai Desember 2026. */
export const TARIF: [number, string][] = [[415, '450 VA subsidi'], [605, '900 VA subsidi'], [1352, '900 VA'], [1444.7, '1.300 dan 2.200 VA'], [1699.53, '3.500 VA ke atas']]
export const kwhBulan = (watt: number, jam: number, n = 1) => (watt * jam * n * 30) / 1000
export const ongkosBensin = (o: { km: number; irit: number; harga: number; pp: boolean; lain: number; orang: number }) => { const km = o.km * (o.pp ? 2 : 1), liter = o.irit ? km / o.irit : 0, bensin = liter * o.harga, total = bensin + o.lain; return { km, liter, bensin, total, tiap: total / Math.max(1, o.orang) } }
export interface Utang { id: string; nama: string; arah: 'dia' | 'aku'; n: number; bayar: number; ket: string; tgl: string }
export const sisaUtang = (u: Utang) => Math.max(0, u.n - u.bayar)

/* ---- Rumah ---- */
export const kalengCat = (o: { p: number; l: number; t: number; bukaan: number; lapis: number; sebar: number }) => { const luas = Math.max(0, 2 * (o.p + o.l) * o.t - o.bukaan); return { luas, liter: (luas * o.lapis) / (o.sebar || 10) } }
/** Cadangan dihitung untuk potongan dan yang pecah. */
export const butuhKeramik = (o: { p: number; l: number; kp: number; kl: number; dus: number; cadang: number }) => { const luas = o.p * o.l, buah = Math.ceil((luas / ((o.kp * o.kl) / 1e4)) * (1 + o.cadang / 100) - 1e-9); return { luas, buah, dus: Math.ceil(buah / Math.max(1, o.dus)) } }

/* ---- Badan ---- */
/** Ambang Kementerian Kesehatan untuk orang dewasa Indonesia. */
export function bmi(kg: number, cm: number) { const m = cm / 100, v = kg / (m * m); return { v, kat: v < 17 ? 'Sangat kurus' : v < 18.5 ? 'Kurus' : v <= 25 ? 'Normal' : v <= 27 ? 'Gemuk' : 'Obesitas', dari: 18.5 * m * m, ke: 25 * m * m } }
export const ipk = (l: { sks: number; n: number }[]) => { const s = l.reduce((a, x) => a + x.sks, 0); return { sks: s, v: s ? l.reduce((a, x) => a + x.sks * x.n, 0) / s : 0 } }

/* ---- Teks ---- */
export const nomorWa = (s: string) => { const plus = s.trim().startsWith('+'), d = s.replace(/\D/g, ''); const n = plus ? d : d.startsWith('00') ? d.slice(2) : d.startsWith('0') ? '62' + d.slice(1) : d.startsWith('8') ? '62' + d : d; const b = n.replace(/^620/, '62'); return b.length >= 9 && b.length <= 15 ? b : '' }
export const hitungTeks = (s: string) => { const kata = s.match(/[\p{L}\p{N}]+(?:[-'’.,][\p{L}\p{N}]+)*/gu)?.length ?? 0; return { huruf: [...s].length, tanpaSpasi: [...s.replace(/\s/g, '')].length, kata, kalimat: s.split(/[.!?]+(?=\s|$)|\n+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length, baris: s ? s.split('\n').length : 0, menit: kata / 200 } }
const JUDUL_KECIL = new Set('di ke dari dan atau yang untuk pada dengan dalam oleh tentang bagi serta'.split(' '))
export const UBAH_TEKS = {
  besar: ['HURUF BESAR', (s: string) => s.toLocaleUpperCase('id')], kecil: ['huruf kecil', (s: string) => s.toLocaleLowerCase('id')],
  kalimat: ['Awal kalimat', (s: string) => s.toLocaleLowerCase('id').replace(/(^|[.!?]\s+|\n\s*)(\p{L})/gu, (_, a, b) => a + b.toLocaleUpperCase('id'))],
  judul: ['Judul Tulisan', (s: string) => s.toLocaleLowerCase('id').replace(/\p{L}[\p{L}\p{N}'’]*/gu, (w, i: number) => (i && JUDUL_KECIL.has(w) ? w : w[0].toLocaleUpperCase('id') + w.slice(1)))],
  rapat: ['Rapikan spasi', (s: string) => s.replace(/[^\S\n]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim()],
  sambung: ['Sambung baris', (s: string) => s.replace(/-\n(?=\p{Ll})/gu, '').split(/\n\s*\n/).map(p => p.replace(/\s*\n\s*/g, ' ').trim()).join('\n\n')],
  unik: ['Buang baris kembar', (s: string) => [...new Set(s.split('\n'))].join('\n')], urut: ['Urutkan A–Z', (s: string) => s.split('\n').filter(x => x.trim()).sort((a, b) => a.localeCompare(b, 'id', { numeric: true })).join('\n')],
} as const satisfies Record<string, readonly [string, (s: string) => string]>

/* ---- Foto ---- */
export type Petak = [number, number, number, number]
/** Letak foto di kolase, sebagai bagian 0..1 dari bidangnya: x, y, lebar, tinggi. */
export const KOLASE: Record<number, Petak[][]> = {
  2: [[[0, 0, .5, 1], [.5, 0, .5, 1]], [[0, 0, 1, .5], [0, .5, 1, .5]], [[0, 0, .66, 1], [.66, 0, .34, 1]]],
  3: [[[0, 0, 1, .55], [0, .55, .5, .45], [.5, .55, .5, .45]], [[0, 0, .55, 1], [.55, 0, .45, .5], [.55, .5, .45, .5]], [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]], [[0, 0, 1, 1 / 3], [0, 1 / 3, 1, 1 / 3], [0, 2 / 3, 1, 1 / 3]]],
  4: [[[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]], [[0, 0, 1, .6], [0, .6, 1 / 3, .4], [1 / 3, .6, 1 / 3, .4], [2 / 3, .6, 1 / 3, .4]], [[0, 0, .6, 1], [.6, 0, .4, 1 / 3], [.6, 1 / 3, .4, 1 / 3], [.6, 2 / 3, .4, 1 / 3]]],
  5: [[[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, 1 / 3, .5], [1 / 3, .5, 1 / 3, .5], [2 / 3, .5, 1 / 3, .5]], [[0, 0, .6, .6], [.6, 0, .4, .3], [.6, .3, .4, .3], [0, .6, .5, .4], [.5, .6, .5, .4]]],
  6: [[[0, 0, 1 / 3, .5], [1 / 3, 0, 1 / 3, .5], [2 / 3, 0, 1 / 3, .5], [0, .5, 1 / 3, .5], [1 / 3, .5, 1 / 3, .5], [2 / 3, .5, 1 / 3, .5]], [[0, 0, .5, 1 / 3], [.5, 0, .5, 1 / 3], [0, 1 / 3, .5, 1 / 3], [.5, 1 / 3, .5, 1 / 3], [0, 2 / 3, .5, 1 / 3], [.5, 2 / 3, .5, 1 / 3]]],
}
export const heks = (r: number, g: number, b: number) => '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('').toUpperCase()
/** Warna yang paling banyak, dikelompokkan kasar supaya dua biru yang mirip tidak dihitung terpisah. */
export function warnaUtama(px: Uint8ClampedArray, n = 6) {
  const m = new Map<number, [number, number, number, number]>(); for (let i = 0; i < px.length; i += 4) { if (px[i + 3] < 128) continue; const k = (px[i] >> 5) * 64 + (px[i + 1] >> 5) * 8 + (px[i + 2] >> 5), x = m.get(k) ?? [0, 0, 0, 0]; x[0] += px[i]; x[1] += px[i + 1]; x[2] += px[i + 2]; x[3]++; m.set(k, x) }
  const o: number[][] = []; for (const [r, g, b, c] of [...m.values()].sort((a, b) => b[3] - a[3])) { const w = [r / c, g / c, b / c]; if (o.every(v => Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2]) > 48)) o.push(w); if (o.length === n) break } return o.map(([r, g, b]) => heks(r, g, b))
}
