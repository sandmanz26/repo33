import { useMemo, useState } from 'react'
import { CaretLeft, CaretRight, Camera, Export, FilePdf, Receipt } from '@phosphor-icons/react'
import { AmbilBerkas, Angka2, Btn, Catatan, Hasil, Kolom, Kosong, Lembar, Pilih, Teks, Uang, useKerja, IkonBtn } from '../ui/kit'
import { LembarKamera } from '../ui/lembar-kamera'
import { Foto, Galeri } from '../ui/foto'
import { sisipkan, uid, useStored } from '../lib/store'
import { simpanMedia, wajibMedia } from '../lib/media'
import { muatGambar, keBlob } from '../lib/image'
import { mesinBaca } from '../lib/ocr'
import { bacaStruk } from '../lib/kerja'
import { kepala, kisiFoto, nomori } from '../lib/laporan'
import { Penulis, catatanHilang, jadiPdf } from '../lib/pdf'
import { useHari } from '../lib/hari'
import { berkasCsv, num, rp, tambahBulan, tgl } from '../lib/format'
import type { Berkas } from '../lib/files'
import { kabar, terhapus } from '../ui/dialog'

export interface Klaim { id: string; hari: string; toko: string; kat: string; total: number; ket: string; foto?: string; cek: boolean; status: '' | 'Diajukan' | 'Dibayar' }
const KAT = ['Makan', 'Transportasi', 'BBM', 'Tol dan parkir', 'Penginapan', 'Perlengkapan', 'Lainnya']
export default function Reimburse() {
  const hari = useHari(), [l, setL] = useStored<Klaim[]>('klaim', []), [nama, setNama] = useStored('klaim-nama', ''), [bln, setBln] = useState(hari.slice(0, 7)), [f, setF] = useState<Klaim | null>(null), [kam, setKam] = useState(false), [saring, setSaring] = useState<'semua' | 'belum'>('semua'), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const bi = useMemo(() => l.filter(x => x.hari.startsWith(bln) && (saring === 'semua' || !x.status)).sort((a, b) => b.hari.localeCompare(a.hari)), [l, bln, saring]), total = bi.reduce((a, x) => a + x.total, 0), namaBln = tgl(bln + '-01', { month: 'long', year: 'numeric' }), perKat = KAT.map(c => [c, bi.filter(x => x.kat === c).reduce((a, x) => a + x.total, 0)] as const).filter(x => x[1])
  const baca = (ks: string[]) => k.jalan('Menyiapkan mesin baca', async maju => {
    // Struk disimpan dulu; kalau pembacaannya gagal, fotonya tetap ada dan tinggal diisi tangan.
    const baru: Klaim[] = ks.map(foto => ({ id: uid(), hari, toko: '', kat: 'Lainnya', total: 0, ket: '', foto, cek: true, status: '' })); setL(o => [...o, ...baru]); setBln(hari.slice(0, 7)); setSaring('semua'); setJadi([]); let i = 0
    const w = await mesinBaca('ind+eng', p => maju((i + p) / ks.length, 'Membaca struk'))
    try { for (; i < ks.length; i++) { const r = bacaStruk((await w.baca(await muatGambar(await wajibMedia(ks[i]), 1800))).teks, hari), id = baru[i].id; setL(o => o.map(x => (x.id === id ? { ...x, total: r.total, hari: r.hari || hari, toko: r.toko, kat: r.kat || 'Lainnya' } : x))); if (ks.length === 1) { if (r.hari) setBln(r.hari.slice(0, 7)); setF({ ...baru[0], total: r.total, hari: r.hari || hari, toko: r.toko, kat: r.kat || 'Lainnya' }) } } } finally { await w.tutup() }
    if (ks.length > 1) kabar(`${ks.length} struk terbaca. Periksa satu per satu.`)
  })
  const [antre, setAntre] = useState<string[]>([])
  const pdf = () => k.jalan('Menyusun laporan', async maju => {
    const p = await Penulis.buat(false, 42), rs = [...bi].reverse(), kol = [24, 62, 176, 96, 153], X = kol.reduce((a, w) => [...a, a.at(-1)! + w], [p.m]); kepala(p, 'Laporan penggantian biaya', [['Nama', nama], ['Periode', namaBln], ['Jumlah struk', String(rs.length)], ['Total', rp(total)], ...perKat.map(([c, n]) => [c, rp(n)] as [string, string])])
    const baris = (v: string[], tebal = false) => { p.butuh(32); const y = p.y; let y1 = y; v.forEach((s, i) => { p.y = y; p.teks(s, { size: 9.5, f: tebal ? p.bold : p.reg, x: X[i], w: kol[i] - 6, rata: i === 4 ? 'kanan' : 'kiri', lh: 1.25 }); y1 = Math.min(y1, p.y) }); p.y = y1 - 4; p.garis(.5, .8); p.y -= 5 }
    baris(['No', 'Tanggal', 'Uraian', 'Kategori', 'Jumlah'], true); rs.forEach((x, i) => baris([String(i + 1), tgl(x.hari, { day: 'numeric', month: 'short' }), [x.toko, x.ket].filter(Boolean).join('\n') || '-', x.kat, rp(x.total)])); baris(['', '', 'Total', '', rp(total)], true)
    const ft = rs.flatMap((x, i) => (x.foto ? [{ k: x.foto, ket: `No. ${i + 1}: ${x.toko || x.kat}, ${tgl(x.hari)}, ${rp(x.total)}` }] : [])); if (ft.length) { p.baru(); p.teks('Struk', { f: p.bold, size: 15, setelah: 8 }); await kisiFoto(p, ft, 2, 300, i => maju(i / ft.length)) }
    nomori(p, `Penggantian biaya ${namaBln}`); setJadi([{ name: `Penggantian biaya ${bln}${nama ? ' ' + nama : ''}.pdf`, blob: await jadiPdf(p.d) }]); if (catatanHilang()) kabar(catatanHilang(), true)
  })
  const ubahStatus = (status: Klaim['status']) => { const ids = new Set(bi.map(x => x.id)); setL(o => o.map(x => (ids.has(x.id) ? { ...x, status } : x))) }, periksa = bi.filter(x => x.cek).length
  return <>{k.bar ?? <><Btn jenis="utama" ikon={Camera} penuh onClick={() => { setAntre([]); setKam(true) }}>Foto struk</Btn><AmbilBerkas ringkas banyak terima={['gambar']} label="Pilih foto dari galeri" on={async fs => { try { baca(await Promise.all(fs.map(async g => simpanMedia(await keBlob(await muatGambar(g, 1800), 'image/jpeg', .85))))) } catch (e) { kabar((e as Error).message, true) } }} /></>}
    {l.length ? <><div className="kotak"><div className="baris-ket" style={{ alignItems: 'center' }}><IkonBtn ikon={CaretLeft} label="Sebelumnya" onClick={() => setBln(tambahBulan(bln + '-01', -1).slice(0, 7))} /><b>{namaBln}</b><IkonBtn ikon={CaretRight} label="Berikutnya" disabled={bln >= hari.slice(0, 7)} onClick={() => setBln(tambahBulan(bln + '-01', 1).slice(0, 7))} /></div></div><Angka2 data={[['Total', rp(total), 'besar'], ['Struk', num(bi.length)], ['Belum diajukan', rp(bi.filter(x => !x.status).reduce((a, x) => a + x.total, 0))]]} />
      {periksa > 0 && !k.sibuk && <Catatan awas>{periksa} struk belum kamu periksa. Angka hasil baca foto bisa salah, terutama struk yang pudar.</Catatan>}
      <div className="kotak"><Pilih berjudul label="Tampilkan" value={saring} on={setSaring} opsi={[['semua', 'Semua'], ['belum', 'Belum diajukan']]} /><ul className="daftar">{bi.map(x => <li key={x.id}>{x.foto && <span style={{ width: 48 }}><Foto k={x.foto} /></span>}<button type="button" className="utama-b" onClick={() => setF(x)}><b>{x.toko || x.kat}</b><small>{tgl(x.hari, { day: 'numeric', month: 'short' })}, {x.cek ? 'perlu diperiksa' : x.status || x.kat}</small></button><span className="nilai">{x.total ? rp(x.total) : 'Isi total'}</span></li>)}</ul>{!bi.length && <p className="redup">Tidak ada struk.</p>}</div>
      {bi.length > 0 && !k.sibuk && <div className="kotak"><h2>Ajukan</h2><Kolom label="Nama kamu"><Teks value={nama} on={setNama} /></Kolom><Btn jenis="utama" ikon={FilePdf} onClick={pdf}>Laporan PDF dengan foto struk</Btn><Btn ikon={Export} onClick={() => setJadi([{ name: `penggantian-${bln}.csv`, blob: berkasCsv([['Tanggal', 'Toko', 'Kategori', 'Jumlah', 'Keterangan', 'Status'], ...[...bi].reverse().map(x => [x.hari, x.toko, x.kat, x.total, x.ket, x.status])]) }])}>CSV</Btn><Pilih label="Tandai semua yang tampil" value={bi.every(x => x.status === bi[0].status) ? bi[0].status : ('campur' as Klaim['status'])} on={ubahStatus} opsi={[['', 'Belum'], ['Diajukan', 'Diajukan'], ['Dibayar', 'Dibayar']]} /></div>}<Hasil files={jadi} dari="reimburse" /></>
      : !k.sibuk && <Kosong ikon={Receipt} judul="Foto struknya sebelum pudar">Total dan tanggalnya dibaca otomatis di HP ini. Di akhir bulan jadi satu laporan lengkap dengan fotonya.</Kosong>}
    <LembarKamera buka={kam} tutup={() => { setKam(false); if (antre.length) baca(antre); setAntre([]) }} judul="Foto struk" on={q => setAntre(o => [...o, q])} />
    <Lembar buka={!!f} tutup={() => setF(null)} judul="Periksa struk">{f && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); setL(o => o.map(x => (x.id === f.id ? { ...f, cek: false } : x))); setBln(f.hari.slice(0, 7)); setF(null); setJadi([]) }}>{f.foto && <Galeri ks={[f.foto]} judul="Struk" />}<Kolom label="Total" hint={f.total ? undefined : 'Tidak terbaca. Isi sesuai struk.'}><Uang value={f.total} on={x => setF({ ...f, total: x })} /></Kolom><div className="dua"><Kolom label="Tanggal"><Teks type="date" max={hari} value={f.hari} on={h => h && setF({ ...f, hari: h })} /></Kolom><Kolom label="Toko"><Teks value={f.toko} on={toko => setF({ ...f, toko })} /></Kolom></div><Pilih label="Kategori" value={f.kat} on={kat => setF({ ...f, kat })} opsi={KAT.map(x => [x, x] as const)} /><Kolom label="Keperluan"><Teks value={f.ket} on={ket => setF({ ...f, ket })} placeholder="Makan siang dengan klien" /></Kolom><div className="aksi"><Btn type="button" onClick={() => { const i = l.findIndex(x => x.id === f.id), x = l[i]; setL(o => o.filter(y => y.id !== f.id)); setF(null); terhapus('Struk dihapus', () => setL(o => sisipkan(o, x, i))) }}>Hapus</Btn><Btn jenis="utama" type="submit" disabled={!f.total}>Sudah benar</Btn></div></form>}</Lembar></>
}
