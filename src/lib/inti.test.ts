import { describe, expect, it } from 'vitest'
import { csv, geser, parseTabel, rp, selisih, tambahBulan, terbilang, ymd } from './format'
import { bergembok, bukaGembok, gembok } from './gembok'
import { base32, buatSandi, buka, kunci, parseOtpauth, saltBaru, totp, turunkan } from './crypto'
import { rekor, rentetan, siklus, type Kebiasaan } from './diri'
import { cariTepi, homografi, type Sudut } from './scan'
import { hzMidi, midiHz, nada, RATE, sintesis, wav } from './audio'
import { bersihkan } from './image'
import { tafsir } from './qr'
import { catat } from '../tools/kebiasaan-inti'

describe('tanggal dan angka', () => {
  it('tanggal lokal, tahun kabisat, akhir bulan', () => { expect(ymd(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01'); expect(geser('2028-02-28', 1)).toBe('2028-02-29'); expect(selisih('2026-03-01', '2026-02-28')).toBe(-1); expect(tambahBulan('2026-12-31', 2)).toBe('2027-02-28') })
  it('terbilang', () => { expect(terbilang(0)).toBe('nol'); expect(terbilang(11)).toBe('sebelas'); expect(terbilang(1_215_000)).toBe('satu juta dua ratus lima belas ribu'); expect(terbilang(1_001_100)).toBe('satu juta seribu seratus') ; expect(terbilang(100_010)).toBe('seratus ribu sepuluh') })
  it('rupiah', () => expect(rp(-1250000)).toBe('−Rp1.250.000'))
  it('CSV bolak-balik, dan rumus Excel dijinakkan', () => { const r = [['a "b", c', 'x\ny'], ['=1+1', '-san'], ['tiga', '3']], t = csv(r); expect(t).toContain("'=1+1"); expect(parseTabel(t)).toEqual(r) })
  it('tempel dari Excel', () => expect(parseTabel('inu\tanjing, besar\nneko\tkucing\n')).toEqual([['inu', 'anjing, besar'], ['neko', 'kucing']]))
})
describe('kripto', () => {
  it('TOTP sesuai vektor RFC 6238', async () => {
    const k = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', o = { kunci: k, digit: 8, periode: 30 }
    for (const [t, c] of [[59, '94287082'], [1111111109, '07081804'], [1234567890, '89005924'], [20000000000, '65353130']] as const) expect(await totp({ ...o, algo: 'SHA-1' }, t * 1000)).toBe(c)
    expect(await totp({ ...o, kunci: 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQGEZA', algo: 'SHA-256' }, 59000)).toBe('46119246')
  })
  it('otpauth dibaca, QR ekspor ditolak dengan jelas', () => { expect(parseOtpauth('otpauth://totp/GitHub:budi%40x.id?secret=jbsw y3dp&issuer=GitHub&digits=6')).toMatchObject({ layanan: 'GitHub', akun: 'budi@x.id', kunci: 'JBSWY3DP', digit: 6, periode: 30, algo: 'SHA-1' }); expect(() => parseOtpauth('otpauth-migration://offline?data=x')).toThrow(/ekspor/); expect(() => base32('0189')).toThrow() })
  it('enkripsi bolak-balik; sandi salah atau data diubah ditolak', async () => {
    const s = saltBaru(), k = await turunkan('kuda baterai', s, 1000), e = await kunci({ a: 'rahasia 🔑' }, k, s, 1000); expect(JSON.stringify(e)).not.toContain('rahasia'); expect(await buka(e, k)).toEqual({ a: 'rahasia 🔑' })
    await expect(buka(e, await turunkan('salah', s, 1000))).rejects.toThrow(); await expect(buka({ ...e, ct: (e.ct[0] === 'A' ? 'B' : 'A') + e.ct.slice(1) }, k)).rejects.toThrow()
  })
  it('sandi buatan memuat semua jenis karakter', () => { for (let i = 0; i < 300; i++) { const s = buatSandi(8, { besar: true, angka: true, simbol: true }); expect(s).toHaveLength(8); expect(s).toMatch(/[a-z]/); expect(s).toMatch(/[A-Z]/); expect(s).toMatch(/\d/); expect(s).toMatch(/[^a-zA-Z\d]/) } })
})
describe('gembok berkas', () => {
  it('nama dan isi kembali utuh, sandi salah dan kepala yang diubah ditolak', async () => { const d = crypto.getRandomValues(new Uint8Array(50_000)), g = await gembok(new File([d], 'foto é.jpg'), 'sandi123', 1000); expect(await bergembok(g)).toBe(true); expect(await bergembok(new Blob(['LACI']))).toBe(false); const r = await bukaGembok(g, 'sandi123'); expect(r.name).toBe('foto é.jpg'); expect([...r.data]).toEqual([...d]); await expect(bukaGembok(g, 'sandi124')).rejects.toThrow(/salah/); const u = new Uint8Array(await g.arrayBuffer()); u[12] ^= 1; await expect(bukaGembok(new Blob([u]), 'sandi123')).rejects.toThrow() })
})
describe('kebiasaan dan siklus', () => {
  const k: Kebiasaan = { id: 'k', nama: '', hari: [1, 2, 3, 4, 5], target: 1, satuan: '', mulai: '2026-01-01' }, L = (...t: string[]) => ({ k: Object.fromEntries(t.map(x => [x, 1])) })
  it('akhir pekan di luar jadwal tidak memutus rentetan', () => expect(rentetan(k, L('2026-12-17', '2026-12-18', '2026-12-21', '2026-12-22'), '2026-12-22')).toBe(4))
  it('hari ini belum dikerjakan tidak memutus, kemarin bolong memutus', () => { expect(rentetan(k, L('2026-12-21', '2026-12-22'), '2026-12-23')).toBe(2); expect(rentetan(k, L('2026-12-21'), '2026-12-23')).toBe(0) })
  it('rekor', () => expect(rekor(k, L('2026-12-01', '2026-12-02', '2026-12-03', '2026-12-07', '2026-12-08'))).toBe(3))
  it('ketukan berputar', () => { const x = { ...k, target: 2 }; let l = {}; l = catat(l, x, 't'); l = catat(l, x, 't'); expect(l).toEqual({ k: { t: 2 } }); expect(catat(l, x, 't')).toEqual({ k: { t: 0 } }) })
  it('siklus aneh tidak merusak perkiraan, bulan yang lupa dicatat diabaikan', () => { const s = siklus([{ mulai: '2026-01-01', lama: 5 }, { mulai: '2026-01-30', lama: 5 }, { mulai: '2026-02-28', lama: 5 }, { mulai: '2026-05-26', lama: 4 }, { mulai: '2026-06-24', lama: 5 }], '2026-06-25'); expect(s.gaps).toEqual([29, 29, 29]); expect(s.berikut).toBe('2026-07-23'); expect(s.hariKe).toBe(2) })
})
describe('pindai', () => {
  it('homografi memetakan keempat sudut dengan tepat', () => { const q: Sudut = [[12, 8], [90, 20], [80, 95], [5, 70]], H = homografi(q);[[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([u, v], i) => { const [x, y] = H(u, v); expect(x).toBeCloseTo(q[i][0], 6); expect(y).toBeCloseTo(q[i][1], 6) }) })
  it('menemukan kertas miring di meja gelap, menolak foto tanpa kertas', () => {
    const w = 220, h = 300, q: Sudut = [[40, 30], [190, 50], [175, 270], [25, 250]], g = new Float32Array(w * h), di = (x: number, y: number) => q.every(([a, b], i) => { const [c, d] = q[(i + 1) % 4]; return (c - a) * (y - b) - (d - b) * (x - a) >= 0 })
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) g[y * w + x] = di(x, y) ? 215 - x * .15 : 60 + ((x * 7 + y * 13) % 25)
    const r = cariTepi(g, w, h)!; expect(r).not.toBeNull(); r.forEach(([x, y], i) => { expect(Math.abs(x * w - q[i][0])).toBeLessThan(5); expect(Math.abs(y * h - q[i][1])).toBeLessThan(5) })
    for (let i = 0; i < g.length; i++) g[i] = (i * 7919) % 256; expect(cariTepi(g, w, h)).toBeNull()
  })
})
describe('suara', () => {
  it('nada senar terbaca dalam 3 sen, termasuk senar dengan harmonik kuat', () => { for (const m of [28, 33, 40, 45, 50, 55, 59, 64, 76]) { const f = midiHz(m), b = Float32Array.from({ length: 4096 }, (_, i) => [.35, .5, .4, .25, .1].reduce((s, a, k) => s + a * .3 * Math.sin((2 * Math.PI * f * (k + 1) * i) / 48000), 0)), r = nada(b, 48000, m < 40 ? 28 : 60); expect(r, `midi ${m}`).not.toBeNull(); expect(Math.abs(hzMidi(r!.hz) - m) * 100).toBeLessThan(3) } })
  it('hening dan derau tidak dianggap nada', () => { expect(nada(new Float32Array(4096), 48000)).toBeNull(); let s = 1; expect(nada(Float32Array.from({ length: 4096 }, () => ((s = (s * 48271) % 2147483647) / 2147483647 - .5)), 48000)).toBeNull() })
  it('sambungan putaran suara latar mulus', () => { const o = sintesis('ombak', 48), lompat = Math.abs(o[0] - o.at(-1)!); let maks = 0; for (let i = 1; i < o.length; i++) maks = Math.max(maks, Math.abs(o[i] - o[i - 1])); expect(o).toHaveLength(RATE * 48); expect(lompat).toBeLessThanOrEqual(maks) })
  it('kepala WAV benar', async () => { const v = new DataView(await wav([new Float32Array(10), new Float32Array(10)], 44100).arrayBuffer()); expect(v.byteLength).toBe(84); expect(v.getUint32(28, true)).toBe(176400); expect(v.getUint32(40, true)).toBe(40) })
})
describe('hapus jejak foto', () => {
  const seg = (id: number, d: number[]) => [0xff, id, (d.length + 2) >> 8, (d.length + 2) & 255, ...d], s = (t: string) => [...t].map(c => c.charCodeAt(0))
  it('EXIF, komentar, dan buntut dibuang; piksel dan arah foto tetap', () => {
    const exif = [...s('Exif\0\0'), ...s('II'), 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0], q = seg(0xdb, [0, 1, 2, 3]), scan = [0xff, 0xda, 0, 2, 9, 8, 7, 0xff, 0, 6, 0xff, 0xd9]
    const { meta, bersih } = bersihkan(new Uint8Array([0xff, 0xd8, ...seg(0xe1, exif), ...seg(0xfe, s('rahasia')), ...q, ...scan, ...s('video tersembunyi')]).buffer), b = [...bersih!]
    expect(meta.orientasi).toBe(6); expect(meta.bagian).toContain('EXIF'); expect(String.fromCharCode(...b)).not.toMatch(/rahasia|tersembunyi/); expect(b.slice(-scan.length)).toEqual(scan); expect(b.join().includes(q.join())).toBe(true)
    expect(bersihkan(bersih!.slice().buffer as ArrayBuffer).meta.orientasi).toBe(6)
  })
})
describe('isi QR', () => {
  it('tautan mencurigakan diberi peringatan', () => { expect(tafsir('https://tokopedia.com/x').awas).toEqual([]); expect(tafsir('http://bit.ly/abc').awas).toHaveLength(2); expect(tafsir('https://bca.co.id@1.2.3.4/undangan.apk').awas).toHaveLength(3); expect(tafsir('https://bca.co.id@1.2.3.4/x').judul).toBe('1.2.3.4') })
  it('QRIS menampilkan nama merchant', () => { const f = (i: string, v: string) => i + String(v.length).padStart(2, '0') + v; expect(tafsir(f('00', '01') + f('01', '11') + f('59', 'WARUNG BU SRI') + f('60', 'BANDUNG')).rinci).toEqual([['Nama merchant', 'WARUNG BU SRI'], ['Kota', 'BANDUNG']]) })
  it('WiFi dengan karakter khusus', () => expect(tafsir('WIFI:T:WPA;S:Kopi\\;Kita;P:a\\:b\\\\c;;').rinci).toEqual([['Nama', 'Kopi;Kita'], ['Kata sandi', 'a:b\\c']]))
})
