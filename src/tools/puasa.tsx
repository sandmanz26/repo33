import { useEffect, useState } from 'react'
import { Btn, Angka2, Jam, IkonBtn, Kolom, Pilih, Langkah, Teks } from '../ui/kit'
import { Trash } from '@phosphor-icons/react'
import { useStored } from '../lib/store'
import { durasi, jam, num, tgl, ymd } from '../lib/format'
import { batalIngatkan, ingatkan } from '../lib/notif'
import { Lingkar } from './fokus'
import { kabar, tanya } from '../ui/dialog'

export interface Puasa { aktif: { mulai: number; target: number } | null; riwayat: { mulai: number; selesai: number; target: number }[] }
const lokal = (t: number) => { const d = new Date(t); return `${ymd(d)}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` }
export default function PuasaBerkala() {
  const [p, setP] = useStored<Puasa>('puasa', { aktif: null, riwayat: [] }), [target, setTarget] = useStored('puasa-target', 16), [, tik] = useState(0), a = p.aktif, lewat = a ? (Date.now() - a.mulai) / 1000 : 0, cukup = a ? lewat >= a.target * 3600 : false
  useEffect(() => { if (!a) return; const id = setInterval(() => tik(x => x + 1), 1000); return () => clearInterval(id) }, [a])
  const set = (mulai: number, t: number) => { setP(o => ({ ...o, aktif: { mulai, target: t } })); ingatkan('puasa', 'Target puasa tercapai', `Sudah ${t} jam. Berbuka pelan-pelan.`, new Date(mulai + t * 36e5)) }
  const r = p.riwayat, akhir7 = r.filter(x => x.selesai > Date.now() - 6048e5), jamR = (x: (typeof r)[0]) => (x.selesai - x.mulai) / 36e5
  return <>
    <div className="kotak"><Lingkar p={a ? lewat / (a.target * 3600) : 0}><div className="waktu" style={{ fontSize: 46 }}>{a ? <Jam t={durasi(lewat)} /> : `${target} jam`}</div><b>{a ? (cukup ? 'Target tercapai' : `Sisa ${durasi(a.target * 3600 - lewat)}`) : 'Siap mulai'}</b>{a && <div className="redup">Boleh makan {jam(a.mulai + a.target * 36e5)}</div>}</Lingkar>
      {!a ? <><Pilih label="Pola" value={[14, 16, 18, 20].includes(target) ? target : 0} on={v => v && setTarget(v)} opsi={[[14, '14:10'], [16, '16:8'], [18, '18:6'], [20, '20:4']]} /><Kolom baris label="Atau atur sendiri"><Langkah label="lama puasa" value={target} on={setTarget} min={8} max={24} akhiran=" jam" /></Kolom><Btn jenis="utama" onClick={() => set(Date.now(), target)}>Mulai puasa</Btn></>
        : <><Kolom label="Mulai sejak" hint="Lupa menekan mulai? Ubah jamnya di sini."><Teks type="datetime-local" value={lokal(a.mulai)} max={lokal(Date.now())} on={v => { const t = new Date(v).getTime(); if (t && t <= Date.now() && t > Date.now() - 48 * 36e5) set(t, a.target); else if (t) kabar('Jam mulai harus dalam 48 jam terakhir.', true) }} /></Kolom>
          <Btn jenis={cukup ? 'utama' : ''} onClick={async () => { if (lewat < 3600 && !(await tanya({ judul: 'Hentikan sekarang?', isi: 'Kurang dari satu jam tidak masuk riwayat.', ya: 'Hentikan' }))) return; batalIngatkan('puasa'); setP(o => ({ aktif: null, riwayat: lewat < 3600 ? o.riwayat : [{ mulai: a.mulai, selesai: Date.now(), target: a.target }, ...o.riwayat] })) }}>Akhiri puasa</Btn></>}</div>
    {r.length > 0 && <div className="kotak"><Angka2 data={[['Tujuh hari terakhir', `${akhir7.length} kali`], ['Rata-rata', `${num(r.slice(0, 14).reduce((s, x) => s + jamR(x), 0) / Math.min(14, r.length), 1)} jam`]]} /><ul className="daftar">{r.slice(0, 14).map((x, i) => <li key={x.mulai}><span className="utama-b"><b>{num(jamR(x), 1)} jam</b><small>{tgl(ymd(new Date(x.mulai)), { day: 'numeric', month: 'short' })}, {jam(x.mulai)}–{jam(x.selesai)}{jamR(x) >= x.target ? ', sesuai target' : ''}</small></span><IkonBtn ikon={Trash} label="Hapus catatan" onClick={() => setP(o => ({ ...o, riwayat: o.riwayat.filter((_, j) => j !== i) }))} /></li>)}</ul></div>}
    <p className="redup">Minum air putih yang cukup. Berhenti kalau pusing, gemetar, atau lemas.</p>
  </>
}
