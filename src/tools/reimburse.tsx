import { useMemo, useRef, useState } from 'react'
import { CaretLeft, CaretRight, Camera, NotePencil, Export, FilePdf, Receipt } from '@phosphor-icons/react'
import { AmbilBerkas, Angka2, Btn, Catatan, Hasil, Kolom, Kosong, Lembar, Pilih, Teks, Uang, useKerja, IkonBtn } from '../ui/kit'
import { LembarKamera } from '../ui/lembar-kamera'
import { Foto, Galeri } from '../ui/foto'
import { getVal, sisipkan, uid, useStored } from '../lib/store'
import { simpanMedia, wajibMedia } from '../lib/media'
import { muatGambar, keBlob } from '../lib/image'
import { mesinBaca } from '../lib/ocr'
import { bacaStruk } from '../lib/kerja'
import { kepala, kisiFoto, kolomTtd, nomori } from '../lib/laporan'
import { Penulis, catatanHilang, jadiPdf } from '../lib/pdf'
import { useHari } from '../lib/hari'
import { berkasCsv, num, rp, tambahBulan, tgl } from '../lib/format'
import type { Berkas } from '../lib/files'
import { kabar, tanya, terhapus } from '../ui/dialog'

export interface Klaim { id: string; hari: string; toko: string; kat: string; total: number; ket: string; foto?: string; cek: boolean; status: '' | 'Diajukan' | 'Dibayar' }
const KAT = ['Makan', 'Transportasi', 'BBM', 'Tol dan parkir', 'Penginapan', 'Perlengkapan', 'Lainnya']
export default function Reimburse() {
  const hari = useHari(), [l, setL] = useStored<Klaim[]>('klaim', []), [nama, setNama] = useStored('klaim-nama', ''), [bln, setBln] = useState(hari.slice(0, 7)), [f, setF] = useState<Klaim | null>(null), [kam, setKam] = useState(false), [saring, setSaring] = useState<'semua' | 'belum'>('semua'), [jadi, setJadi] = useState<Berkas[]>([]), k = useKerja()
  const bi = useMemo(() => l.filter(x => x.hari.startsWith(bln) && (saring === 'semua' || !x.status)).sort((a, b) => b.hari.localeCompare(a.hari)), [l, bln, saring]), total = bi.reduce((a, x) => a + x.total, 0), namaBln = tgl(bln + '-01', { month: 'long', year: 'numeric' }), perKat = KAT.map(c => [c, bi.filter(x => x.kat === c).reduce((a, x) => a + x.total, 0)] as const).filter(x => x[1])
  // Struk langsung jadi catatan begitu difoto; kalau pembacaannya gagal atau aplikasinya tertutup, fotonya tetap ada dan tinggal diisi tangan.
  const antre = useRef<Klaim[]>([]), catat = (foto: string) => { const x: Klaim = { id: uid(), hari, toko: '', kat: 'Lainnya', total: 0, ket: '', foto, cek: true, status: '' }; setL(o => [...o, x]); return x }
  const baca = (baru: Klaim[]) => k.jalan('Menyiapkan mesin baca', async maju => {
    setBln(hari.slice(0, 7)); setSaring('semua'); setJadi([]); let i = 0
    const w = await mesinBaca('ind+eng', p => maju((i + p) / baru.length, 'Membaca struk'))
    try { for (; i < baru.length; i++) {
      const x = baru[i], r = bacaStruk((await w.baca(await muatGambar(await wajibMedia(x.foto!), 1800))).teks, hari), isi = { total: r.total, hari: r.hari || hari, toko: r.toko, kat: r.kat || 'Lainnya' }
      if (!getVal<Klaim[]>('klaim', []).some(y => y.id === x.id && y.cek)) continue // Sudah diisi atau dihapus sendiri selagi dibaca: jangan ditimpa.
      setL(o => o.map(y => (y.id === x.id ? { ...y, ...isi } : y))); setF(o => (o?.id === x.id && !o.total && !o.toko && !o.ket ? { ...o, ...isi } : o ?? (baru.length === 1 ? { ...x, ...isi } : o))); if (baru.length === 1 && r.hari) setBln(r.hari.slice(0, 7))
    } } finally { await w.tutup() }
    if (baru.length > 1) kabar(`${baru.length} struk terbaca. Periksa satu per satu.`)
  })
  const pdf = async () => { if (periksa && !(await tanya({ judul: `${periksa} struk belum kamu periksa`, isi: 'Angka hasil baca foto bisa salah. Periksa dulu sebelum diajukan ke kantor.', ya: 'Tetap buat', tidak: 'Periksa dulu' }))) return; k.jalan('Menyusun laporan', async maju => {
    const p = await Penulis.buat(false, 42), rs = [...bi].reverse(), kol = [24, 62, 176, 96, 153], X = kol.reduce((a, w) => [...a, a.at(-1)! + w], [p.m]); kepala(p, 'Laporan penggantian biaya', [['Nama', nama], ['Periode', namaBln], ['Jumlah pengeluaran', String(rs.length)], ['Total', rp(total)], ...perKat.map(([c, n]) => [c, rp(n)] as [string, string])])
    const baris = (v: string[], tebal = false) => { p.butuh(32); const y = p.y; let y1 = y; v.forEach((s, i) => { p.y = y; p.teks(s, { size: 9.5, f: tebal ? p.bold : p.reg, x: X[i], w: kol[i] - 6, rata: i === 4 ? 'kanan' : 'kiri', lh: 1.25 }); y1 = Math.min(y1, p.y) }); p.y = y1 - 4; p.garis(.5, .8); p.y -= 5 }
    baris(['No', 'Tanggal', 'Uraian', 'Kategori', 'Jumlah'], true); rs.forEach((x, i) => baris([String(i + 1), tgl(x.hari, { day: 'numeric', month: 'short' }), [x.toko, x.ket, !x.foto && 'Tanpa struk'].filter(Boolean).join('\n'), x.kat, rp(x.total)])); baris(['', '', 'Total', '', rp(total)], true); p.y -= 14; await kolomTtd(p, [{ peran: 'Diajukan oleh', nama }, { peran: 'Disetujui oleh', nama: '' }])
    const ft = rs.flatMap((x, i) => (x.foto ? [{ k: x.foto, ket: `No. ${i + 1}: ${x.toko || x.kat}, ${tgl(x.hari)}, ${rp(x.total)}` }] : [])); if (ft.length) { p.baru(); p.teks('Struk', { f: p.bold, size: 15, setelah: 8 }); await kisiFoto(p, ft, 2, 300, i => maju(i / ft.length)) }
    nomori(p, `Penggantian biaya ${namaBln}`); setJadi([{ name: `Penggantian biaya ${bln}${nama ? ' ' + nama : ''}.pdf`, blob: await jadiPdf(p.d) }]); if (catatanHilang()) kabar(catatanHilang(), true)
  }) }
  const ubahStatus = (status: Klaim['status']) => { const ids = new Set(bi.map(x => x.id)); setL(o => o.map(x => (ids.has(x.id) ? { ...x, status } : x))) }, periksa = bi.filter(x => x.cek).length
  return <>{k.bar ?? <><Btn jenis="utama" ikon={Camera} penuh onClick={() => { antre.current = []; setKam(true) }}>Foto struk</Btn><div className="aksi"><AmbilBerkas titipan ringkas banyak terima={['gambar']} label="Pilih foto dari galeri" on={async fs => { const baru: Klaim[] = []; try { for (const g of fs) baru.push(catat(await simpanMedia(await keBlob(await muatGambar(g, 1800), 'image/jpeg', .85)))) } catch (e) { kabar((e as Error).message, true) } if (baru.length) baca(baru) }} /><Btn kecil ikon={NotePencil} onClick={() => setF({ id: '', hari, toko: '', kat: 'Transportasi', total: 0, ket: '', cek: false, status: '' })}>Isi tanpa struk</Btn></div></>}
    {l.length ? <><div className="kotak"><div className="baris-ket" style={{ alignItems: 'center' }}><IkonBtn ikon={CaretLeft} label="Sebelumnya" onClick={() => setBln(tambahBulan(bln + '-01', -1).slice(0, 7))} /><b>{namaBln}</b><IkonBtn ikon={CaretRight} label="Berikutnya" disabled={bln >= hari.slice(0, 7)} onClick={() => setBln(tambahBulan(bln + '-01', 1).slice(0, 7))} /></div></div><Angka2 data={[['Total', rp(total), 'besar'], ['Struk', num(bi.length)], ['Belum diajukan', rp(bi.filter(x => !x.status).reduce((a, x) => a + x.total, 0))]]} />
      {periksa > 0 && !k.sibuk && <Catatan awas>{periksa} struk belum kamu periksa. Angka hasil baca foto bisa salah, terutama struk yang pudar.</Catatan>}
      <div className="kotak"><Pilih berjudul label="Tampilkan" value={saring} on={setSaring} opsi={[['semua', 'Semua'], ['belum', 'Belum diajukan']]} /><ul className="daftar">{bi.map(x => <li key={x.id}>{x.foto && <span style={{ width: 48 }}><Foto k={x.foto} /></span>}<button type="button" className="utama-b" onClick={() => setF(x)}><b>{x.toko || x.kat}</b><small>{tgl(x.hari, { day: 'numeric', month: 'short' })}, {x.cek ? 'perlu diperiksa' : x.status || x.kat}</small></button><span className="nilai">{x.total ? rp(x.total) : 'Isi total'}</span></li>)}</ul>{!bi.length && <p className="redup">Tidak ada struk.</p>}</div>
      {bi.length > 0 && !k.sibuk && <div className="kotak"><h2>Ajukan</h2><Kolom label="Nama kamu"><Teks value={nama} on={setNama} /></Kolom><Btn jenis="utama" ikon={FilePdf} onClick={pdf}>Laporan PDF dengan foto struk</Btn><Btn ikon={Export} onClick={() => setJadi([{ name: `penggantian-${bln}.csv`, blob: berkasCsv([['Tanggal', 'Toko', 'Kategori', 'Jumlah', 'Keterangan', 'Status'], ...[...bi].reverse().map(x => [x.hari, x.toko, x.kat, x.total, x.ket, x.status])]) }])}>CSV</Btn><Pilih label="Tandai semua yang tampil" value={bi.every(x => x.status === bi[0].status) ? bi[0].status : ('campur' as Klaim['status'])} on={ubahStatus} opsi={[['', 'Belum'], ['Diajukan', 'Diajukan'], ['Dibayar', 'Dibayar']]} /></div>}<Hasil files={jadi} dari="reimburse" /></>
      : !k.sibuk && <Kosong ikon={Receipt} judul="Foto struknya sebelum pudar">Total dan tanggalnya dibaca otomatis di HP ini. Di akhir bulan jadi satu laporan lengkap dengan fotonya.</Kosong>}
    <LembarKamera buka={kam} tutup={() => { setKam(false); const a = antre.current; antre.current = []; if (a.length) baca(a) }} judul="Foto struk" on={q => void antre.current.push(catat(q))} />
    <Lembar buka={!!f} tutup={() => setF(null)} judul={f && !f.foto ? 'Pengeluaran tanpa struk' : 'Periksa struk'}>{f && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); setL(o => (f.id ? o.map(x => (x.id === f.id ? { ...f, cek: false } : x)) : [...o, { ...f, id: uid(), cek: false }])); setBln(f.hari.slice(0, 7)); setF(null); setJadi([]) }}>{f.foto && <Galeri ks={[f.foto]} judul="Struk" />}<Kolom label="Total" hint={f.total || !f.foto ? undefined : 'Tidak terbaca. Isi sesuai struk.'}><Uang value={f.total} on={x => setF({ ...f, total: x })} /></Kolom><div className="dua"><Kolom label="Tanggal"><Teks type="date" max={hari} value={f.hari} on={h => h && setF({ ...f, hari: h })} /></Kolom><Kolom label="Toko"><Teks value={f.toko} on={toko => setF({ ...f, toko })} /></Kolom></div><Pilih label="Kategori" value={f.kat} on={kat => setF({ ...f, kat })} opsi={KAT.map(x => [x, x] as const)} /><Kolom label="Keperluan"><Teks value={f.ket} on={ket => setF({ ...f, ket })} placeholder={f.foto ? 'Makan siang dengan klien' : 'Ojek ke kantor klien'} /></Kolom><div className="aksi">{f.id && <Btn type="button" onClick={() => { const i = l.findIndex(x => x.id === f.id), x = l[i]; setL(o => o.filter(y => y.id !== f.id)); setF(null); terhapus('Struk dihapus', () => setL(o => sisipkan(o, x, i))) }}>Hapus</Btn>}<Btn jenis="utama" type="submit" disabled={!f.total}>{f.foto ? 'Sudah benar' : 'Simpan'}</Btn></div></form>}</Lembar></>
}
