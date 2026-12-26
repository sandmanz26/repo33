import { useState } from 'react'
import { HourglassMedium, Plus } from '@phosphor-icons/react'
import { Btn, Kolom, Kosong, Lembar, Saklar, Teks } from '../ui/kit'
import { kabar, terhapus } from '../ui/dialog'
import { useStored } from '../lib/store'
import { useHari } from '../lib/hari'
import { batalIngatkan, bisaIngatkan, ingatkan } from '../lib/notif'
import { dari, num, selisih, tambahBulan, tgl } from '../lib/format'
import { uid } from '../lib/store'

export interface Acara { id: string; nama: string; tgl: string; tahunan: boolean; ingat: boolean }
/** Tanggal berikutnya untuk yang berulang tiap tahun. */
export const berikut = (a: Acara, h: string) => { if (!a.tahunan || a.tgl >= h) return a.tgl; const n = dari(h).getFullYear() - dari(a.tgl).getFullYear(), x = tambahBulan(a.tgl, n * 12); return x >= h ? x : tambahBulan(a.tgl, (n + 1) * 12) }
export default function HitungMundur() {
  const h = useHari(), [l, setL] = useStored<Acara[]>('hitung-mundur', []), [f, setF] = useState<Acara | null>(null), urut = l.map(a => ({ a, d: selisih(h, berikut(a, h)) })).sort((x, y) => (x.d < 0 ? 1e6 - x.d : x.d) - (y.d < 0 ? 1e6 - y.d : y.d)), baru = () => setF({ id: '', nama: '', tgl: '', tahunan: false, ingat: bisaIngatkan })
  const simpan = () => { if (!f?.nama.trim() || !f.tgl) return; const x = { ...f, id: f.id || uid(), nama: f.nama.trim() }; setL(o => (f.id ? o.map(y => (y.id === x.id ? x : y)) : [...o, x])); setF(null); batalIngatkan('acara' + x.id).then(() => { if (x.ingat && bisaIngatkan) { const d = dari(berikut(x, h)); d.setHours(8); ingatkan('acara' + x.id, x.nama, 'Hari ini waktunya.', d).then(ok => { if (!ok && d.getTime() > Date.now()) kabar('Izin notifikasi belum diberikan, jadi pengingatnya belum aktif.', true) }) } }) }
  return <>{urut.length ? urut.map(({ a, d }) => <button type="button" className="kotak" key={a.id} onClick={() => setF(a)} style={{ width: '100%', gridTemplateColumns: '1fr auto', alignItems: 'center', textAlign: 'left' }}><span><b style={{ fontSize: 18 }}>{a.nama}</b><small className="redup" style={{ display: 'block' }}>{tgl(berikut(a, h), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}{a.tahunan && berikut(a, h) !== a.tgl && `, ke-${dari(berikut(a, h)).getFullYear() - dari(a.tgl).getFullYear()}`}</small></span><span style={{ textAlign: 'right' }}>{d === 0 ? <b style={{ fontSize: 26 }}>Hari ini</b> : <><b style={{ fontSize: 40, letterSpacing: '-.04em', lineHeight: 1 }}>{num(Math.abs(d))}</b><small className="redup" style={{ display: 'block' }}>{d > 0 ? 'hari lagi' : 'hari lalu'}</small></>}</span></button>)
      : <Kosong ikon={HourglassMedium} judul="Menunggu hari apa?" aksi={<Btn jenis="utama" ikon={Plus} onClick={baru}>Tambah hari</Btn>}>Ulang tahun, pernikahan, ujian, atau jatuh tempo.</Kosong>}
    {l.length > 0 && <Btn ikon={Plus} onClick={baru}>Tambah hari</Btn>}
    <Lembar buka={!!f} tutup={() => setF(null)} judul={f?.id ? f.nama || 'Ubah' : 'Tambah hari'}>{f && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); simpan() }}><Kolom label="Nama"><Teks autoFocus={!f.id} value={f.nama} on={nama => setF({ ...f, nama })} placeholder="Ulang tahun Ibu" maxLength={60} /></Kolom><Kolom label="Tanggal"><Teks type="date" value={f.tgl} on={t => setF({ ...f, tgl: t })} /></Kolom><Saklar label="Berulang tiap tahun" value={f.tahunan} on={tahunan => setF({ ...f, tahunan })} />{bisaIngatkan && <Saklar label="Ingatkan pagi harinya" value={f.ingat} on={ingat => setF({ ...f, ingat })} />}<div className="aksi">{f.id && <Btn onClick={() => { const x = l.find(y => y.id === f.id)!; setL(o => o.filter(y => y.id !== f.id)); batalIngatkan('acara' + f.id); setF(null); terhapus(`${x.nama} dihapus`, () => setL(o => [...o, x])) }}>Hapus</Btn>}<Btn jenis="utama" type="submit" disabled={!f.nama.trim() || !f.tgl}>Simpan</Btn></div></form>}</Lembar></>
}
