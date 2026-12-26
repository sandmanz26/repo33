import { useState } from 'react'
import { Angka2, Desimal, Kolom, Pilih, Teks } from '../ui/kit'
import { useStored } from '../lib/store'
import { useHari } from '../lib/hari'
import { umur } from '../lib/kecil'
import { geser, num, selisih, tambahBulan, tgl } from '../lib/format'

const L = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } as const
export default function Umur() {
  const h = useHari(), [m, setM] = useState<'umur' | 'jarak' | 'tambah'>('umur'), [lahir, setLahir] = useStored('umur-lahir', ''), [a, setA] = useState(h), [z, setZ] = useState(''), [n, setN] = useState(30), [sat, setSat] = useState<'hari' | 'minggu' | 'bulan'>('hari'), [maju, setMaju] = useState<1 | -1>(1)
  const u = lahir && lahir <= h ? umur(lahir, h) : null, d = z ? selisih(a, z) : 0, j = z ? umur(d < 0 ? z : a, d < 0 ? a : z) : null, hasil = a && (sat === 'bulan' ? tambahBulan(a, n * maju) : geser(a, n * maju * (sat === 'minggu' ? 7 : 1)))
  const kerja = (x: string, y: string) => { let k = 0; for (let i = 0, s = x; i < Math.min(4000, selisih(x, y)); i++, s = geser(s, 1)) { const w = new Date(s + 'T12:00').getDay(); if (w && w < 6) k++ } return k }
  return <><Pilih berjudul label="Hitung" value={m} on={setM} opsi={[['umur', 'Umur'], ['jarak', 'Jarak hari'], ['tambah', 'Tambah hari']]} />
    {m === 'umur' && <><div className="kotak"><Kolom label="Tanggal lahir"><Teks type="date" max={h} value={lahir} on={setLahir} /></Kolom>{u && <div className="jawab" style={{ '--uk': '27px' } as React.CSSProperties} data-testid="umur"><b>{u.thn} tahun {u.bln} bulan {u.hari} hari</b><span>Lahir hari {tgl(lahir, { weekday: 'long' })}</span></div>}</div>{u && <div className="kotak"><Angka2 data={[['Total hari', num(u.total)], ['Total minggu', num(Math.floor(u.total / 7))], [`Ulang tahun ke-${u.ke}`, u.ultah === h ? 'Hari ini' : `${selisih(h, u.ultah)} hari lagi`], ['Jatuh pada', tgl(u.ultah, { weekday: 'long' })]]} /></div>}</>}
    {m === 'jarak' && <div className="kotak"><div className="dua"><Kolom label="Dari"><Teks type="date" value={a} on={setA} /></Kolom><Kolom label="Sampai"><Teks type="date" value={z} on={setZ} /></Kolom></div>{j && a && <><div className="jawab" data-testid="jarak-hari"><b>{num(Math.abs(d))} hari</b><span>{[j.thn && `${j.thn} tahun`, j.bln && `${j.bln} bulan`, `${j.hari} hari`].filter(Boolean).join(' ')}</span></div><div className="rinci"><div><span>Senin sampai Jumat saja</span><b>{num(d < 0 ? kerja(z, a) : kerja(a, z))} hari</b></div></div></>}</div>}
    {m === 'tambah' && <div className="kotak"><Kolom label="Dari tanggal"><Teks type="date" value={a} on={setA} /></Kolom><Pilih berjudul label="Arah" value={maju} on={setMaju} opsi={[[1, 'Maju'], [-1, 'Mundur']]} /><div className="dua"><Kolom label="Jumlah"><Desimal ribuan value={n} on={x => setN(Math.min(40000, Math.round(x)))} /></Kolom><Kolom label="Satuan"><select className="isian" value={sat} onChange={e => setSat(e.target.value as 'hari')}><option value="hari">hari</option><option value="minggu">minggu</option><option value="bulan">bulan</option></select></Kolom></div>{hasil && <div className="jawab" style={{ '--uk': '28px' } as React.CSSProperties} data-testid="hasil-tanggal"><b>{tgl(hasil, L)}</b></div>}</div>}</>
}
