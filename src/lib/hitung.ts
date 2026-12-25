/* Mencari benda yang mirip dengan contoh yang diketuk: korelasi silang ternormalisasi, tahan terhadap beda terang. */
export interface Temuan { x: number; y: number; skor: number }
export function abu(d: Uint8ClampedArray, n: number) { const g = new Float32Array(n); for (let i = 0; i < n; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return g }
/** contoh: titik pusat dalam piksel; r: jari-jari benda. Hasil terurut dari yang paling mirip, tidak saling menumpuk. */
export function cariMirip(g: Float32Array, w: number, h: number, contoh: [number, number][], r: number, ambang: number): Temuan[] {
  const s = Math.max(3, Math.round(r)), langkah = Math.max(1, Math.round(s / 7)), off: number[] = [], px: [number, number][] = []
  // Bulat, ditambah sedikit tepi supaya batas benda ikut dibandingkan.
  for (let y = -s - 1; y <= s + 1; y += langkah) for (let x = -s - 1; x <= s + 1; x += langkah) if (x * x + y * y <= (s + 1.5) ** 2) { off.push(y * w + x); px.push([x, y]) }
  const n = off.length, b = s + 2, skor = new Float32Array(w * h).fill(-1)
  for (const [cx0, cy0] of contoh) {
    const cx = Math.round(Math.min(w - b - 1, Math.max(b, cx0))), cy = Math.round(Math.min(h - b - 1, Math.max(b, cy0))), t = off.map(o => g[cy * w + cx + o]), m = t.reduce((a, v) => a + v, 0) / n, T = t.map(v => v - m), nt = Math.sqrt(T.reduce((a, v) => a + v * v, 0)); if (nt / Math.sqrt(n) < 3) continue
    for (let y = b; y < h - b; y++) for (let x = b; x < w - b; x++) { const p = y * w + x; let j = 0, q = 0, k = 0; for (let i = 0; i < n; i++) { const v = g[p + off[i]]; j += v; q += v * v; k += v * T[i] } const vr = q - (j * j) / n; if (vr > n * 9) { const c = k / (nt * Math.sqrt(vr)); if (c > skor[p]) skor[p] = c } }
  }
  const calon: Temuan[] = []; for (let y = b; y < h - b; y++) for (let x = b; x < w - b; x++) { const v = skor[y * w + x]; if (v >= ambang && v >= skor[y * w + x - 1] && v >= skor[y * w + x + 1] && v >= skor[(y - 1) * w + x] && v >= skor[(y + 1) * w + x]) calon.push({ x, y, skor: v }) }
  calon.sort((a, c) => c.skor - a.skor); const o: Temuan[] = [], jr = (s * 1.45) ** 2, sel = new Map<number, Temuan[]>(), L = Math.ceil(s * 1.45), key = (x: number, y: number) => Math.floor(y / L) * 10_000 + Math.floor(x / L)
  for (const c of calon) { let dekat = false; for (let dy = -1; dy <= 1 && !dekat; dy++) for (let dx = -1; dx <= 1 && !dekat; dx++) dekat = !!sel.get(key(c.x + dx * L, c.y + dy * L))?.some(q => (q.x - c.x) ** 2 + (q.y - c.y) ** 2 < jr); if (dekat) continue; o.push(c); const k = key(c.x, c.y); sel.set(k, [...(sel.get(k) ?? []), c]); if (o.length >= 3000) break }
  return o
}

/** Menaksir jari-jari benda dari satu ketukan: berjalan keluar ke 24 arah sampai terangnya berubah tajam, lalu diambil tengahnya. null kalau tepinya tidak jelas. */
export function taksirJari(g: Float32Array, w: number, h: number, x: number, y: number): number | null {
  const at = (u: number, v: number) => g[Math.round(v) * w + Math.round(u)], maks = Math.min(w, h) / 3, o: number[] = []
  let j = 0, q = 0, n = 0; for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (x + u >= 0 && x + u < w - 1 && y + v >= 0 && y + v < h - 1) { const a = at(x + u, y + v); j += a; q += a * a; n++ }
  if (!n) return null; const m = j / n, batas = Math.max(22, 3 * Math.sqrt(Math.max(0, q / n - m * m)))
  for (let i = 0; i < 24; i++) { const cx = Math.cos((i * Math.PI) / 12), cy = Math.sin((i * Math.PI) / 12); let beda = 0; for (let r = 2; r < maks; r++) { const u = x + cx * r, v = y + cy * r; if (u < 0 || v < 0 || u >= w - 1 || v >= h - 1) break; if (Math.abs(at(u, v) - m) > batas) { if (++beda >= 2) { o.push(r - 1); break } } else beda = 0 } }
  if (o.length < 14) return null; o.sort((a, b) => a - b); const t = o[o.length >> 1], seragam = o.filter(r => Math.abs(r - t) < t * .4).length / o.length
  return t >= 3 && seragam > .55 ? t : null
}
