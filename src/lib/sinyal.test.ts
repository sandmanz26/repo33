import { expect, test } from 'vitest'
import { Bising, PendengarTidur, batasPaparan, bobotA, detak, kelompokDengkur, leq, petaBidang, petakan, respons, sepakat, sosA, sudut, taraBalik, tinggiBenda, ukurGaris, type P2 } from './sinyal'

test('bobot A sesuai IEC 61672 dan filternya mengikuti rumusnya', () => {
  for (const [f, a] of [[63, -26.22], [125, -16.19], [250, -8.67], [500, -3.25], [1000, 0], [2000, 1.2], [4000, .96], [8000, -1.15]]) expect(bobotA(f)).toBeCloseTo(a, 1)
  for (const fs of [44100, 48000]) for (const f of [63, 125, 500, 1000, 2000, 4000]) expect(Math.abs(20 * Math.log10(respons(sosA(fs), f, fs)) - bobotA(f))).toBeLessThan(.3)
})
test('pengukur bising: nada, rata-rata energi, dan puncak', () => {
  const fs = 48000, nada = (f: number, amp: number, d: number) => Float32Array.from({ length: fs * d }, (_, i) => amp * Math.sin((2 * Math.PI * f * i) / fs)), rms = 2500 / 32768
  const b = new Bising(fs, 112.35); let l = 0; const s = nada(1000, rms * Math.SQRT2, 3); for (let i = 0; i < s.length; i += 2048) l = b.masuk(s.subarray(i, i + 2048)); expect(l).toBeCloseTo(90, 0); expect(b.rata).toBeCloseTo(90, 0); expect(b.maks).toBeLessThan(90.6); expect(b.pecah).toBe(false)
  const r = new Bising(fs, 112.35); const lo = nada(100, rms * Math.SQRT2, 2); r.masuk(lo); expect(r.rata).toBeCloseTo(90 + bobotA(100), 0); r.masuk(nada(1000, 1, .1)); expect(r.pecah).toBe(true)
  expect(leq([80, 90])).toBeCloseTo(87.4, 1); expect(batasPaparan(85)).toBe(8); expect(batasPaparan(94)).toBe(1); expect(batasPaparan(100) * 60).toBeCloseTo(15, 5)
})
test('detak: 45 sampai 180 per menit, dan derau tidak pernah lolos', () => {
  const buat = (bpm: number, der = 0, fps = 30) => { let s = 9; const a = () => { s = (s * 16807) % 2147483647; return s / 2147483647 - .5 }; return Array.from({ length: Math.round(fps * 11) }, (_, i) => { const t = i / fps + a() * .004, p = 2 * Math.PI * (bpm / 60) * t; return { t: t * 1000, n: 200 * (1 - .01 * (Math.sin(p) + .4 * Math.sin(2 * p + .8)) + .02 * Math.sin(2 * Math.PI * .2 * t)) + a() * der } }) }
  for (const b of [45, 60, 72, 90, 120, 150, 180]) for (const f of [30, 24]) { const r = detak(buat(b, 0, f))!; expect(Math.abs(r.bpm - b), `${b} @${f}`).toBeLessThan(1.5); expect(r.mutu).toBeGreaterThan(.8) }
  for (let k = 1; k < 8; k++) { let s = k * 77; const c = Array.from({ length: 330 }, (_, i) => { s = (s * 16807) % 2147483647; return { t: (i * 1000) / 30, n: 200 + s / 2147483647 } }); expect(detak(c)?.mutu ?? 0).toBeLessThan(.7) }
  expect(detak(buat(60).slice(0, 100))).toBeNull(); expect(detak(Array.from({ length: 330 }, (_, i) => ({ t: i * 33.4, n: 200 })))).toBeNull()
  expect(sepakat([{ bpm: 70, mutu: .9 }, { bpm: 71, mutu: .9 }])).toBeNull(); expect(sepakat([{ bpm: 70, mutu: .9 }, { bpm: 72, mutu: .95 }, { bpm: 71, mutu: .9 }])).toBe(71); expect(sepakat([{ bpm: 70, mutu: .9 }, { bpm: 90, mutu: .95 }, { bpm: 71, mutu: .9 }])).toBeNull()
})
test('dengkur: seirama napas dihitung, bunyi acak tidak', () => {
  const p = new PendengarTidur(); let t = 0; const maju = (d: number, db: number, r = .5) => { for (let i = 0; i < d * 20; i++) { p.masuk(t, db, r); t += 50 } }
  maju(30, -60); for (let i = 0; i < 12; i++) { maju(1.2, -40, .85); maju(2.8, -60) } maju(60, -60); for (const j of [3, 9, 2.2, 6.9, 3.1]) { maju(.6, -35, .3); maju(j, -60) }
  const g = kelompokDengkur(p.kejadian); expect(p.kejadian).toHaveLength(17); expect(g).toHaveLength(1); expect(g[0].n).toBe(12)
  expect(kelompokDengkur([0, 2500, 9000, 11200, 18000].map(t => ({ t, lama: 1, puncak: 20, rendah: .9 })))).toHaveLength(0)
})
test('waterpas dan tinggi benda', () => {
  expect(sudut(0, 0, 9.81).datar).toBe(0); expect(sudut(4.905, 0, 8.4957).datar).toBeCloseTo(30, 2); expect(taraBalik(1.3, -.7).bias).toBeCloseTo(.3, 9); expect(taraBalik(1.3, -.7).asli).toBeCloseTo(1, 9)
  expect(tinggiBenda(10, 45, -8.53)).toBeCloseTo(11.5, 1)
})
test('ukur dari foto dengan kartu', () => {
  const px: P2[] = [[100, 100], [956, 120], [930, 640], [120, 620]], mm: P2[] = [[0, 0], [85.6, 0], [85.6, 53.98], [0, 53.98]], h = petaBidang(px, mm)!
  expect(petakan(h, [500, 350])[0]).toBeCloseTo(40.1164, 3); expect(petakan(h, [500, 350])[1]).toBeCloseTo(24.2406, 3)
  const g = ukurGaris(px, mm, [100, 100], [956, 120], 1)!; expect(g.mm).toBeCloseTo(85.6, 6); expect(g.galat).toBeGreaterThan(0); const jauh = ukurGaris(px, mm, [100, 100], [3000, 160], 1)!; expect(jauh.galat / jauh.mm).toBeGreaterThan(g.galat / g.mm)
  expect(petaBidang([[0, 0], [1, 1], [2, 2], [3, 3]], mm)).toBeNull()
})
