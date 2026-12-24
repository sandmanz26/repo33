import { describe, expect, it } from 'vitest'
import { BATAS, TER, anuitas, flatKeEfektif, hitungGaji, jadwal, kategoriTer, pasal17, perBulan, porsi, ptkp, saldo, tagihanBerikut, tarifTer, transferMinimal, type Belanja } from './uang'

const G = { gaji: 10e6, tunjangan: 0, thr: 0, status: 'TK/0' as const, bpjs: false, jp: false, batasJp: BATAS.jp }
describe('PPh 21', () => {
  it('tabel TER lengkap, menaik, dan berakhir terbuka', () => {
    expect([TER.A.length, TER.B.length, TER.C.length]).toEqual([44, 40, 41])
    for (const t of Object.values(TER)) { expect(t.at(-1)).toEqual([null, 3400]); for (let i = 1; i < t.length; i++) { expect(t[i][1]).toBeGreaterThan(t[i - 1][1]); if (t[i][0]) expect(t[i][0]!).toBeGreaterThan(t[i - 1][0]!) } }
  })
  it('batas atas lapisan masuk ke lapisan itu, satu rupiah di atasnya naik', () => { expect(tarifTer(5_400_000, 'TK/0')).toBe(0); expect(tarifTer(5_400_001, 'TK/0')).toBe(.0025); expect(tarifTer(10e6, 'TK/0')).toBe(.02) })
  it('PTKP dan kategori', () => { expect(ptkp('TK/0')).toBe(54e6); expect(ptkp('K/3')).toBe(72e6); expect(['TK/0', 'TK/1', 'K/0', 'TK/2', 'TK/3', 'K/1', 'K/2', 'K/3'].map(s => kategoriTer(s as 'K/0')).join('')).toBe('AAABBBBC') })
  it('tarif Pasal 17 di tiap batas lapisan', () => { expect(pasal17(60e6)).toBe(3e6); expect(pasal17(250e6)).toBe(31.5e6); expect(pasal17(500e6)).toBe(94e6); expect(pasal17(5e9)).toBe(1_444e6); expect(pasal17(-5)).toBe(0) })
  it('gaji 10 juta tanpa BPJS: TER 2%, dan jumlah setahun sama dengan Pasal 17', () => {
    const h = hitungGaji(G); expect(h.pajakBiasa).toBe(200_000); expect(h.bersih).toBe(9_800_000)
    // 120 jt − 6 jt biaya jabatan − 54 jt PTKP = 60 jt → 3 jt setahun.
    expect(h.pkp).toBe(60e6); expect(h.pajakBiasa * 11 + h.pajakDes).toBe(3e6)
  })
  it('iuran BPJS berhenti di batas upah', () => { const h = hitungGaji({ ...G, gaji: 30e6, bpjs: true, jp: true }); expect(h.pot).toEqual({ kesehatan: 120_000, jht: 600_000, jp: 110_863 }) })
  it('THR menaikkan pajak bulan itu, tetapi total setahun tetap Pasal 17', () => { const h = hitungGaji({ ...G, thr: 10e6, bpjs: true, jp: true }); expect(h.pajakThr).toBeGreaterThan(h.pajakBiasa * 2); expect(h.pajakBiasa * 10 + h.pajakThr + h.pajakDes).toBe(h.pajakTahun) })
})
describe('cicilan', () => {
  it('KPR 500 jt, 15 tahun, 9% = 5.071.333 per bulan dan lunas tepat', () => { const j = jadwal({ pokok: 500e6, tahun: 15, tahap: [{ bulan: 0, bunga: 9 }], ekstra: 0 }); expect(j).toHaveLength(180); expect(Math.round(j[0].cicilan)).toBe(5_071_333); expect(j[0].bunga).toBeCloseTo(3.75e6, 3); expect(j.at(-1)!.sisa).toBeCloseTo(0, 3); expect(j.reduce((a, x) => a + x.pokok, 0)).toBeCloseTo(500e6, 0) })
  it('bunga naik setelah masa promo, tenor tetap', () => { const j = jadwal({ pokok: 500e6, tahun: 20, tahap: [{ bulan: 36, bunga: 4 }, { bulan: 0, bunga: 11 }], ekstra: 0 }); expect(j).toHaveLength(240); expect(j[36].cicilan).toBeGreaterThan(j[35].cicilan * 1.4); expect(j.at(-1)!.sisa).toBeCloseTo(0, 2) })
  it('bayar ekstra memendekkan tenor dan bunga', () => { const a = jadwal({ pokok: 500e6, tahun: 15, tahap: [{ bulan: 0, bunga: 9 }], ekstra: 0 }), b = jadwal({ pokok: 500e6, tahun: 15, tahap: [{ bulan: 0, bunga: 9 }], ekstra: 1e6 }), s = (x: typeof a) => x.reduce((t, y) => t + y.bunga, 0); expect(b.length).toBeLessThan(140); expect(s(b)).toBeLessThan(s(a)) })
  it('bunga nol', () => expect(jadwal({ pokok: 12e6, tahun: 1, tahap: [{ bulan: 0, bunga: 0 }], ekstra: 0 })[0].cicilan).toBe(1e6))
  it('flat 6% selama 12 bulan setara ±10,9% efektif', () => { const e = flatKeEfektif(6, 12); expect(e).toBeCloseTo(10.9, 1); expect(anuitas(1, e / 1200, 12)).toBeCloseTo(1 / 12 + .005, 9) })
})
describe('patungan', () => {
  const b = (bayar: string, jumlah: number, bagi: Record<string, number>): Belanja => ({ id: bayar + jumlah, apa: '', bayar, jumlah, bagi, tgl: '2026-01-01' })
  it('100.000 dibagi tiga: tidak ada rupiah yang hilang', () => { const p = porsi({ jumlah: 100_000, bagi: { a: 1, b: 1, c: 1 } }); expect(Object.values(p).sort()).toEqual([33_333, 33_333, 33_334]) })
  it('bobot nol tidak ikut', () => expect(porsi({ jumlah: 90, bagi: { a: 2, b: 1, c: 0 } })).toEqual({ a: 60, b: 30 }))
  it('saldo selalu nol totalnya dan transfer melunasi semua, untuk 200 rombongan acak', () => {
    let s = 7; const r = (n: number) => (s = (s * 16807) % 2147483647) % n
    for (let k = 0; k < 200; k++) {
      const o = Array.from({ length: 2 + r(6) }, (_, i) => 'o' + i), bs = Array.from({ length: 1 + r(9) }, () => b(o[r(o.length)], 1 + r(900_000), Object.fromEntries(o.map((x, i) => [x, i ? r(3) : 1])))), sal = saldo(o, bs)
      expect(Object.values(sal).reduce((a, c) => a + c, 0)).toBe(0)
      const t = transferMinimal(sal); expect(t.length).toBeLessThan(o.length); expect(Object.values(saldo(o, bs, t)).every(v => v === 0)).toBe(true)
    }
  })
})
describe('langganan', () => {
  it('tanggal 31 tidak bergeser permanen setelah Februari', () => { const l = { siklus: 'bulan' as const, mulai: '2026-01-31' }; expect(tagihanBerikut(l, '2026-02-10')).toBe('2026-02-28'); expect(tagihanBerikut(l, '2026-03-01')).toBe('2026-03-31') })
  it('hari ini terhitung, mingguan dan tahunan', () => { expect(tagihanBerikut({ siklus: 'bulan', mulai: '2026-01-15' }, '2026-05-15')).toBe('2026-05-15'); expect(tagihanBerikut({ siklus: 'minggu', mulai: '2026-01-01' }, '2026-01-09')).toBe('2026-01-15'); expect(tagihanBerikut({ siklus: 'tahun', mulai: '2024-02-29' }, '2026-03-01')).toBe('2027-02-28') })
  it('per bulan', () => { expect(perBulan({ harga: 1.2e6, siklus: 'tahun' })).toBe(1e5); expect(perBulan({ harga: 12, siklus: 'minggu' })).toBe(52) })
})
