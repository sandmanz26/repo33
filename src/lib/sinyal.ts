/* Pengolahan sinyal untuk pengukur bising, detak jantung, dengkur, dan waterpas. Angka acuan ada di docs/RISET-MOBILE.md. */

/* ---- Bising: bobot A (IEC 61672) ---- */
export const bobotA = (f: number) => { const q = f * f, a = 12194 ** 2; return 20 * Math.log10((a * q * q) / ((q + 20.6 ** 2) * Math.sqrt((q + 107.7 ** 2) * (q + 737.9 ** 2)) * (q + a))) + 2 }
/** Tiga biquad hasil transformasi bilinear dari kutub analog bobot A, dinormalkan ke 0 dB di 1 kHz. */
export function sosA(fs: number) {
  const w = (f: number) => 2 * Math.PI * f, k = 2 * fs, bi = (n: number[], p1: number, p2: number) => { // penyebut (s+p1)(s+p2)
    const a = [1, p1 + p2, p1 * p2], z = (c: number[]) => [c[0] * k * k + c[1] * k + c[2], 2 * c[2] - 2 * c[0] * k * k, c[0] * k * k - c[1] * k + c[2]], N = z(n), D = z(a); return [...N, ...D].map(x => x / D[0])
  }
  const s = [bi([0, 0, 1], w(12194), w(12194)), bi([1, 0, 0], w(20.6), w(20.6)), bi([1, 0, 0], w(107.7), w(737.9))]
  const g = respons(s, 1000, fs); for (let i = 0; i < 3; i++) s[0][i] /= g
  return s
}
export function respons(sos: number[][], f: number, fs: number) {
  const o = (2 * Math.PI * f) / fs; let g = 1
  for (const [b0, b1, b2, , a1, a2] of sos) { const m = (x: number, y: number, z: number) => Math.hypot(x + y * Math.cos(o) + z * Math.cos(2 * o), y * Math.sin(o) + z * Math.sin(2 * o)); g *= m(b0, b1, b2) / m(1, a1, a2) }
  return g
}
/** Rata-rata energi, bukan rata-rata angka dB. */
export const leq = (ls: number[]) => (ls.length ? 10 * Math.log10(ls.reduce((a, l) => a + 10 ** (l / 10), 0) / ls.length) : 0)
/** Lama paparan harian yang dibolehkan, jam (Permenaker 5/2018). */
export const batasPaparan = (l: number) => 8 / 2 ** ((l - 85) / 3)
/** Titik awal sebelum dikalibrasi: Android menganjurkan bunyi 90 dB terbaca RMS 2500 dari 32768. */
export const TARA_AWAL = 112
export class Bising {
  private z: number[][]; private sos: number[][]; private e = 0; private jml = 0; private n = 0
  maks = -Infinity; pecah = false
  constructor(private fs: number, public tara: number) { this.sos = sosA(fs); this.z = this.sos.map(() => [0, 0]) }
  /** Mengolah satu potong suara, mengembalikan tingkat bunyi saat ini (respons Fast, 125 ms). */
  masuk(b: Float32Array) {
    const k = 1 - Math.exp(-1 / (.125 * this.fs)); let puncak = -Infinity
    for (let i = 0; i < b.length; i++) {
      let x = b[i]; if (Math.abs(x) > .985) this.pecah = true
      for (let j = 0; j < 3; j++) { const [b0, b1, b2, , a1, a2] = this.sos[j], z = this.z[j], y = b0 * x + z[0]; z[0] = b1 * x - a1 * y + z[1]; z[1] = b2 * x - a2 * y; x = y }
      const q = x * x; this.e += k * (q - this.e); if (this.n > this.fs * .5) this.jml += q; this.n++; if (this.e > puncak) puncak = this.e
    }
    const db = (q: number) => 10 * Math.log10(Math.max(q, 1e-12)) + this.tara
    if (this.n > this.fs * .5) this.maks = Math.max(this.maks, db(puncak)) // Setengah detik pertama berisi bunyi mikrofon menyala.
    return db(this.e)
  }
  get rata() { const m = this.n - this.fs * .5; return m > 0 && this.jml > 0 ? 10 * Math.log10(this.jml / m) + this.tara : 0 }
}

/* ---- Detak dari kamera: jari menutup lensa, senter menyala, warna berubah tipis tiap jantung memompa. ---- */
export interface Cuplik { t: number; n: number }
function biquad(x: Float64Array, c: number[]) { const [b0, b1, b2, a1, a2] = c, y = new Float64Array(x.length); let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { y[i] = b0 * x[i] + z1; z1 = b1 * x[i] - a1 * y[i] + z2; z2 = b2 * x[i] - a2 * y[i] } return y }
const butter = (fc: number, fs: number, atas: boolean) => { const w = Math.tan((Math.PI * fc) / fs), n = 1 / (1 + Math.SQRT2 * w + w * w); return atas ? [n, -2 * n, n, 2 * (w * w - 1) * n, (1 - Math.SQRT2 * w + w * w) * n] : [w * w * n, 2 * w * w * n, w * w * n, 2 * (w * w - 1) * n, (1 - Math.SQRT2 * w + w * w) * n] }
export function detak(c: Cuplik[], detik = 10): { bpm: number; mutu: number; gel: number[] } | null {
  const fs = 30, akhir = c.at(-1)?.t ?? 0, n = detik * fs; if (c.length < n * .5 || akhir - c[0].t < detik * 1000 - 40) return null
  // Waktu bingkai kamera tidak rata, jadi dicuplik ulang ke 30 Hz tetap.
  const x = new Float64Array(n); let j = 0
  for (let i = 0; i < n; i++) { const t = akhir - ((n - 1 - i) * 1000) / fs; while (j < c.length - 2 && c[j + 1].t < t) j++; const a = c[j], b = c[j + 1], u = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t || 1))); x[i] = a.n + (b.n - a.n) * u }
  const d = new Float64Array(n); for (let i = 0; i < n; i++) { let s = 0, k = 0; for (let m = Math.max(0, i - fs); m <= Math.min(n - 1, i + fs); m++) { s += x[m]; k++ } d[i] = 1 - x[i] / (s / k || 1) }
  let y: Float64Array = d; for (const f of [butter(.7, fs, true), butter(3.5, fs, false)]) y = biquad(biquad(y, f).reverse() as Float64Array, f).reverse() as Float64Array
  let e = 0; for (const v of y) e += v * v; if (!(e > 0)) return null
  const lo = Math.floor((60 * fs) / 200), hi = Math.ceil((60 * fs) / 40), r: number[] = []
  for (let l = 0; l <= hi + 1; l++) { let s = 0; for (let i = 0; i + l < n; i++) s += y[i] * y[i + l]; r[l] = s / (n - l) / (e / n) }
  const p: number[] = []; for (let l = lo; l <= hi; l++) if (r[l] > r[l - 1] && r[l] >= r[l + 1]) p.push(l); if (!p.length) return null
  const top = Math.max(...p.map(l => r[l])), l = p.find(l => r[l] >= top * .85)!, q = r[l - 1] - 2 * r[l] + r[l + 1], g = q ? (.5 * (r[l - 1] - r[l + 1])) / q : 0
  return { bpm: (60 * fs) / (l + g), mutu: r[l], gel: [...y.slice(-5 * fs)] }
}
/** Angka baru ditampilkan kalau tiga bacaan berurutan jelas dan sepakat. */
export const sepakat = (h: { bpm: number; mutu: number }[]) => { const a = h.slice(-3); if (a.length < 3 || a.some(x => x.mutu < .8)) return null; const b = a.map(x => x.bpm).sort((x, y) => x - y); return b[2] - b[0] <= 5 ? Math.round(b[1]) : null }

/* ---- Dengkur ---- */
export interface Kejadian { t: number; lama: number; puncak: number; /** bagian energi di 80–800 Hz */ rendah: number }
/** Bunyi yang menonjol 10 dB di atas suasana kamar selama 0,3–3,5 detik. */
export class PendengarTidur {
  private lantai: number[] = []; private aktif: { t: number; akhir: number; puncak: number; r: number; n: number } | null = null
  kejadian: Kejadian[] = []
  get dasar() { const s = [...this.lantai].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length * .15)] : -90 }
  private d = -90; private i = 0
  /** Satu bingkai 50 ms: waktu (ms), tingkat (dB), bagian energi rendah. */
  masuk(t: number, db: number, rendah: number): Kejadian | null {
    this.lantai.push(db); if (this.lantai.length > 6000) this.lantai.shift(); if (this.i++ % 100 === 0) this.d = this.dasar
    if (this.lantai.length < 100) return null
    const a = this.aktif
    if (db > this.d + 10) { if (a) { a.akhir = t; a.puncak = Math.max(a.puncak, db); a.r += rendah; a.n++ } else this.aktif = { t, akhir: t, puncak: db, r: rendah, n: 1 } }
    else if (a && t - a.akhir > 200) { this.aktif = null; const lama = (a.akhir - a.t + 50) / 1000; if (lama >= .3) { const k = { t: a.t, lama, puncak: a.puncak - this.d, rendah: a.r / a.n }; this.kejadian.push(k); return k } }
    return null
  }
}
/** Dengkur berulang seirama napas: minimal empat bunyi rendah berjarak 2–7,5 detik yang jaraknya mirip. Selain itu dianggap bunyi lain. */
export function kelompokDengkur(ks: Kejadian[]): { mulai: number; akhir: number; n: number }[] {
  const calon = ks.filter(k => k.rendah > .6 && k.lama <= 3.5), out: { mulai: number; akhir: number; n: number }[] = []; let g: Kejadian[] = []
  const tutup = () => { if (g.length >= 4) { const d = g.slice(1).map((k, i) => k.t - g[i].t), m = d.reduce((a, b) => a + b, 0) / d.length, cv = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / d.length) / m; if (cv < .3) out.push({ mulai: g[0].t, akhir: g.at(-1)!.t + g.at(-1)!.lama * 1000, n: g.length }) } g = [] }
  for (const k of calon) { if (g.length) { const j = k.t - g.at(-1)!.t; if (j < 2000) continue; if (j > 7500) tutup() } g.push(k) }
  tutup(); return out
}

/* ---- Waterpas ---- */
const der = 180 / Math.PI
/** Dari percepatan (termasuk gravitasi). datar: miring dari meja rata. tepi: putaran saat HP berdiri. */
export const sudut = (x: number, y: number, z: number) => ({ datar: Math.atan2(Math.hypot(x, y), Math.abs(z)) * der, x: Math.atan2(x, Math.hypot(y, z)) * der, y: Math.atan2(y, Math.hypot(x, z)) * der, tepi: Math.atan2(x, y) * der, rebah: Math.abs(z) > 7 })
/** Dua bacaan di permukaan yang sama, HP diputar 180° di antaranya. Tidak perlu permukaan yang rata. */
export const taraBalik = (a: number, b: number) => ({ bias: (a + b) / 2, asli: (a - b) / 2 })
export const persen = (d: number) => 100 * Math.tan(d / der)
/** Tinggi benda dari sudut ke puncak dan ke kaki, dilihat dari jarak tertentu. Kaki di bawah mata bernilai negatif. */
export const tinggiBenda = (jarak: number, puncak: number, kaki: number) => jarak * (Math.tan(puncak / der) - Math.tan(kaki / der))

/* ---- Ukur dari foto: bidang foto ke milimeter lewat empat sudut benda acuan. ---- */
export type P2 = [number, number]
export function petaBidang(px: P2[], mm: P2[]): number[] | null {
  const M = px.flatMap(([x, y], i) => { const [X, Y] = mm[i]; return [[x, y, 1, 0, 0, 0, -X * x, -X * y, X], [0, 0, 0, x, y, 1, -Y * x, -Y * y, Y]] })
  for (let c = 0; c < 8; c++) { let p = c; for (let r = c + 1; r < 8; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; if (Math.abs(M[p][c]) < 1e-9) return null; [M[c], M[p]] = [M[p], M[c]]; for (let r = 0; r < 8; r++) if (r !== c) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k < 9; k++) M[r][k] -= f * M[c][k] } }
  return [...M.map((r, i) => r[8] / r[i]), 1]
}
export const petakan = (h: number[], [x, y]: P2): P2 => { const w = h[6] * x + h[7] * y + h[8]; return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w] }
export const ACUAN = { kartu: { nama: 'Kartu ATM', w: 85.6, h: 53.98 }, a4: { nama: 'Kertas A4', w: 297, h: 210 }, uang: { nama: 'Uang Rp100.000', w: 151, h: 65 } } as const
/** Panjang garis dan rentang galatnya bila tiap titik (acuan maupun ujung garis) meleset sekian piksel. Turunan numerik, bukan persen tebakan. */
export function ukurGaris(acu: P2[], mm: P2[], a: P2, b: P2, meleset: number): { mm: number; galat: number } | null {
  const hit = (q: P2[], a: P2, b: P2) => { const h = petaBidang(q, mm); if (!h) return NaN; const [x, y] = petakan(h, a), [u, v] = petakan(h, b); return Math.hypot(u - x, v - y) }, d0 = hit(acu, a, b); if (!isFinite(d0)) return null
  let s = 0; const titik = [...acu, a, b]
  for (let i = 0; i < 6; i++) for (const k of [0, 1]) { const t = titik.map(p => [...p] as P2); t[i][k] += meleset; s += (hit(t.slice(0, 4), t[4], t[5]) - d0) ** 2 }
  return { mm: d0, galat: Math.sqrt(s) }
}
