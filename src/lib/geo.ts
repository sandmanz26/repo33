/* Hitungan lokasi. Angka acuan dan sumbernya ada di docs/RISET-MOBILE.md. */
const R = 6371008.8, A = 6378137, E2 = 0.00669437999014, rad = Math.PI / 180
export interface Titik { t: number; lat: number; lon: number; /** radius galat, meter */ acc: number; alt?: number; v?: number; /** titik pertama setelah sinyal hilang atau jeda */ putus?: boolean }
export type LL = Pick<Titik, 'lat' | 'lon'>

export function jarak(a: LL, b: LL) {
  const f = Math.sin(((b.lat - a.lat) * rad) / 2), g = Math.sin(((b.lon - a.lon) * rad) / 2)
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(f * f + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * g * g)))
}
/** Meter timur dan utara dari titik acuan, memakai bentuk bumi yang sebenarnya (elipsoid), bukan bola. */
export function keMeter(p: LL, o: LL): [number, number] {
  const s = Math.sin(o.lat * rad), w = 1 - E2 * s * s
  return [(A / Math.sqrt(w)) * Math.cos(o.lat * rad) * (p.lon - o.lon) * rad, ((A * (1 - E2)) / w ** 1.5) * (p.lat - o.lat) * rad]
}
const tengah = (ps: LL[]) => ({ lat: ps.reduce((a, p) => a + p.lat, 0) / ps.length, lon: ps.reduce((a, p) => a + p.lon, 0) / ps.length })
export function luas(ps: LL[]) {
  if (ps.length < 3) return 0
  const o = tengah(ps), m = ps.map(p => keMeter(p, o))
  return Math.abs(m.reduce((a, [x, y], i) => { const [u, v] = m[(i + 1) % m.length]; return a + x * v - u * y }, 0)) / 2
}
export function keliling(ps: LL[]) { const o = tengah(ps), m = ps.map(p => keMeter(p, o)); return m.length < 2 ? 0 : m.reduce((a, [x, y], i) => { const [u, v] = m[(i + 1) % m.length]; return a + Math.hypot(u - x, v - y) }, 0) }
/** Perkiraan galat luas dari galat tiap sudut. Turunan rumus tali sepatu; tiap sudut dianggap meleset sendiri-sendiri. */
export function galatLuas(ps: (LL & { acc?: number })[]) {
  if (ps.length < 3) return 0
  const o = tengah(ps), m = ps.map(p => keMeter(p, o)), n = m.length
  return Math.sqrt(m.reduce((a, _, i) => { const [x0, y0] = m[(i + n - 1) % n], [x1, y1] = m[(i + 1) % n], s = (ps[i].acc ?? 5) / 1.515; return a + (((x1 - x0) ** 2 + (y1 - y0) ** 2) * s * s) / 4 }, 0))
}
/** Garis batas yang saling memotong membuat luasnya tidak berarti. */
export function berpotongan(ps: LL[]) {
  if (ps.length < 4) return false
  const o = tengah(ps), m = ps.map(p => keMeter(p, o)), n = m.length
  const k = (a: number[], b: number[], c: number[]) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]))
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; const [a, b, c, d] = [m[i], m[(i + 1) % n], m[j], m[(j + 1) % n]]; if (k(a, b, c) * k(a, b, d) < 0 && k(c, d, a) * k(c, d, b) < 0) return true }
  return false
}

/* ---- Penyaring rute. GPS yang diam pun bergoyang beberapa meter; kalau semua goyangan dijumlah, jaraknya bisa berlipat. ---- */
export type Gerak = 'jalan' | 'lari' | 'sepeda' | 'kendaraan'
const LAJU: Record<Gerak, number> = { jalan: 4, lari: 8, sepeda: 20, kendaraan: 45 }
export class Rute {
  jarak = 0; waktuGerak = 0; naik = 0; puncak = 0
  titik: Titik[] = []
  private jangkar: Titik | null = null; private terakhir: Titik | null = null; private alt: number[] = []; private altAcuan: number | null = null; private celah = false; private tolak = 0
  constructor(public gerak: Gerak) {}
  /** Tidak menghitung perpindahan selama jeda. */
  jeda() { this.celah = true }
  /** Setelah dimuat dari simpanan: titik berikutnya menyambung titik terakhir, bukan potongan baru. */
  sambung() { this.jangkar = this.terakhir = this.titik.at(-1) ?? null }
  tambah(p: Titik): boolean {
    const maks = this.gerak === 'kendaraan' ? 30 : 20, l = this.terakhir
    if (!(p.acc <= maks) || (l && p.t <= l.t)) return false
    if (l && p.t - l.t > 30_000) this.celah = true
    if (l && !this.celah) {
      const v = jarak(l, p) / ((p.t - l.t) / 1000)
      if (v > LAJU[this.gerak] * 1.5 && ++this.tolak < 5) return false // Lompatan sesaat dibuang. Lima kali berturut-turut berarti memang pindah.
    }
    if (this.tolak >= 5) this.celah = true
    this.tolak = 0
    this.tinggi(p)
    if (!this.jangkar || this.celah) { p = { ...p, putus: this.titik.length > 0 }; this.jangkar = this.terakhir = p; this.titik.push(p); this.celah = false; return true }
    const v = p.v ?? jarak(l!, p) / ((p.t - l!.t) / 1000)
    if (v >= .5) this.waktuGerak += (p.t - l!.t) / 1000
    if (v <= LAJU[this.gerak] * 1.2) this.puncak = Math.max(this.puncak, p.v ?? 0)
    this.terakhir = p
    const d = jarak(this.jangkar, p)
    if (d < Math.max(this.gerak === 'kendaraan' ? 10 : 5, p.acc)) return false
    this.jarak += d; this.jangkar = p; this.titik.push(p); return true
  }
  private tinggi(p: Titik) {
    if (p.alt === undefined) return
    this.alt.push(p.alt); if (this.alt.length > 5) this.alt.shift(); if (this.alt.length < 5) return
    const m = [...this.alt].sort((a, b) => a - b)[2]; this.altAcuan ??= m
    if (Math.abs(m - this.altAcuan) >= 5) { if (m > this.altAcuan) this.naik += m - this.altAcuan; this.altAcuan = m }
  }
}

/** Waktu tiap kilometer, tanpa jeda. Batas kilometer ditaksir di antara dua titik. Kilometer terakhir bisa kurang dari 1 km. */
export function perKm(ps: Titik[]): { km: number; detik: number }[] {
  const o: { km: number; detik: number }[] = []; let d = 0, t = 0
  for (let i = 1; i < ps.length; i++) {
    if (ps[i].putus) continue
    let s = jarak(ps[i - 1], ps[i]), w = (ps[i].t - ps[i - 1].t) / 1000
    while (d + s >= 1000) { const f = (1000 - d) / s; o.push({ km: 1, detik: t + w * f }); s *= 1 - f; w *= 1 - f; d = t = 0 }
    d += s; t += w
  }
  if (d > 50) o.push({ km: d / 1000, detik: t }); return o
}

const esc = (s: string) => s.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]!)
export function gpx(nama: string, ps: Titik[]) {
  const seg: Titik[][] = []; for (const p of ps) { if (p.putus || !seg.length) seg.push([]); seg.at(-1)!.push(p) }
  return new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Laci" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(nama)}</name>${seg.map(s => `<trkseg>${s.map(p => `<trkpt lat="${p.lat.toFixed(7)}" lon="${p.lon.toFixed(7)}">${p.alt === undefined ? '' : `<ele>${p.alt.toFixed(1)}</ele>`}<time>${new Date(p.t).toISOString()}</time></trkpt>`).join('')}</trkseg>`).join('')}</trk></gpx>`], { type: 'application/gpx+xml' })
}
export const kml = (nama: string, ps: LL[], bidang = true) => {
  const k = (bidang ? [...ps, ps[0]] : ps).map(p => `${p.lon.toFixed(7)},${p.lat.toFixed(7)},0`).join(' ')
  return new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>${esc(nama)}</name>${bidang ? `<Polygon><outerBoundaryIs><LinearRing><coordinates>${k}</coordinates></LinearRing></outerBoundaryIs></Polygon>` : `<LineString><coordinates>${k}</coordinates></LineString>`}</Placemark></Document></kml>`], { type: 'application/vnd.google-earth.kml+xml' })
}
export const kmlTitik = (nama: string, ps: (LL & { nama: string; ket: string })[]) => new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n<kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${esc(nama)}</name>${ps.map(p => `<Placemark><name>${esc(p.nama)}</name><description>${esc(p.ket)}</description><Point><coordinates>${p.lon.toFixed(7)},${p.lat.toFixed(7)},0</coordinates></Point></Placemark>`).join('')}</Document></kml>`], { type: 'application/vnd.google-earth.kml+xml' })

export const koordinat = (p: LL) => `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)}`
export const tautanPeta = (p: LL) => `https://www.google.com/maps?q=${p.lat.toFixed(6)},${p.lon.toFixed(6)}`
export const jarakTeks = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(m < 1e5 ? 2 : 0).replace('.', ',')} km`)

/** Arah dari a ke b, derajat dari utara sejati. */
export const arah = (a: LL, b: LL) => { const f = a.lat * rad, g = b.lat * rad, d = (b.lon - a.lon) * rad; return (Math.atan2(Math.sin(d), Math.cos(f) * Math.tan(g) - Math.sin(f) * Math.cos(d)) / rad + 360) % 360 }
export const KABAH = { lat: 21.4225, lon: 39.8262 }
export const kiblat = (p: LL) => arah(p, KABAH)
/** Deklinasi magnetik di Indonesia (pencocokan WMM2025, galat ≤0,3°, 2026–2029). Di luar Indonesia tidak berlaku. */
export function deklinasi(p: LL, d = new Date()) {
  if (p.lat < -12 || p.lat > 7 || p.lon < 94 || p.lon > 142) return 0
  const u = (p.lon - 118) / 23, v = (p.lat + 2.5) / 8.5, t = Math.min(3, d.getFullYear() + d.getMonth() / 12 - 2027)
  return .2455 - .9815 * v - .2297 * v * v + .0279 * v ** 3 - .692 * u - 1.0327 * u * v + .1605 * u * v * v + .8358 * u * u + .4605 * u * u * v + 2.6122 * u ** 3 - .0242 * t - .0724 * t * u - .006 * t * v + .0226 * t * u * u
}
export const MATA = ['utara', 'timur laut', 'timur', 'tenggara', 'selatan', 'barat daya', 'barat', 'barat laut'] as const
export const mataAngin = (d: number) => MATA[Math.round((((d % 360) + 360) % 360) / 45) % 8]
