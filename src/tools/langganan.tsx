import { useEffect, useState } from 'react'
import { CalendarCheck, CalendarPlus, Plus } from '@phosphor-icons/react'
import { Angka2, Btn, Kolom, Kosong, Lembar, Pilih, Saklar, Teks, Uang } from '../ui/kit'
import { uid, useStored } from '../lib/store'
import { dari, geser, num, rp, selisih, tgl, ymd } from '../lib/format'
import { perBulan, tagihanBerikut, type Langganan, type Siklus } from '../lib/uang'
import { batalIngatkan, bisaIngatkan, ics, ingatkan } from '../lib/notif'
import { simpan } from '../lib/files'
import { kabar } from '../ui/dialog'

const SIK: Record<Siklus, string> = { minggu: 'minggu', bulan: 'bulan', '3bulan': '3 bulan', tahun: 'tahun' }, R: Record<Siklus, string> = { minggu: 'FREQ=WEEKLY', bulan: 'FREQ=MONTHLY', '3bulan': 'FREQ=MONTHLY;INTERVAL=3', tahun: 'FREQ=YEARLY' }
export const kapan = (d: number) => (d === 0 ? 'hari ini' : d === 1 ? 'besok' : `${d} hari lagi`)
export default function PantauLangganan() {
  const [l, setL] = useStored<Langganan[]>('langganan', []), [f, setF] = useState<Langganan | null>(null), hari = ymd(), aktif = l.filter(x => x.aktif).map(x => ({ ...x, next: tagihanBerikut(x, hari) })).sort((a, b) => a.next.localeCompare(b.next)), bln = aktif.reduce((a, x) => a + perBulan(x), 0)
  useEffect(() => { if (bisaIngatkan) for (const x of l) { if (!x.aktif) { batalIngatkan('lgn' + x.id); continue } const d = dari(geser(tagihanBerikut(x), -2)); d.setHours(9); ingatkan('lgn' + x.id, `${x.nama} ditagih lusa`, `${rp(x.harga)}. Batalkan sekarang kalau sudah tidak dipakai.`, d) } }, [l])
  return <>
    <div className="kotak"><Angka2 data={[['Setahun kamu bayar', rp(bln * 12), 'besar'], ['Rata-rata per bulan', rp(bln)], ['Langganan aktif', num(aktif.length)]]} /></div>
    <Btn jenis="utama" ikon={Plus} penuh onClick={() => setF({ id: '', nama: '', harga: 0, siklus: 'bulan', mulai: hari, aktif: true })}>Tambah langganan</Btn>
    <div className="kotak">{l.length ? <ul className="daftar">{aktif.map(x => { const d = selisih(hari, x.next); return <li key={x.id}><button type="button" className="utama-b" onClick={() => setF(l.find(y => y.id === x.id)!)}><b>{x.nama}</b><small style={d <= 3 ? { color: 'var(--bahaya)', fontWeight: 600 } : undefined}>{x.coba ? 'Masa coba habis ' : 'Ditagih '}{kapan(d)}, {tgl(x.next, { day: 'numeric', month: 'short' })}</small></button><span className="nilai">{rp(x.harga)}<small className="redup">/{SIK[x.siklus]}</small></span></li> })}{l.filter(x => !x.aktif).map(x => <li key={x.id} style={{ opacity: .6 }}><button type="button" className="utama-b" onClick={() => setF(x)}><b>{x.nama}</b><small>Berhenti, hemat {rp(perBulan(x) * 12)} setahun</small></button></li>)}</ul> : <Kosong ikon={CalendarCheck} judul="Belum ada langganan">Mulai dari yang paling sering terlupa: masa coba gratis yang minta kartu.</Kosong>}
      {aktif.length > 0 && <Btn ikon={CalendarPlus} onClick={async () => kabar(await simpan([{ name: 'langganan.ics', blob: ics(aktif.map(x => ({ uid: x.id, judul: `${x.nama} ditagih ${rp(x.harga)}`, tgl: x.next, ulang: R[x.siklus], ingatHari: 2 }))) }]))}>Masukkan ke kalender</Btn>}{!bisaIngatkan && aktif.length > 0 && <p className="redup kecil-teks">Kalender akan mengingatkan dua hari sebelum tagihan.</p>}</div>
    <Lembar buka={!!f} tutup={() => setF(null)} judul={f?.id ? 'Ubah langganan' : 'Tambah langganan'}>{f && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); setL(o => (f.id ? o.map(x => (x.id === f.id ? f : x)) : [...o, { ...f, id: uid() }])); setF(null) }}>
      <Kolom label="Nama"><Teks value={f.nama} on={nama => setF({ ...f, nama })} placeholder="Netflix" list="lgn" autoFocus /></Kolom><datalist id="lgn">{['Netflix', 'Spotify', 'YouTube Premium', 'Disney+', 'iCloud+', 'Google One', 'ChatGPT', 'Canva', 'Vidio', 'Internet rumah', 'BPJS', 'Gym'].map(x => <option key={x} value={x} />)}</datalist><Kolom label="Harga"><Uang value={f.harga} on={harga => setF({ ...f, harga })} /></Kolom><Pilih label="Ditagih tiap" value={f.siklus} on={siklus => setF({ ...f, siklus })} opsi={[['minggu', 'Minggu'], ['bulan', 'Bulan'], ['3bulan', '3 bulan'], ['tahun', 'Tahun']]} /><Kolom label="Tanggal tagihan" hint="Boleh yang lalu atau yang akan datang."><Teks type="date" value={f.mulai} on={t => t && setF({ ...f, mulai: t })} /></Kolom><Saklar label="Masih masa coba gratis" value={!!f.coba} on={coba => setF({ ...f, coba })} />{f.id && <Saklar label="Masih aktif" hint="Matikan setelah kamu berhenti berlangganan." value={f.aktif} on={aktif => setF({ ...f, aktif })} />}
      <div className="aksi">{f.id && <Btn onClick={() => { batalIngatkan('lgn' + f.id); setL(o => o.filter(x => x.id !== f.id)); setF(null) }}>Hapus</Btn>}<Btn jenis="utama" type="submit" disabled={!f.nama.trim() || !f.harga}>Simpan</Btn></div></form>}</Lembar>
  </>
}
