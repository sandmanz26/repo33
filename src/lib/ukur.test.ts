import { describe, expect, it, test } from 'vitest'
import { Rute, arah, berpotongan, deklinasi, galatLuas, gpx, jarak, kiblat, luas, mataAngin } from './geo'
import { KOTA, hariMatahari, jadwalSalat, jamZona, matahari, type Waktu } from './langit'

test('jarak dan luas cocok dengan nilai acuan', () => {
  expect(jarak({ lat: -6.2, lon: 106.8167 }, { lat: -7.2575, lon: 112.7521 })).toBeCloseTo(665892.2, 0)
  const k = [[-6.2, 106.8], [-6.2, 106.801], [-6.199, 106.801], [-6.199, 106.8]].map(([lat, lon]) => ({ lat, lon }))
  expect(luas(k)).toBeCloseTo(12238.998, 1)
  expect(luas([[0, 0], [0, .001], [.001, .001], [.001, 0]].map(([lat, lon]) => ({ lat, lon })))).toBeCloseTo(12309.07, 1)
  expect(berpotongan(k)).toBe(false); expect(berpotongan([k[0], k[2], k[1], k[3]])).toBe(true)
  // 1 hektare dengan galat sudut 5 m per sumbu: simulasi memberi sekitar 700 m².
  const h = [[0, 0], [0, 1], [1, 1], [1, 0]].map(([y, x]) => ({ lat: -6.2 + (y * 100) / 110576, lon: 106.8 + (x * 100) / 110680, acc: 5 * 1.515 })); expect(galatLuas(h)).toBeGreaterThan(650); expect(galatLuas(h)).toBeLessThan(760)
})
test('kiblat dan deklinasi', () => {
  for (const [lat, lon, q] of [[-6.2, 106.8167, 295.16], [3.58, 98.67, 292.77], [-7.2575, 112.7521, 294.03], [-5.1477, 119.4327, 292.48], [-2.5337, 140.7181, 291.34]]) expect(kiblat({ lat, lon })).toBeCloseTo(q, 1)
  const d = new Date(2027, 0, 1); for (const [lat, lon, w] of [[3.59, 98.67, -.21], [-6.17, 106.82, .65], [-7.25, 112.75, .77], [-5.14, 119.43, .42], [1.48, 124.84, -.5], [-2.53, 140.72, 2.73], [-8.49, 140.4, 3.65]]) expect(Math.abs(deklinasi({ lat, lon }, d) - w)).toBeLessThan(.31)
  expect(deklinasi({ lat: 21, lon: 39 })).toBe(0); expect(mataAngin(-5)).toBe('utara'); expect(mataAngin(293)).toBe('barat laut'); expect(arah({ lat: 0, lon: 0 }, { lat: 0, lon: 1 })).toBeCloseTo(90, 5)
})
test('posisi matahari: vektor NREL SPA', () => {
  const a = matahari(Date.UTC(2003, 9, 17, 19, 30, 30), 39.742476, -105.1786); expect(90 - a.tinggi).toBeCloseTo(50.128, 1); expect(Math.abs(a.arah - 194.3402)).toBeLessThan(.02)
  for (const [t, alt, az] of [['2026-06-21T00:00Z', 12.379, 64.31], ['2026-06-21T05:00Z', 60.33, 357.45], ['2026-12-21T23:30Z', 11.376, 112.72], ['2026-12-25T09:00Z', 28.277, 246.73]] as const) { const m = matahari(Date.parse(t), -6.2, 106.8167); expect(Math.abs(m.tinggi - alt)).toBeLessThan(.02); expect(Math.abs(m.arah - az)).toBeLessThan(.05) }
})
test('waktu salat: paling jauh 1 menit dari jadwal terbitan', () => {
  const J = [-6.1667, 106.8167, 7], S = [-7.25, 112.75, 7], K = [-5.1333, 119.45, 8]
  const T: [number[], string, string][] = [[J, '2026-02-19', '04:31 04:41 - 12:10 15:20 18:18 19:28'], [J, '2026-03-21', '04:32 04:42 06:21 12:04 15:14 18:07 19:15'], [J, '2026-06-21', '04:30 04:40 06:27 11:58 15:19 17:51 19:05'], [J, '2026-09-30', '- 04:24 - 11:46 14:52 17:50 18:59'], [J, '2026-12-01', '03:56 04:06 05:54 11:45 15:10 17:58 19:13'], [J, '2026-12-21', '04:03 04:13 06:02 11:54 15:20 18:08 19:24'], [S, '2026-06-21', '04:09 04:19 06:06 11:34 14:54 17:25 18:39'], [S, '2026-12-01', '03:30 03:40 05:28 11:22 14:46 17:37 18:52'], [S, '2026-12-16', '03:35 03:45 05:34 11:28 14:54 17:44 19:00'], [K, '2026-06-25', '04:39 04:49 - 12:08 15:30 18:03 19:17'], [K, '2025-09-29', '04:24 04:34 - 11:55 15:01 17:59 19:08']]
  const u: Waktu[] = ['imsak', 'subuh', 'dhuha', 'zuhur', 'asar', 'magrib', 'isya'], mnt = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3))
  for (const [[lat, lon, z], h, s] of T) { const j = jadwalSalat(h, lat, lon, z)!; s.split(' ').forEach((x, i) => { if (x !== '-') expect(Math.abs(mnt(jamZona(j[u[i]], z)) - mnt(x)), `${h} ${u[i]} ${jamZona(j[u[i]], z)} vs ${x}`).toBeLessThanOrEqual(1) }) }
  // Terbit ditampilkan lebih awal dari hitungan mentah 06:01:31 supaya Subuh tidak kebablasan.
  expect(jamZona(jadwalSalat('2026-06-21', -6.1667, 106.8167, 7)!.terbit, 7)).toBe('05.59')
  expect(jadwalSalat('2026-06-21', 65, 25, 3)).toBeNull()
  for (const k of KOTA) { const j = jadwalSalat('2026-12-25', k.lat, k.lon, k.zona)!; expect(Number(jamZona(j.zuhur, k.zona).slice(0, 2)), k.nama).toBeGreaterThanOrEqual(11); expect(Number(jamZona(j.zuhur, k.zona).slice(0, 2)), k.nama).toBeLessThanOrEqual(12) }
  expect(jamZona(hariMatahari('2026-06-21', -6.1667, 106.8167, 7).siang, 7)).toBe('11.54')
})
test('penyaring rute membuang goyangan, lompatan, dan celah sinyal', () => {
  let s = 7; const acak = () => { let u = 0; for (let i = 0; i < 12; i++) { s = (s * 16807) % 2147483647; u += s / 2147483647 } return u - 6 }, m = 1 / 110576
  const jalan = (v: number, n: number, sd: number) => { const r = new Rute('jalan'); let mentah = 0, l = null as null | { lat: number; lon: number }; let gx = 0, gy = 0
    for (let i = 0; i < n; i++) { gx = .92 * gx + acak() * sd * .39; gy = .92 * gy + acak() * sd * .39; const p = { t: i * 1000, lat: -6.2 + (i * v + gy) * m, lon: 106.8 + gx * m, acc: 6 }; if (l) mentah += jarak(l, p); l = p; r.tambah(p) } return { r, mentah } }
  const diam = jalan(0, 600, 3); expect(diam.mentah).toBeGreaterThan(500); expect(diam.r.jarak).toBeLessThan(diam.mentah * .5)
  const gerak = jalan(1.4, 900, 2); expect(gerak.r.jarak / 1260).toBeGreaterThan(.95); expect(gerak.r.jarak / 1260).toBeLessThan(1.15)
  const r = new Rute('jalan'), P = (t: number, y: number, acc = 5) => r.tambah({ t: t * 1000, lat: y * m, lon: 0, acc })
  P(0, 0); P(5, 10); expect(r.jarak).toBeCloseTo(10, 0); expect(P(6, 900)).toBe(false); expect(P(7, 14, 60)).toBe(false); P(10, 20); expect(r.jarak).toBeCloseTo(20, 0)
  P(100, 600); expect(r.jarak).toBeCloseTo(20, 0); expect(r.titik.at(-1)!.putus).toBe(true) // Celah sinyal tidak ditarik garis diam-diam.
  r.jeda(); P(104, 640); expect(r.jarak).toBeCloseTo(20, 0)
})
test('gpx punya segmen terpisah dan teks yang aman', async () => { const t = await gpx('A & <B>', [{ t: 0, lat: 1, lon: 2, acc: 5, alt: 10 }, { t: 1000, lat: 1.1, lon: 2, acc: 5, putus: true }]).text(); expect(t.match(/<trkseg>/g)).toHaveLength(2); expect(t).toContain('A &amp; &lt;B&gt;'); expect(t).toContain('<ele>10.0</ele><time>1970-01-01T00:00:00.000Z</time>') })

describe('waktu tiap kilometer', () => {
  it('tidak menghitung jeda dan membagi di batas kilometer', async () => {
    const { perKm } = await import('./geo'), m = 1 / 111_195, ps = Array.from({ length: 26 }, (_, i) => ({ t: i * 30_000 + (i > 12 ? 600_000 : 0), lat: i * 100 * m, lon: 0, acc: 5, putus: i === 13 }))
    const r = perKm(ps); expect(r.length).toBe(3); expect(r[0].km).toBe(1); expect(r[0].detik).toBeCloseTo(300, 0); expect(r[1].detik).toBeCloseTo(300, 0); expect(r[2].km).toBeCloseTo(.4, 2)
  })
})
