import { describe, expect, it } from 'vitest'
import { bacaStruk, faktorLembur, konsumsi, periode, rekapKerja, upahSejam, type AturKerja } from './kerja'
import { angkaCsv, barangDariTabel, cariKode, gerakStok, lipat, pecahan, ringkas, struk, utang, type Barang, type Jual } from './toko'
import { dariTeks, keTeks, nilai, BAWAAN } from './ceklis'

const at = (s: string) => new Date(s).getTime()
describe('jam kerja', () => {
  it('lembur mengikuti PP 35/2021', () => {
    expect(faktorLembur(3, 'kerja', 5)).toBe(1.5 + 2 + 2); expect(faktorLembur(.5, 'kerja', 5)).toBe(.75)
    expect(faktorLembur(10, 'libur', 5)).toBe(8 * 2 + 3 + 4); expect(faktorLembur(9, 'libur', 6)).toBe(7 * 2 + 3 + 4)
    expect(upahSejam(5_190_000)).toBe(30_000); expect(upahSejam(1_730_000, 1_730_000)).toBeCloseTo(15_000)
  })
  it('dua sesi sehari digabung sebelum lembur dihitung', () => {
    const o: AturKerja = { pola: 5, normal: 8, tetap: 5_190_000, tidak: 0, perJam: 0, cara: 'uu', nama: '' }, r = rekapKerja([{ id: 'a', hari: '2026-03-02', masuk: at('2026-03-02T08:00'), keluar: at('2026-03-02T13:00'), rehat: 0, ket: '' }, { id: 'b', hari: '2026-03-02', masuk: at('2026-03-02T14:00'), keluar: at('2026-03-02T19:00'), rehat: 0, ket: '' }, { id: 'c', hari: '2026-03-03', masuk: at('2026-03-03T22:00'), keluar: at('2026-03-04T07:00'), rehat: 60, ket: '' }], o)
    expect(r.jam).toBe(18); expect(r.lembur).toBe(2); expect(r.uang).toBe(105_000)
  })
  it('periode gajian menyeberang tahun dan bulan pendek', () => {
    expect(periode('2026-01-10', 21)).toEqual(['2025-12-21', '2026-01-20']); expect(periode('2026-01-21', 21)).toEqual(['2026-01-21', '2026-02-20'])
    expect(periode('2026-02-15', 1)).toEqual(['2026-02-01', '2026-02-28']); expect(periode('2026-02-15', 1, 2)).toEqual(['2025-12-01', '2025-12-31'])
  })
})
it('konsumsi BBM dihitung dari penuh ke penuh', () => {
  const x = (id: string, odo: number, liter: number, penuh = true) => ({ id, hari: '2026-01-01', odo, liter, rp: 0, penuh, kend: '' }), r = konsumsi([x('c', 1500, 20), x('a', 1000, 30), x('b', 1200, 5, false)])
  expect(r.isi).toEqual([{ id: 'c', km: 500, liter: 25, kml: 20 }]); expect(r.rata).toBe(20); expect(konsumsi([x('a', 1000, 30)]).rata).toBeNull()
})
describe('membaca struk', () => {
  it('memilih total, bukan subtotal, tunai, atau kembalian', () => {
    expect(bacaStruk('INDOMARET\nJL. MELATI 5\n12.03.26-14:22\nAQUA 600ML 2 3,500 7,000\nROTI 1 15,500 15,500\nSUBTOTAL : 22,500\nTOTAL : 22,500\nTUNAI : 50,000\nKEMBALI : 27,500\nPPN 2,230', '2026-03-20')).toMatchObject({ total: 22500, hari: '2026-03-12', toko: 'INDOMARET' })
    expect(bacaStruk('SPBU 34.123\nPERTAMAX\nTanggal 5 Mar 2026\nLiter 10.00\nTotal Harga\nRp 129.000', '2026-03-20')).toMatchObject({ total: 129000, hari: '2026-03-05', kat: 'BBM' })
  })
  it('tanggal yang mustahil atau di masa depan dikosongkan', () => { expect(bacaStruk('Toko\n31/02/2026', '2026-03-20').hari).toBe(''); expect(bacaStruk('Toko\n01/05/2026', '2026-03-20').hari).toBe('') })
})
describe('toko', () => {
  const b = (o: Partial<Barang>): Barang => ({ id: 'a', nama: 'Kopi', kode: '08991234', jual: 5000, modal: 3000, stok: 10, min: 2, satuan: 'pcs', kat: '', lokasi: '', ...o }), j = (o: Partial<Jual>): Jual => ({ id: '1', no: 1, t: at('2026-03-02T10:00'), isi: [{ b: 'a', nama: 'Kopi', n: 2, harga: 5000, modal: 3000, satuan: 'pcs' }], diskon: 0, total: 10000, bayar: 20000, cara: 'tunai', pelanggan: '', ...o })
  it('stok dan mutasi selalu cocok, jasa tidak ikut', () => { let n = 0; const r = gerakStok([b({}), b({ id: 's', tanpaStok: true })], [], [{ b: 'a', n: -.1, jns: 'jual' }, { b: 'a', n: -.2, jns: 'jual' }, { b: 's', n: -1, jns: 'jual' }], () => String(n++)); expect(r.barang[0].stok).toBe(9.7); expect(r.mutasi.map(m => m.sisa)).toEqual([9.9, 9.7]) })
  it('barcode dengan nol di depan tetap ketemu', () => expect(cariKode([b({})], '8991234')?.id).toBe('a'))
  it('laba memakai diskon dan mengabaikan yang batal', () => { const r = ringkas([j({ diskon: 1000, total: 9000 }), j({ id: '2', batal: true })]); expect(r).toMatchObject({ n: 1, omzet: 9000, laba: 3000 }) })
  it('kasbon berkurang saat dibayar', () => expect(utang([j({ cara: 'kasbon', pelanggan: 'Budi' }), j({ cara: 'kasbon', pelanggan: 'Ani' })], [{ id: 'x', pelanggan: 'Budi', n: 4000, t: 0 }, { id: 'y', pelanggan: 'Ani', n: 10000, t: 0 }])).toMatchObject([{ nama: 'Budi', n: 6000 }]))
  it('struk tidak pernah lebih lebar dari kertasnya', () => { const s = struk(j({ pelanggan: 'Nama Pelanggan Yang Panjang Sekali Banget', isi: [{ nama: 'Minyak goreng kemasan isi ulang 2 liter premium', n: 12, harga: 1_250_000, modal: 0, satuan: 'karton' }], total: 15_000_000, bayar: 15_000_000 }), { nama: 'Toko Sumber Rejeki Makmur Abadi Sentosa', alamat: 'Jl. Raya', telp: '', kaki: 'Terima kasih', lebar: 32 }).split('\n'); expect(Math.max(...s.map(x => x.length))).toBeLessThanOrEqual(32); expect(s.some(x => /^TOTAL\s+Rp15\.000\.000$/.test(x))).toBe(true) })
  it('pecahan dan pelipat', () => { expect(pecahan(23500)).toEqual([23500, 25000, 30000, 40000, 50000, 100000]); expect(lipat('abcdefgh ij', 4)).toEqual(['abcd', 'efgh', 'ij']) })
  it('CSV dengan ribuan titik atau koma', () => { expect(['1.500', '1,500', '1.500,5', 'Rp 12.000', '2,5', '-3'].map(angkaCsv)).toEqual([1500, 1500, 1500.5, 12000, 2.5, -3]); expect(barangDariTabel([['Kode', 'Nama Barang', 'Harga Beli', 'Harga Jual', 'Stok'], ['0899', 'Teh', '2.000', '3.500', '12']], () => 'x')[0]).toMatchObject({ nama: 'Teh', kode: '0899', modal: 2000, jual: 3500, stok: 12, satuan: 'pcs' }) })
})
describe('ceklis', () => {
  it('bolak-balik teks tanpa kehilangan', () => { let n = 0; for (const p of BAWAAN) expect(keTeks(dariTeks(keTeks(p.bagian), () => String(n++)))).toBe(keTeks(p.bagian)) })
  it('nilai hanya dari yang dijawab', () => { let n = 0; const p = { id: 'p', nama: 'x', ttd: [], bagian: dariTeks('Oli\nBan [foto]\nJam [angka: jam]\nRem', () => 'b' + n++) }, ids = p.bagian[0].butir.map(b => b.id), r = nilai({ pola: p, isi: { [ids[0]]: { j: 'ok' }, [ids[1]]: { j: 'tidak' }, [ids[3]]: { j: 'na' } } }); expect(r).toMatchObject({ ok: 1, tidak: 1, na: 1, kosong: 1, skor: 50, kurangFoto: 1 }) })
})
