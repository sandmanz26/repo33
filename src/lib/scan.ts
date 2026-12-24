import { ctx2d, kanvas, ubahUkuran } from './image'
export type Titik = [number, number]
/** kiri-atas, kanan-atas, kanan-bawah, kiri-bawah; koordinat 0..1 */
export type Sudut = [Titik, Titik, Titik, Titik]
export const SUDUT_AWAL: Sudut = [[.06, .06], [.94, .06], [.94, .94], [.06, .94]]

function kabur(a: Float32Array, w: number, h: number, r: number) {
  const o = new Float32Array(a.length), t = new Float32Array(a.length)
  for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x <= r; x++) s += a[y * w + Math.min(w - 1, Math.max(0, x))]; for (let x = 0; x < w; x++) { t[y * w + x] = s / (2 * r + 1); s += a[y * w + Math.min(w - 1, x + r + 1)] - a[y * w + Math.max(0, x - r)] } }
  for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y <= r; y++) s += t[Math.min(h - 1, Math.max(0, y)) * w + x]; for (let y = 0; y < h; y++) { o[y * w + x] = s / (2 * r + 1); s += t[Math.min(h - 1, y + r + 1) * w + x] - t[Math.max(0, y - r) * w + x] } }
  return o
}
export function abu(d: Uint8ClampedArray) { const g = new Float32Array(d.length / 4); for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return g }

const luas = (q: Sudut) => Math.abs(q.reduce((s, [x, y], i) => { const [a, b] = q[(i + 1) % 4]; return s + x * b - a * y }, 0)) / 2
const cembung = (q: Sudut) => { let s = 0; for (let i = 0; i < 4; i++) { const [a, b, c] = [q[i], q[(i + 1) % 4], q[(i + 2) % 4]]; const z = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]); if (!z || (s && Math.sign(z) !== s)) return false; s = Math.sign(z) } return true }

/** Kertas biasanya bidang terang terbesar. Ambang Otsu → komponen terbesar → empat titik terluar. */
export function cariTepi(g0: Float32Array, w: number, h: number): Sudut | null {
  const g = kabur(g0, w, h, 2), hist = new Array(256).fill(0); for (const v of g) hist[Math.min(255, Math.max(0, v | 0))]++
  let sum = 0; hist.forEach((c, i) => (sum += c * i)); let wb = 0, sb = 0, best = 0, th = 128
  for (let i = 0; i < 256; i++) { wb += hist[i]; if (!wb) continue; const wf = g.length - wb; if (!wf) break; sb += i * hist[i]; const v = wb * wf * (sb / wb - (sum - sb) / wf) ** 2; if (v > best) { best = v; th = i } }
  const lab = new Int32Array(g.length), st: number[] = []; let id = 0, bestN = 0, bq: Sudut | null = null
  for (let s = 0; s < g.length; s++) {
    if (lab[s] || g[s] <= th) continue
    id++; let n = 0; st.push(s); lab[s] = id
    let a = [Infinity, 0, 0], b = [-Infinity, 0, 0], c = [-Infinity, 0, 0], d = [Infinity, 0, 0]
    while (st.length) {
      const p = st.pop()!, x = p % w, y = (p / w) | 0; n++
      if (x + y < a[0]) a = [x + y, x, y]; if (x - y > b[0]) b = [x - y, x, y]; if (x + y > c[0]) c = [x + y, x, y]; if (x - y < d[0]) d = [x - y, x, y]
      if (x && !lab[p - 1] && g[p - 1] > th) { lab[p - 1] = id; st.push(p - 1) } if (x < w - 1 && !lab[p + 1] && g[p + 1] > th) { lab[p + 1] = id; st.push(p + 1) }
      if (y && !lab[p - w] && g[p - w] > th) { lab[p - w] = id; st.push(p - w) } if (y < h - 1 && !lab[p + w] && g[p + w] > th) { lab[p + w] = id; st.push(p + w) }
    }
    if (n > bestN) { bestN = n; bq = [a, b, c, d].map(q => [q[1] / (w - 1), q[2] / (h - 1)]) as Sudut }
  }
  if (!bq || luas(bq) < .15 || luas(bq) > .985 || !cembung(bq)) return null
  // Bidang yang ditemukan harus benar-benar mengisi segi empatnya, kalau tidak itu bukan kertas.
  return bestN / g.length / luas(bq) > .72 ? bq : null
}
export function deteksi(c: HTMLCanvasElement): Sudut | null {
  const s = 300 / Math.max(c.width, c.height), k = ubahUkuran(c, c.width * s, c.height * s)
  return cariTepi(abu(ctx2d(k, true).getImageData(0, 0, k.width, k.height).data), k.width, k.height)
}

/** Homografi dari persegi satuan ke empat titik. */
export function homografi(q: Sudut) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3, den = dx1 * dy2 - dx2 * dy1
  const g = (sx * dy2 - dx2 * sy) / den, h = (dx1 * sy - sx * dy1) / den
  const a = x1 - x0 + g * x1, b = x3 - x0 + h * x3, d = y1 - y0 + g * y1, e = y3 - y0 + h * y3
  return (u: number, v: number): Titik => { const w = g * u + h * v + 1; return [(a * u + b * v + x0) / w, (d * u + e * v + y0) / w] }
}
export function luruskan(src: HTMLCanvasElement, q: Sudut, maks = 2200): HTMLCanvasElement {
  const p = q.map(([x, y]) => [x * (src.width - 1), y * (src.height - 1)]) as Sudut, len = (a: Titik, b: Titik) => Math.hypot(a[0] - b[0], a[1] - b[1])
  let w = Math.max(len(p[0], p[1]), len(p[3], p[2])), h = Math.max(len(p[0], p[3]), len(p[1], p[2])); const s = Math.min(1, maks / Math.max(w, h)); w = Math.max(8, Math.round(w * s)); h = Math.max(8, Math.round(h * s))
  const S = ctx2d(src, true).getImageData(0, 0, src.width, src.height), out = kanvas(w, h), X = ctx2d(out), D = X.createImageData(w, h), H = homografi(p), sw = src.width, sh = src.height, sd = S.data, dd = D.data
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
    let [fx, fy] = H((x + .5) / w, (y + .5) / h); fx = Math.min(sw - 1.001, Math.max(0, fx)); fy = Math.min(sh - 1.001, Math.max(0, fy))
    const ix = fx | 0, iy = fy | 0, ax = fx - ix, ay = fy - iy, i = (iy * sw + ix) * 4, j = i + sw * 4
    for (let k = 0; k < 3; k++) dd[o + k] = (sd[i + k] * (1 - ax) + sd[i + 4 + k] * ax) * (1 - ay) + (sd[j + k] * (1 - ax) + sd[j + 4 + k] * ax) * ay
    dd[o + 3] = 255
  }
  X.putImageData(D, 0, 0)
  return out
}

export type Filter = 'asli' | 'cerah' | 'abu' | 'hp'
/** Membagi tiap piksel dengan perkiraan warna kertas di sekitarnya: bayangan tangan dan lampu kuning hilang. */
export function filter(src: HTMLCanvasElement, f: Filter): HTMLCanvasElement {
  if (f === 'asli') return src
  const w = src.width, h = src.height, out = kanvas(w, h), X = ctx2d(out, true); X.drawImage(src, 0, 0)
  const I = X.getImageData(0, 0, w, h), d = I.data
  const sk = Math.max(1, Math.round(Math.max(w, h) / 220)), lw = Math.ceil(w / sk), lh = Math.ceil(h / sk), bg = [0, 1, 2].map(() => new Float32Array(lw * lh))
  for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { const m = [0, 0, 0]; for (let j = 0; j < sk; j += Math.max(1, sk >> 2)) for (let i = 0; i < sk; i += Math.max(1, sk >> 2)) { const o = (Math.min(h - 1, y * sk + j) * w + Math.min(w - 1, x * sk + i)) * 4; for (let k = 0; k < 3; k++) m[k] = Math.max(m[k], d[o + k]) } for (let k = 0; k < 3; k++) bg[k][y * lw + x] = m[k] }
  const B = bg.map(b => { const o = new Float32Array(b.length), R = 4; for (let y = 0; y < lh; y++) for (let x = 0; x < lw; x++) { let m = 0; for (let j = -R; j <= R; j += 2) for (let i = -R; i <= R; i += 2) m = Math.max(m, b[Math.min(lh - 1, Math.max(0, y + j)) * lw + Math.min(lw - 1, Math.max(0, x + i))]); o[y * lw + x] = m } return kabur(o, lw, lh, 5) })
  for (let y = 0, o = 0; y < h; y++) {
    const ly = Math.min(lh - 1.001, y / sk), y0 = ly | 0, ay = ly - y0
    for (let x = 0; x < w; x++, o += 4) {
      const lx = Math.min(lw - 1.001, x / sk), x0 = lx | 0, ax = lx - x0, i = y0 * lw + x0, i2 = Math.min(lh - 1, y0 + 1) * lw + x0
      const v = [0, 1, 2].map(k => { const b = B[k], q = (b[i] * (1 - ax) + b[i + 1] * ax) * (1 - ay) + (b[i2] * (1 - ax) + b[i2 + 1] * ax) * ay; return Math.min(1, d[o + k] / Math.max(40, q)) })
      if (f === 'cerah') for (let k = 0; k < 3; k++) { const t = Math.max(0, Math.min(1, (v[k] - .12) / .8)); d[o + k] = 255 * t ** 1.15 }
      else { const g = .299 * v[0] + .587 * v[1] + .114 * v[2], t = f === 'abu' ? Math.max(0, Math.min(1, (g - .12) / .78)) ** 1.1 : Math.max(0, Math.min(1, (g - .58) / .16)); d[o] = d[o + 1] = d[o + 2] = 255 * t }
    }
  }
  X.putImageData(I, 0, 0)
  return out
}
