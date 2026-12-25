import { ctx2d, kanvas } from './image'
import type { Titik } from './geo'
import { koordinat } from './geo'
import { dari, ymd } from './format'

const p2 = (n: number) => String(n).padStart(2, '0')
export const waktuCap = (t: number) => { const d = new Date(t); return { jam: `${p2(d.getHours())}.${p2(d.getMinutes())}`, detik: p2(d.getSeconds()), hari: dari(ymd(d)).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), zona: `GMT${d.getTimezoneOffset() <= 0 ? '+' : '-'}${Math.abs(d.getTimezoneOffset() / 60)}` } }
/** Lokasi yang sudah lama tidak diperbarui tidak boleh dicap seolah-olah lokasi sekarang. */
export const lokasiCap = (p: Titik | null, t: number) => (!p || t - p.t > 120_000 ? 'Lokasi tidak didapat' : `${koordinat(p)} (±${Math.max(1, Math.round(p.acc))} m)`)
/** Membubuhkan pita keterangan di bawah foto. Baris pertama ditebalkan. */
export function capFoto(src: HTMLCanvasElement, t: number, baris: string[], logo?: CanvasImageSource & { width: number; height: number }) {
  const c = kanvas(src.width, src.height), x = ctx2d(c), W = c.width, H = c.height, u = Math.min(W, H * 1.1) / 100, F = '"Schibsted Grotesk Variable", system-ui, sans-serif', w = waktuCap(t), tepi = 3.2 * u
  x.drawImage(src, 0, 0); x.textBaseline = 'alphabetic'
  const isi = [`${w.hari}`, ...baris.filter(Boolean)], uk = 2.75 * u, lh = uk * 1.36, kiri = tepi + 23 * u, maks = W - kiri - tepi - (logo ? 17 * u : 0), jadi: { s: string; b: boolean }[] = []
  for (const [i, s] of isi.entries()) { x.font = `${i === 1 ? 700 : 500} ${uk}px ${F}`; let l = ''; for (const k of s.split(' ')) { const n = l ? l + ' ' + k : k; if (l && x.measureText(n).width > maks) { jadi.push({ s: l, b: i === 1 }); l = k } else l = n } jadi.push({ s: l, b: i === 1 }) }
  const L = jadi.slice(0, 9), h = Math.max(L.length * lh + tepi * 1.5, 15 * u), y0 = H - h, g = x.createLinearGradient(0, y0 - 9 * u, 0, y0); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, 'rgb(0 0 0 / .62)')
  x.fillStyle = g; x.fillRect(0, y0 - 9 * u, W, 9 * u); x.fillStyle = 'rgb(0 0 0 / .62)'; x.fillRect(0, y0, W, h)
  x.fillStyle = '#fff'; x.font = `800 ${8.6 * u}px ${F}`; x.fillText(w.jam, tepi, y0 + 7 * u, 20 * u); x.font = `500 ${2.3 * u}px ${F}`; x.fillText(`${w.detik} detik, ${w.zona}`, tepi, y0 + 10.6 * u, 20 * u)
  x.fillStyle = '#f4bb24'; x.fillRect(tepi + 20.8 * u, y0 + .6 * u, .55 * u, h - tepi - .2 * u); x.fillStyle = '#fff'
  L.forEach((l, i) => { x.font = `${l.b ? 700 : 500} ${uk}px ${F}`; x.fillText(l.s, kiri, y0 + uk * 1.05 + i * lh, W - kiri - tepi) })
  if (logo) { const s = Math.min((15 * u) / logo.width, (h - tepi * 1.4) / logo.height); x.drawImage(logo, W - tepi - logo.width * s, y0 + (h - tepi - logo.height * s) / 2, logo.width * s, logo.height * s) }
  return c
}
