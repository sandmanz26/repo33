import { expect, it } from 'vitest'
import { cariMirip, taksirJari } from './hitung'
const acak = (s: number) => () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x7fffffff }
it('menemukan semua lingkaran walau terangnya berbeda dan ada kotak pengecoh', () => {
  const w = 400, h = 300, g = new Float32Array(w * h), R = acak(7); for (let i = 0; i < g.length; i++) g[i] = 90 + R() * 12
  const pusat: [number, number][] = []; for (let y = 30; y < 280; y += 42) for (let x = 30; x < 330; x += 42) pusat.push([x + Math.round(R() * 6), y + Math.round(R() * 6)])
  pusat.forEach(([cx, cy], i) => { for (let y = -13; y <= 13; y++) for (let x = -13; x <= 13; x++) if (x * x + y * y <= 169) g[(cy + y) * w + cx + x] = 150 + (i % 5) * 18 + R() * 10 })
  for (const cy of [60, 160]) for (let y = -4; y <= 4; y++) for (let x = -20; x <= 20; x++) g[(cy + y) * w + 370 + x] = 230
  const t = cariMirip(g, w, h, [pusat[0]], 13, .75); expect(t.length).toBe(pusat.length); for (const [x, y] of pusat) expect(t.some(q => Math.hypot(q.x - x, q.y - y) <= 2)).toBe(true)
})
it('contoh di bidang polos tidak menghasilkan apa-apa', () => expect(cariMirip(new Float32Array(90_000).fill(100), 300, 300, [[50, 50]], 10, .7)).toEqual([]))

it('ukuran benda ditaksir dari satu ketukan', () => {
  const w = 300, h = 200, g = new Float32Array(w * h).map((_, i) => { const x = i % w, y = Math.floor(i / w); return (Math.hypot(x - 100, y - 90) < 25 ? 190 : 60) + ((i * 7919) % 9) })
  expect(taksirJari(g, w, h, 104, 88)).toBeGreaterThan(20); expect(taksirJari(g, w, h, 104, 88)).toBeLessThan(30); expect(taksirJari(g, w, h, 280, 190)).toBeNull()
})
