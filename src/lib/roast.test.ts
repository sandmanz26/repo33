import { describe, expect, it, vi } from 'vitest'
vi.hoisted(() => { const g = globalThis as unknown as Record<string, unknown>; g.addEventListener ??= () => {}; g.document ??= { addEventListener: () => {}, baseURI: 'http://x/' } })
import { catatRutin, jatahHarian, jatuhTempo, saldoDompet, type Trx } from './uang'
import { alatUntuk, saring, tidakAda } from '../catalog'
import { romawi } from '../tools/cap-pdf'
import { dataSurat, POLA } from '../tools/surat'
import { barangDariTabel, pecahanCsv, ringkas, utang } from './toko'
import { tanggalMerah } from './libur'
import { OPSI_AWAL, pengingatBerikut } from './salat'
import { bacaAngka, bacaRupiah } from '../ui/kit'
import { sisipkan } from './store'
import { csv, parseTabel } from './format'
import { ulangan } from '../tools/langganan'
import { hitungInv } from '../tools/invoice'

/* Setiap uji di sini berasal dari temuan roast yang nyata (docs/ROAST.md), supaya tidak terulang. */
const x = (o: Partial<Trx>): Trx => ({ id: 'a', t: 'keluar', n: 0, kat: 'Makan', ket: '', tgl: '2026-12-25', ...o })
describe('uang', () => {
  it('masa coba yang lewat tidak digeser ke tahun depan', () => { const l = { siklus: 'tahun' as const, mulai: '2026-12-20' }; expect(jatuhTempo({ ...l, coba: true }, '2026-12-25')).toBe('2026-12-20'); expect(jatuhTempo(l, '2026-12-25')).toBe('2027-12-20') })
  it('jatah harian berkurang setelah belanja dan tidak terganggu kategori tanpa anggaran', () => {
    const b = { Makan: 700000 }; expect(jatahHarian([], b, '2026-12-25').sisa).toBe(100000)
    expect(jatahHarian([x({ n: 100000 })], b, '2026-12-25').sisa).toBe(0)
    expect(jatahHarian([x({ n: 5e7, kat: 'Rumah' })], b, '2026-12-25').sisa).toBe(100000)
    expect(jatahHarian([x({ n: 150000 })], b, '2026-12-25').lewat).toBe(50000)
  })
  it('pindah dompet tidak mengubah total', () => { const s = saldoDompet([{ nama: 'A', awal: 100 }, { nama: 'B', awal: 0 }], [x({ t: 'pindah', n: 40, d: 'A', ke: 'B' }), x({ n: 10, d: 'B' }), x({ t: 'masuk', n: 5, d: 'A' })]); expect(s).toEqual({ A: 65, B: 30 }) })
  it('transaksi rutin menyusul bulan yang terlewat dan tidak dobel', () => { const r = [{ id: '1', t: 'keluar' as const, n: 1, kat: 'Rumah', ket: 'Kos', hari: 31, terakhir: '2026-01-31' }], h = catatRutin(r, '2026-04-10'); expect(h.trx.map(t => t.tgl)).toEqual(['2026-02-28', '2026-03-31']); expect(catatRutin(h.rutin, '2026-04-10').trx).toHaveLength(0) })
  it('invoice dengan diskon rupiah dan DP', () => expect(hitungInv({ item: [{ id: '1', apa: 'a', qty: 2, harga: 500000 }], diskon: 100000, diskonRp: true, pajak: 11, dp: 400000 })).toEqual({ sub: 1000000, diskon: 100000, pajak: 99000, total: 999000, dp: 400000, sisa: 599000 }))
})
describe('pencarian memakai bahasa sehari-hari', () => {
  const K: [string, string][] = [['hutang', 'patungan'], ['kwitansi', 'invoice'], ['struk', 'patungan'], ['perkecil pdf', 'kompres-pdf'], ['hilangkan password pdf', 'kunci-pdf'], ['foto 3x4', 'pas-foto'], ['3x4', 'pas-foto'], ['background merah', 'pas-foto'], ['ganti latar merah', 'pas-foto'], ['ngecilin foto', 'kompres-foto'], ['gambar ke teks', 'teks'], ['ambil lagu dari video', 'potong-audio'], ['sandi wifi', 'buat-qr'], ['bayar bareng', 'patungan'], ['200 kb', 'kompres-foto'], ['menggabungkan pdf', 'gabung'], ['gabungin pdf', 'gabung'], ['tanda tangan', 'tanda-tangan'], ['cicilan rumah', 'cicilan'], ['haid', 'siklus'], ['password', 'brankas'], ['video wa', 'kompres-video'], ['nada dering', 'potong-audio'], ['bikin cv', 'cv'], ['surat izin sakit', 'surat'], ['scan ktp', 'pindai'], ['blur foto', 'sensor'], ['pajak gaji', 'gaji']]
  it.each(K)('%s → %s', (q, id) => { const h = saring(q).map(a => a.id); expect(h.slice(0, 3)).toContain(id) })
  it('utang juga menemukan surat perjanjian', () => expect(saring('utang').map(a => a.id)).toContain('surat'))
  it('terus terang soal yang tidak ada', () => { expect(tidakAda('pdf ke word')).toMatch(/belum bisa/); expect(tidakAda('password')).toBeUndefined() })
  it('kata asing tidak menghasilkan apa pun', () => expect(saring('zzqx')).toHaveLength(0))
})
describe('masukan angka', () => {
  it.each([['1.500.000,00', 1500000], ['1,500,000.00', 1500000], ['Rp 25.000', 25000], ['1.50', 150], ['', 0]] as const)('rupiah %s', (a, b) => expect(bacaRupiah(a)).toBe(b))
  it('ribuan dan desimal', () => { expect(bacaAngka('1.500', true)).toBe(1500); expect(bacaAngka('1,5', true)).toBe(1.5); expect(bacaAngka('6.125')).toBe(6.125) })
  it('titik dan koma dipakai bersama', () => { for (const [s, n] of [['1.234,5', 1234.5], ['1,234.5', 1234.5], ['1.500.000', 1.5e6], ['1.500,', 1500], [',', 0], ['0,5', .5]] as const) for (const r of [true, false]) expect(bacaAngka(s, r)).toBe(n) })
  it('CSV stok bolak-balik tanpa mengubah angka', () => { const t = parseTabel(csv([['Nama', 'Stok', 'Minimum', 'Kedaluwarsa', 'Hitung stok'], ['Kopi', pecahanCsv(1.125), pecahanCsv(-2.5), '2027-01-31', 'Ya'], ['Cukur', '', 0, '', 'Tidak']])); const [a, b] = barangDariTabel(t, () => 'i'); expect([a.stok, a.min, a.kedaluwarsa, a.tanpaStok]).toEqual([1.125, -2.5, '2027-01-31', undefined]); expect(b.tanpaStok).toBe(true) })
  it('urungkan tidak membuang butir yang lebih baru', () => { expect(sisipkan([{ id: 'baru' }], { id: 'lama' }, 0)).toEqual([{ id: 'lama' }, { id: 'baru' }]); expect(sisipkan([{ id: 'lama' }], { id: 'lama' }, 0)).toHaveLength(1) })
  it('tagihan tanggal 31 tidak melompati bulan pendek', () => { expect(ulangan('bulan', '2026-01-31')).toBe('FREQ=MONTHLY;BYMONTHDAY=28,29,30,31;BYSETPOS=-1'); expect(ulangan('bulan', '2026-01-10')).toBe('FREQ=MONTHLY') })
})
describe('dokumen', () => {
  it('romawi', () => expect([1, 4, 9, 14, 40, 99].map(romawi)).toEqual(['i', 'iv', 'ix', 'xiv', 'xl', 'xcix']))
  it('alasan sakit tidak ikut ke surat pengunduran diri', () => { const d = dataSurat('resign', { nama: 'Budi', 'izin.alasan': 'demam berdarah', 'resign.jabatan': 'Kasir' }); expect(d).toEqual({ nama: 'Budi', jabatan: 'Kasir' }); expect(POLA.resign.isi(d)).not.toContain('demam') })
  it('lamaran untuk yang belum berpengalaman', () => expect(POLA.lamaran.isi({ pengalaman: 'belum pernah bekerja' })).not.toContain('pengalaman belum'))
  it('jumlah utang ditulis rupiah dan terbilang', () => expect(POLA.utang.isi({ jumlah: '25000000' })).toContain('Rp25.000.000 (dua puluh lima juta rupiah)'))
})

describe('temuan peninjau produk', () => {
  it('yang diketik orang menemukan alat yang tepat lebih dulu', () => { for (const [q, id] of [['bon', 'kasir'], ['piutang', 'kasir'], ['geotag', 'bukti'], ['joging', 'lari'], ['senter', 'kaca-pembesar'], ['foto ada jam nya', 'bukti'], ['foto berstempel', 'bukti'], ['suara bising', 'bising'], ['absen', 'jam-kerja'], ['catat utang pelanggan', 'kasir'], ['hitung uang kembalian', 'kasir'], ['uang bensin', 'perjalanan']]) expect([q, saring(q)[0]?.id]).toEqual([q, id]) })
  it('berkas kiriman ditawari alat yang memang untuknya', () => { expect(alatUntuk(['lain'], ['Cek genset.laci-ceklis'])[0].id).toBe('ceklis'); expect(alatUntuk(['lain'], ['stok.csv'])[0].id).toBe('stok'); expect(alatUntuk(['gambar'], ['a.jpg']).slice(0, 4).map(a => a.id)).toContain('reimburse') })
  it('barang tanpa modal tidak dianggap untung semuanya, diskon dibagi rata', () => { const j = (isi: [string, number, number][], diskon = 0) => ({ id: 'x', no: 1, t: 0, isi: isi.map(([nama, harga, modal]) => ({ nama, n: 1, harga, modal, satuan: '' })), diskon, total: isi.reduce((a, x) => a + x[1], 0) - diskon, bayar: 0, cara: 'tunai' as const, pelanggan: '' }); expect(ringkas([j([['A', 10000, 7000], ['B', 10000, 0]])])).toMatchObject({ omzet: 20000, laba: 3000, tanpaModal: 1 }); expect(ringkas([j([['A', 10000, 7000], ['B', 10000, 0]], 2000)]).laba).toBe(2000); expect(ringkas([j([['B', 10000, 0]])]).adaModal).toBe(false) })
  it('nama yang ditulis berbeda tetap satu orang', () => { const j = (pelanggan: string, total: number) => ({ id: pelanggan, no: 1, t: 5, isi: [], diskon: 0, total, bayar: 0, cara: 'kasbon' as const, pelanggan }); expect(utang([j('Pak Joko', 5000), j('pak  joko ', 3000)], [{ id: 'b', pelanggan: 'PAK JOKO', n: 2000, t: 9 }])).toEqual([{ nama: 'Pak Joko', n: 6000, sejak: 5 }]) })
  it('tanggal merah', () => { expect(tanggalMerah('2026-12-25')).toBe('Natal'); expect(tanggalMerah('2027-05-17')).toBe('Iduladha'); expect(tanggalMerah('2026-12-24')).toBeUndefined(); expect(tanggalMerah('2031-08-17')).toBe('Hari Kemerdekaan') })
  it('pengingat berikutnya hanya dari salat yang diminta', () => { const t = { nama: 'Jakarta', lat: -6.2, lon: 106.8, zona: 7 }, siang = Date.parse('2026-12-25T05:30:00Z'), r = pengingatBerikut(t, { ...OPSI_AWAL, ingat: ['subuh'], sebelum: 10 }, siang)!; expect(r.w).toBe('subuh'); expect(new Date(r.t).toISOString()).toMatch(/^2026-12-25T(20|21):/) })
})
