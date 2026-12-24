import { useHari } from '../lib/hari'
import { useState } from 'react'
import { CalendarPlus, Check, CheckSquare, Fire, Plus } from '@phosphor-icons/react'
import { Btn, Kolom, Kosong, Langkah, Lembar, Teks } from '../ui/kit'
import { uid, useStored } from '../lib/store'
import { dari, geser, tgl, ymd } from '../lib/format'
import { rekor, rentetan, selesai, type Kebiasaan, type Log } from '../lib/diri'
import { bisaIngatkan, getar, ics, ingatkanRutin } from '../lib/notif'
import { simpan as unduh } from '../lib/files'
import { kabar, tanya } from '../ui/dialog'
import { catat } from './kebiasaan-inti'

const HARI = ['M', 'S', 'S', 'R', 'K', 'J', 'S'], NAMA = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'], SARAN: [string, number, string][] = [['Minum air', 8, 'gelas'], ['Baca 10 halaman', 1, ''], ['Jalan kaki 30 menit', 1, ''], ['Tidur sebelum jam 11', 1, ''], ['Tanpa minuman manis', 1, '']]

export default function HalamanKebiasaan() {
  const [l, setL] = useStored<Kebiasaan[]>('kebiasaan', []), [log, setLog] = useStored<Log>('kebiasaan-log', {}), [f, setF] = useState<Kebiasaan | null>(null), hari = useHari(), pekan = Array.from({ length: 7 }, (_, i) => geser(hari, i - 6)), aktif = l.filter(k => !k.arsip)
  const baru = (nama = '', target = 1, satuan = ''): Kebiasaan => ({ id: '', nama, hari: [0, 1, 2, 3, 4, 5, 6], target, satuan, mulai: hari }), simpan = (x: Kebiasaan) => {
    const k = x.id ? x : { ...x, id: uid() }; setL(o => (x.id ? o.map(y => (y.id === k.id ? k : y)) : [...o, k]))
    if (bisaIngatkan) ingatkanRutin('keb' + k.id, k.nama, 'Ketuk untuk mencatat.', k.arsip ? [] : k.hari, k.jam).then(ok => { if (!ok) kabar('Izin notifikasi belum diberikan, jadi pengingat belum aktif.', true) })
  }
  const berjam = aktif.filter(k => k.jam), KODE = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
  return <>
    {!aktif.length && <div className="kotak"><Kosong ikon={CheckSquare} judul="Mulai dari satu kebiasaan">Yang kecil dulu. Yang penting berulang, bukan besar.</Kosong><div className="pilih lipat">{SARAN.map(([n, t, s]) => <button type="button" key={n} onClick={() => simpan(baru(n, t, s))}>{n}</button>)}</div></div>}
    {aktif.map(k => { const n = log[k.id]?.[hari] ?? 0, ok = selesai(k, log, hari), r = rentetan(k, log); return <div className="kotak" key={k.id}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}><button type="button" className="utama-b" style={{ flex: 1, textAlign: 'left', padding: 0 }} onClick={() => setF(k)}><h2>{k.nama}</h2><span className="redup">{r > 0 ? <><Fire weight="fill" /> {r} hari berturut-turut</> : 'Mulai hari ini'}</span></button>
        <button type="button" aria-label={`Catat ${k.nama} hari ini`} aria-pressed={ok} onClick={() => { getar(); setLog(o => catat(o, k, ymd())) }} style={{ width: 60, height: 60, borderRadius: 30, display: 'grid', placeItems: 'center', fontWeight: 700, background: ok ? 'var(--c)' : 'var(--isian)', color: ok ? 'var(--dc)' : 'inherit', border: '3px solid var(--c)' }}>{ok ? <Check size={28} weight="bold" /> : k.target > 1 ? `${n}/${k.target}` : ''}</button></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>{pekan.map(t => { const s = selesai(k, log, t), w = k.hari.includes(dari(t).getDay()); return <button type="button" key={t} aria-label={`${tgl(t)}: ${s ? 'selesai' : 'belum'}`} aria-pressed={s} onClick={() => setLog(o => catat(o, k, t))} style={{ minHeight: 48, borderRadius: 8, background: s ? 'var(--c)' : 'var(--isian)', color: s ? 'var(--dc)' : 'var(--tinta2)', opacity: w ? 1 : .4, fontSize: 13, lineHeight: 1.2, padding: 0 }}>{HARI[dari(t).getDay()]}<br /><b style={{ fontSize: 16 }}>{dari(t).getDate()}</b></button> })}</div>
      {rekor(k, log) > 6 && <p className="redup kecil-teks">Rekor {rekor(k, log)} hari. {Object.keys(log[k.id] ?? {}).filter(t => selesai(k, log, t)).length} kali selesai sejak {tgl(k.mulai)}.</p>}</div> })}
    {!bisaIngatkan && berjam.length > 0 && <Btn ikon={CalendarPlus} onClick={async () => kabar(await unduh([{ name: 'kebiasaan.ics', blob: ics(berjam.map(k => { let t = hari; while (!k.hari.includes(dari(t).getDay())) t = geser(t, 1); return { uid: k.id, judul: k.nama, tgl: t, jam: k.jam, ulang: `FREQ=WEEKLY;BYDAY=${k.hari.map(h => KODE[h]).join(',')}` } })) }]))}>Pasang pengingat di kalender</Btn>}
    <Btn jenis={aktif.length ? '' : 'utama'} ikon={Plus} penuh onClick={() => setF(baru())}>Tambah kebiasaan</Btn>
    {l.some(k => k.arsip) && <div className="kotak"><h2>Diarsipkan</h2><ul className="daftar">{l.filter(k => k.arsip).map(k => <li key={k.id}><span className="utama-b"><b>{k.nama}</b></span><Btn kecil onClick={() => simpan({ ...k, arsip: false })}>Aktifkan</Btn></li>)}</ul></div>}
    <Lembar buka={!!f} tutup={() => setF(null)} judul={f?.id ? 'Ubah kebiasaan' : 'Kebiasaan baru'}>{f && <form style={{ display: 'grid', gap: 14 }} onSubmit={e => { e.preventDefault(); simpan({ ...f, nama: f.nama.trim() }); setF(null) }}><Kolom label="Nama"><Teks value={f.nama} on={nama => setF({ ...f, nama })} placeholder="Olahraga pagi" autoFocus maxLength={90} /></Kolom>
      <span className="lbl">Hari</span><div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>{[1, 2, 3, 4, 5, 6, 0].map(h => { const y = f.hari.includes(h); return <button type="button" key={h} aria-label={NAMA[h]} aria-pressed={y} onClick={() => setF({ ...f, hari: y ? f.hari.filter(x => x !== h) : [...f.hari, h] })} style={{ height: 46, borderRadius: 8, fontWeight: 650, background: y ? 'var(--c)' : 'var(--isian)', color: y ? 'var(--dc)' : 'inherit', padding: 0 }}>{HARI[h]}</button> })}</div>
      <Kolom baris label="Berapa kali sehari"><Langkah label="target harian" value={f.target} on={target => setF({ ...f, target })} min={1} max={50} /></Kolom>
      <Kolom label="Ingatkan jam (opsional)" hint={bisaIngatkan ? undefined : 'Di versi web, pengingatnya dipasang lewat kalender HP-mu.'}><Teks type="time" value={f.jam ?? ''} on={jam => setF({ ...f, jam: jam || undefined })} /></Kolom>
      <div className="aksi">{f.id && <><Btn onClick={async () => { if (await tanya({ judul: `Hapus ${f.nama}?`, isi: 'Riwayatnya ikut hilang. Kalau hanya mau berhenti sebentar, arsipkan saja.', ya: 'Hapus', bahaya: true })) { if (bisaIngatkan) ingatkanRutin('keb' + f.id, '', '', []); setL(o => o.filter(x => x.id !== f.id)); setLog(({ [f.id]: _, ...o }) => o); setF(null) } }}>Hapus</Btn><Btn onClick={() => { simpan({ ...f, arsip: true }); setF(null) }}>Arsipkan</Btn></>}<Btn jenis="utama" type="submit" disabled={!f.nama.trim() || !f.hari.length}>Simpan</Btn></div></form>}</Lembar>
  </>
}
