import { useState } from 'react'
import { CaretLeft, CaretRight, Export, Plus, Wallet } from '@phosphor-icons/react'
import { Angka2, Btn, IkonBtn, Kolom, Kosong, Lembar, Pilih, Teks, Uang } from '../ui/kit'
import { uid, useStored } from '../lib/store'
import { csv, dari, num, rp, tgl, ymd } from '../lib/format'
import { simpan } from '../lib/files'
import { kabar, tanya } from '../ui/dialog'

export interface Trx { id: string; t: 'keluar' | 'masuk'; n: number; kat: string; ket: string; tgl: string }
export const KAT = { keluar: ['Makan', 'Transportasi', 'Belanja', 'Tagihan', 'Rumah', 'Kesehatan', 'Pendidikan', 'Hiburan', 'Keluarga', 'Sedekah', 'Tabungan', 'Lainnya'], masuk: ['Gaji', 'Usaha', 'Bonus', 'Pemberian', 'Bunga', 'Lainnya'] }
const kosong = (): Trx => ({ id: '', t: 'keluar', n: 0, kat: 'Makan', ket: '', tgl: ymd() })

export default function Keuangan() {
  const [trx, setTrx] = useStored<Trx[]>('keu-trx', []), [batas, setBatas] = useStored<Record<string, number>>('keu-anggaran', {}), [bln, setBln] = useState(ymd().slice(0, 7)), [f, setF] = useState<Trx | null>(null), [ang, setAng] = useState(false), [semua, setSemua] = useState(false)
  const l = trx.filter(x => x.tgl.startsWith(bln)).sort((a, b) => b.tgl.localeCompare(a.tgl) || b.id.localeCompare(a.id)), jml = (t: Trx['t']) => l.filter(x => x.t === t).reduce((a, x) => a + x.n, 0), keluar = jml('keluar'), masuk = jml('masuk')
  const per = Object.entries(l.filter(x => x.t === 'keluar').reduce<Record<string, number>>((a, x) => ({ ...a, [x.kat]: (a[x.kat] ?? 0) + x.n }), {})), baris = [...new Set([...per.map(x => x[0]), ...Object.keys(batas).filter(k => batas[k])])].map(k => ({ k, n: per.find(x => x[0] === k)?.[1] ?? 0, b: batas[k] ?? 0 })).sort((a, b) => b.n - a.n), maks = Math.max(1, ...baris.map(x => x.n))
  const geserBln = (d: number) => { const x = dari(bln + '-01'); x.setMonth(x.getMonth() + d); setBln(ymd(x).slice(0, 7)) }
  const kini = ymd().slice(0, 7) === bln, hr = kini ? new Date().getDate() : dari(ymd(new Date(dari(bln + '-01').getFullYear(), dari(bln + '-01').getMonth() + 1, 0))).getDate(), totBatas = Object.values(batas).reduce((a, b) => a + b, 0), sisaHari = kini ? new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - hr + 1 : 0
  const simpanTrx = () => { if (!f!.n) return; setTrx(o => (f!.id ? o.map(x => (x.id === f!.id ? f! : x)) : [...o, { ...f!, id: uid() }])); setF(null); kabar('Tersimpan') }
  return <>
    <div className="aksi kiri" style={{ justifyContent: 'space-between', alignItems: 'center' }}><IkonBtn ikon={CaretLeft} label="Bulan sebelumnya" onClick={() => geserBln(-1)} /><b>{dari(bln + '-01').toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</b><IkonBtn ikon={CaretRight} label="Bulan berikutnya" onClick={() => geserBln(1)} /></div>
    <div className="kotak"><Angka2 data={[['Pengeluaran', rp(keluar), 'besar'], ['Pemasukan', rp(masuk)], ['Selisih', <span className={masuk - keluar >= 0 ? 'masuk' : ''}>{rp(masuk - keluar)}</span>], ...(keluar ? [['Rata-rata sehari', rp(keluar / hr)] as const] : []), ...(totBatas && kini ? [['Aman dibelanjakan hari ini', rp(Math.max(0, (totBatas - keluar) / sisaHari))] as const] : [])]} /></div>
    <Btn jenis="utama" ikon={Plus} penuh onClick={() => setF({ ...kosong(), tgl: kini ? ymd() : bln + '-01' })}>Catat</Btn>
    <div className="kotak"><h2>Per kategori</h2>{baris.length ? baris.map(x => { const lewat = x.b > 0 && x.n > x.b; return <div key={x.k} style={{ display: 'grid', gap: 5 }}><div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15 }}><b>{x.k}</b><span style={{ fontVariantNumeric: 'tabular-nums' }}>{rp(x.n)}{x.b > 0 && <span className="redup"> / {rp(x.b)}</span>}</span></div><div className={'batang' + (lewat ? ' lewat' : '')}><i style={{ width: `${Math.min(100, (x.n / (x.b || maks)) * 100)}%` }} /></div>{lewat && <small style={{ color: 'var(--bahaya)' }}>Lewat {rp(x.n - x.b)}</small>}</div> }) : <p className="redup">Belum ada pengeluaran bulan ini.</p>}<Btn onClick={() => setAng(true)}>Atur anggaran</Btn></div>
    <div className="kotak"><h2>Catatan</h2>{l.length ? <ul className="daftar">{(semua ? l : l.slice(0, 25)).map(x => <li key={x.id}><button type="button" className="utama-b" onClick={() => setF(x)}><b>{x.ket || x.kat}</b><small>{tgl(x.tgl, { day: 'numeric', month: 'short' })} · {x.kat}</small></button><span className={'nilai' + (x.t === 'masuk' ? ' masuk' : '')}>{x.t === 'masuk' ? '+' : ''}{num(x.n)}</span></li>)}</ul> : <Kosong ikon={Wallet} judul="Belum ada catatan">Catat satu pengeluaran hari ini. Butuh lima detik.</Kosong>}{l.length > 25 && !semua && <Btn onClick={() => setSemua(true)}>Tampilkan semua ({l.length})</Btn>}
      {trx.length > 0 && <Btn ikon={Export} onClick={async () => kabar(await simpan([{ name: 'keuangan.csv', blob: new Blob([csv([['Tanggal', 'Jenis', 'Kategori', 'Keterangan', 'Jumlah'], ...[...trx].sort((a, b) => a.tgl.localeCompare(b.tgl)).map(x => [x.tgl, x.t, x.kat, x.ket, x.n])])], { type: 'text/csv' }) }]))}>Ekspor semua ke Excel (CSV)</Btn>}</div>
    <Lembar buka={!!f} tutup={() => setF(null)} judul={f?.id ? 'Ubah catatan' : 'Catat'}>{f && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); simpanTrx() }}>
      <Pilih label="Jenis" value={f.t} on={t => setF({ ...f, t, kat: KAT[t][0] })} opsi={[['keluar', 'Keluar'], ['masuk', 'Masuk']]} /><Kolom label="Jumlah"><Uang value={f.n} on={n => setF({ ...f, n })} autoFocus style={{ fontSize: 24, fontWeight: 700 }} /></Kolom>
      <div className="pilih lipat" role="radiogroup" aria-label="Kategori">{KAT[f.t].map(x => <button type="button" role="radio" aria-checked={x === f.kat} key={x} onClick={() => setF({ ...f, kat: x })}>{x}</button>)}</div>
      <div className="dua"><Kolom label="Keterangan"><Teks value={f.ket} on={ket => setF({ ...f, ket })} placeholder="Opsional" /></Kolom><Kolom label="Tanggal"><Teks type="date" value={f.tgl} on={t => t && setF({ ...f, tgl: t })} /></Kolom></div>
      <div className="aksi">{f.id && <Btn onClick={async () => { if (await tanya({ judul: 'Hapus catatan ini?', isi: `${f.ket || f.kat}, ${rp(f.n)}`, ya: 'Hapus', bahaya: true })) { setTrx(o => o.filter(x => x.id !== f.id)); setF(null) } }}>Hapus</Btn>}<Btn jenis="utama" type="submit" disabled={!f.n}>Simpan</Btn></div></form>}</Lembar>
    <Lembar buka={ang} tutup={() => setAng(false)} judul="Anggaran per bulan"><p className="redup">Kosongkan kategori yang tidak perlu dibatasi.</p>{KAT.keluar.map(x => <Kolom baris key={x} label={x}><Uang value={batas[x] ?? 0} on={n => setBatas(o => ({ ...o, [x]: n }))} style={{ width: 170 }} aria-label={`Anggaran ${x}`} /></Kolom>)}<Btn jenis="utama" onClick={() => setAng(false)}>Selesai</Btn></Lembar>
  </>
}
