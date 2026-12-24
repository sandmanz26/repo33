import { useState } from 'react'
import { CaretLeft, CaretRight, Trash } from '@phosphor-icons/react'
import { Angka2, Btn, Catatan, IkonBtn, Kolom, Langkah, Teks } from '../ui/kit'
import { useStored } from '../lib/store'
import { dari, geser, selisih, tgl, ymd } from '../lib/format'
import { siklus, type Haid } from '../lib/diri'
import { kabar } from '../ui/dialog'

export default function SiklusHaid() {
  const [l, setL] = useStored<Haid[]>('siklus', []), [m, setM] = useState(ymd()), [lama, setLama] = useState(5), [bln, setBln] = useState(ymd().slice(0, 7)), hari = ymd(), s = siklus(l, hari), telat = s.berikut ? selisih(s.berikut, hari) : 0
  const tambah = () => { if (m > hari) return kabar('Tanggalnya belum terjadi.', true); if (l.some(x => Math.abs(selisih(x.mulai, m)) < 10)) return kabar('Sudah ada catatan di sekitar tanggal itu. Hapus dulu kalau mau mengganti.', true); setL(o => [...o, { mulai: m, lama }]); kabar('Tercatat') }
  const d0 = dari(bln + '-01'), awal = (d0.getDay() + 6) % 7, n = new Date(d0.getFullYear(), d0.getMonth() + 1, 0).getDate(), pindah = (d: number) => setBln(ymd(new Date(d0.getFullYear(), d0.getMonth() + d, 1)).slice(0, 7))
  const jenis = (t: string) => { if (l.some(x => t >= x.mulai && t < geser(x.mulai, x.lama))) return 'haid'; for (let i = 0; i < 6 && s.berikut; i++) { const b = geser(s.berikut, i * s.panjang); if (t >= b && t < geser(b, s.lama)) return 'kira'; const o = geser(b, -14); if (t >= geser(o, -5) && t <= geser(o, 1) && t > s.last!.mulai) return 'subur' } return '' }
  return <>
    {s.berikut ? <div className="kotak"><Angka2 data={[[telat > 0 ? 'Terlambat' : telat === 0 ? 'Perkiraan mulai' : 'Haid berikutnya', telat > 0 ? `${telat} hari` : telat === 0 ? 'Hari ini' : `${-telat} hari lagi`, 'besar'], ['Perkiraan tanggal', tgl(s.berikut, { day: 'numeric', month: 'long' })], ['Hari ke', s.hariKe], ['Panjang siklus', `${s.panjang} hari`], ['Perkiraan subur', `${tgl(s.subur![0], { day: 'numeric', month: 'short' })} – ${tgl(s.subur![1], { day: 'numeric', month: 'short' })}`]]} />
      {l.length < 3 && <p className="redup">Baru {l.length} catatan, jadi perkiraan ini masih kasar. Mulai akurat setelah tiga siklus.</p>}</div> : <Catatan>Catat tanggal haid terakhirmu untuk mulai. Datanya hanya ada di perangkat ini dan tidak dikirim ke siapa pun.</Catatan>}
    {(telat > 14 || s.goyang > 9) && <Catatan awas>{telat > 14 ? 'Sudah terlambat lebih dari dua minggu.' : 'Panjang siklusmu berubah-ubah lebih dari sembilan hari.'} Sebaiknya periksa ke bidan atau dokter.</Catatan>}
    <div className="kotak"><h2>Catat haid</h2><Kolom label="Hari pertama"><Teks type="date" value={m} max={hari} on={v => v && setM(v)} /></Kolom><Kolom baris label="Lamanya"><Langkah label="lama haid" value={lama} on={setLama} min={1} max={14} akhiran=" hari" /></Kolom><Btn jenis="utama" onClick={tambah}>Simpan</Btn></div>
    <div className="kotak"><div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}><IkonBtn ikon={CaretLeft} label="Bulan sebelumnya" onClick={() => pindah(-1)} /><b>{d0.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</b><IkonBtn ikon={CaretRight} label="Bulan berikutnya" onClick={() => pindah(1)} /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, textAlign: 'center' }}>{['S', 'S', 'R', 'K', 'J', 'S', 'M'].map((h, i) => <small key={i} className="redup">{h}</small>)}{Array.from({ length: awal }, (_, i) => <span key={'k' + i} />)}{Array.from({ length: n }, (_, i) => { const t = `${bln}-${String(i + 1).padStart(2, '0')}`, j = jenis(t); return <span key={t} title={{ haid: 'Haid', kira: 'Perkiraan haid', subur: 'Perkiraan subur', '': '' }[j]} style={{ height: 42, display: 'grid', placeItems: 'center', borderRadius: 21, fontWeight: t === hari ? 800 : 500, textDecoration: t === hari ? 'underline' : 'none', background: j === 'haid' ? '#b8294a' : j === 'subur' ? 'var(--c)' : 'transparent', color: j === 'haid' ? '#fff' : j === 'subur' ? 'var(--dc)' : 'inherit', border: j === 'kira' ? '2.5px dashed #c9405f' : 0 }}>{i + 1}</span> })}</div>
      <p className="redup kecil-teks">Merah: haid. Garis putus: perkiraan haid. Kuning: perkiraan subur.</p></div>
    {l.length > 0 && <div className="kotak"><h2>Riwayat</h2><ul className="daftar">{[...l].sort((a, b) => b.mulai.localeCompare(a.mulai)).map((x, i, arr) => <li key={x.mulai}><span className="utama-b"><b>{tgl(x.mulai)}</b><small>{x.lama} hari{arr[i + 1] ? `, siklus ${selisih(arr[i + 1].mulai, x.mulai)} hari` : ''}</small></span><IkonBtn ikon={Trash} label={`Hapus ${tgl(x.mulai)}`} onClick={() => setL(o => o.filter(y => y.mulai !== x.mulai))} /></li>)}</ul></div>}
    <Catatan>Perkiraan masa subur sering meleset. Jangan dipakai untuk mencegah kehamilan.</Catatan>
  </>
}
