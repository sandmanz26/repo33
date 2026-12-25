import { readFileSync } from 'node:fs'
import { beforeEach, expect, it, vi } from 'vitest'
/* Perilaku di Android, dengan plugin native tiruan. */
const hp = vi.hoisted(() => ({ jenis: null as string | null, baris: [] as string[], simpan: new Map<string, unknown>() }))
vi.mock('./files', () => ({ native: true }))
vi.mock('./hp', () => ({ ambilBerkasLokal: vi.fn(), pantauLokasi: vi.fn(), Hp: { layananStatus: async () => ({ jenis: hp.jenis, mulai: 0 }), layananBaris: async ({ dari }: { dari: number }) => ({ baris: hp.baris.slice(dari) }), layananHenti: async () => {}, layananMulai: async () => {}, layananBuang: async () => {} } }))
vi.mock('./store', () => ({ getVal: (k: string, d: unknown) => hp.simpan.get(k) ?? d, setVal: (k: string, v: unknown) => hp.simpan.set(k, v), delVal: (k: string) => hp.simpan.delete(k), uid: () => 'x' }))
vi.mock('./media', () => ({ simpanMedia: vi.fn() }))
vi.mock('./notif', () => ({ layarMenyala: vi.fn() }))
const M = 1 / 111_195, T0 = Date.now() - 3600_000
/** Berjalan 3 m tiap detik ke utara; simpanan terakhir hanya sampai detik ke-60. */
const titik = (n: number, dari = 0) => Array.from({ length: n }, (_, i) => ({ t: T0 + (dari + i) * 1000, lat: -6.2 + (dari + i) * 3 * M, lon: 106.8, acc: 4, v: 3 }))
const isi = (sejak: number | null, lewat = 0) => { const p = titik(61).filter((_, i) => i % 2 === 0); hp.simpan.set('rute-aktif', { alat: 'lari', gerak: 'lari', mulai: T0, lewat, sejak, t: T0 + 60_000, jarak: 180, waktuGerak: 60, naik: 0, puncak: 3, titik: p }); hp.baris = titik(1001).map(q => [q.t, q.lat, q.lon, q.acc, '', q.v].join(',')) }
beforeEach(() => { vi.resetModules(); hp.simpan.clear(); hp.jenis = null })

it('proses dan layanan mati: titik yang sudah ditulis layanan tetap dipakai', async () => {
  isi(T0); const r = await import('./rekam-rute'); await r.pulihkanRute(); const k = r.ruteKini()!
  expect(k.rute.jarak).toBeGreaterThan(2950); expect(k.rute.jarak).toBeLessThan(3050); expect(k.sejak).toBeNull(); expect(r.lama(k) / 1000).toBeCloseTo(1000, 0)
})
it('layanan masih jalan: waktu jeda sebelumnya tidak ikut dihitung', async () => {
  // Mulai sejam lalu, sudah lari 20 menit, dijeda, lalu dilanjutkan semenit yang lalu.
  isi(Date.now() - 60_000, 20 * 60_000); hp.baris = []; hp.jenis = 'lokasi'; const r = await import('./rekam-rute'); await r.pulihkanRute(); const k = r.ruteKini()!
  expect(Math.round(r.lama(k) / 60_000)).toBe(21); expect(k.sejak).not.toBeNull(); r.jedaRute()
})
it('AAC mentah dari perekam Android dibungkus jadi M4A yang utuh', async () => {
  const { keM4a } = await import('./rekam-suara'), b = await keM4a(new Blob([readFileSync('e2e/fixtures/suara.aac')], { type: 'audio/aac' })); expect(b.type).toBe('audio/mp4')
  const m = await import('mediabunny'), i = new m.Input({ source: new m.BlobSource(b), formats: [m.MP4] }); expect(await i.computeDuration()).toBeCloseTo(3, 0); expect((await i.getPrimaryAudioTrack())?.codec).toBe('aac')
})
it('rekaman yang terpotong di tengah bingkai tetap terbaca', async () => {
  const { keM4a } = await import('./rekam-suara'), a = readFileSync('e2e/fixtures/suara.aac'), b = await keM4a(new Blob([a.subarray(0, a.length * .6 | 0)], { type: 'audio/aac' })); expect(b.type).toBe('audio/mp4')
})
