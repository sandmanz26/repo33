import { useEffect, useRef, useState } from 'react'
import { Pause, Play, SkipForward, Stop } from '@phosphor-icons/react'
import { Jam, Angka2, Btn, Kolom, Langkah, Lipat, Teks } from '../ui/kit'
import { getVal, setVal, useStored } from '../lib/store'
import { durasi, geser, dari, num, ymd } from '../lib/format'
import { audioCtx, lonceng } from '../lib/audio'
import { batalIngatkan, getar, ingatkan, layarMenyala } from '../lib/notif'

export interface Sesi { t: number; menit: number; label: string }
interface Jalan { fase: 'fokus' | 'jeda' | 'panjang'; akhir: number; sisa: number | null; ke: number }
export function Lingkar({ p, children }: { p: number; children: React.ReactNode }) { const C = 2 * Math.PI * 46; return <div className="lingkar"><svg viewBox="0 0 100 100" aria-hidden><circle cx="50" cy="50" r="46" fill="none" stroke="var(--garis)" strokeWidth="6" /><circle cx="50" cy="50" r="46" fill="none" stroke="var(--c)" strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - Math.max(0, Math.min(1, p)))} /></svg><div className="tengah">{children}</div></div> }
const NAMA = { fokus: 'Fokus', jeda: 'Istirahat', panjang: 'Istirahat panjang' }

export default function Fokus() {
  const [a, setA] = useStored('fokus-atur', { fokus: 25, jeda: 5, panjang: 15, label: '' }), [log] = useStored<Sesi[]>('fokus-log', []), [j, setJ] = useStored<Jalan | null>('fokus-jalan', null), [, tik] = useState(0), selesai = useRef(false)
  const mulai = (fase: Jalan['fase'], ke: number, sejak = Date.now()) => { audioCtx(); selesai.current = false; const akhir = sejak + a[fase] * 6e4; setJ({ fase, akhir, sisa: null, ke }); layarMenyala(true); ingatkan('fokus', fase === 'fokus' ? 'Sesi fokus selesai' : 'Istirahat selesai', fase === 'fokus' ? 'Waktunya istirahat sebentar.' : 'Siap lanjut?', new Date(akhir)) }
  const berhenti = () => { setJ(null); layarMenyala(false); batalIngatkan('fokus') }
  const catat = (menit: number, t = Date.now()) => { if (menit >= 1) setVal('fokus-log', [...getVal<Sesi[]>('fokus-log', []), { t, menit: Math.round(menit), label: getVal('fokus-atur', a).label.trim() }]) }
  useEffect(() => { if (j && j.sisa === null) layarMenyala(true); return () => { layarMenyala(false) } }, []) // eslint-disable-line
  const sisa = j ? (j.sisa ?? j.akhir - Date.now()) / 1000 : a.fokus * 60
  // Waktu dihitung dari jam selesai, bukan dari jumlah detak, jadi tetap benar walau layar sempat mati.
  useEffect(() => { if (!j || j.sisa !== null) return; const id = setInterval(() => { tik(x => x + 1); if (Date.now() >= j.akhir && !selesai.current) { selesai.current = true; lonceng(); getar(true); if (j.fase === 'fokus') { const jd = j.ke % 4 === 0 ? 'panjang' : 'jeda'; catat(a.fokus, j.akhir); if (j.akhir + a[jd] * 6e4 > Date.now()) mulai(jd, j.ke, j.akhir); else setJ({ fase: 'fokus', akhir: 0, sisa: a.fokus * 6e4, ke: j.ke + 1 }) } else setJ({ fase: 'fokus', akhir: 0, sisa: a.fokus * 6e4, ke: j.ke + 1 }) } }, 250); return () => clearInterval(id) }, [j]) // eslint-disable-line
  const hari = ymd(), per = (d: string) => log.filter(s => ymd(new Date(s.t)) === d).reduce((x, s) => x + s.menit, 0), pekan = Array.from({ length: 7 }, (_, i) => geser(hari, i - 6)).map(d => ({ d, m: per(d) })), mx = Math.max(60, ...pekan.map(p => p.m)), total = a[j?.fase ?? 'fokus'] * 60, lab = Object.entries(log.filter(s => ymd(new Date(s.t)) >= pekan[0].d && s.label).reduce<Record<string, number>>((o, s) => ({ ...o, [s.label]: (o[s.label] ?? 0) + s.menit }), {})).sort((x, y) => y[1] - x[1])
  return <>
    <div className="kotak"><Lingkar p={j ? sisa / total : 1}><div className="waktu" data-testid="waktu"><Jam t={durasi(Math.ceil(sisa))} /></div><b>{j ? NAMA[j.fase] : 'Siap'}</b>{j?.fase === 'fokus' && <div className="redup">sesi ke-{j.ke}</div>}</Lingkar>
      <Teks value={a.label} on={label => setA({ ...a, label })} placeholder="Mengerjakan apa?" aria-label="Mengerjakan apa" list="label-fokus" /><datalist id="label-fokus">{[...new Set(log.map(s => s.label).filter(Boolean))].slice(-8).map(x => <option key={x} value={x} />)}</datalist>
      <div className="aksi">{!j ? <Btn jenis="utama" ikon={Play} onClick={() => mulai('fokus', 1)}>Mulai fokus</Btn> : <>{j.sisa === null ? <Btn ikon={Pause} onClick={() => { setJ({ ...j, sisa: Math.max(0, j.akhir - Date.now()) }); batalIngatkan('fokus') }}>Jeda</Btn> : <Btn jenis="utama" ikon={Play} onClick={() => { audioCtx(); selesai.current = false; const akhir = Date.now() + j.sisa!; setJ({ ...j, akhir, sisa: null }); layarMenyala(true); ingatkan('fokus', 'Waktu habis', NAMA[j.fase] + ' selesai.', new Date(akhir)) }}>Lanjut</Btn>}
        {j.fase !== 'fokus' && <Btn ikon={SkipForward} onClick={() => mulai('fokus', j.ke + 1)}>Lewati istirahat</Btn>}<Btn ikon={Stop} onClick={() => { if (j.fase === 'fokus') catat((total - sisa) / 60); berhenti() }}>Selesai</Btn></>}</div></div>
    {log.length > 0 && <div className="kotak"><Angka2 data={[['Hari ini', `${num(per(hari))} menit`], ['Tujuh hari', `${num(pekan.reduce((x, p) => x + p.m, 0) / 60, 1)} jam`]]} />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8, alignItems: 'end', height: 130 }} role="img" aria-label={pekan.map(p => `${dari(p.d).toLocaleDateString('id-ID', { weekday: 'long' })} ${p.m} menit`).join(', ')}>{pekan.map(p => <div key={p.d} style={{ textAlign: 'center', fontSize: 13 }}><span className="redup" style={{ fontSize: 13 }}>{p.m || ''}</span><div style={{ height: Math.max(3, (p.m / mx) * 80), background: p.m ? 'var(--c)' : 'var(--garis)', borderRadius: '5px 5px 0 0' }} />{dari(p.d).toLocaleDateString('id-ID', { weekday: 'short' })}</div>)}</div>
      {lab.length > 0 && <div className="rinci">{lab.slice(0, 5).map(([l, m]) => <div key={l}><span>{l}</span><span>{m} menit</span></div>)}</div>}</div>}
    {!j && <Lipat judul="Ganti durasi">{(['fokus', 'jeda', 'panjang'] as const).map(x => <Kolom baris key={x} label={NAMA[x]}><Langkah label={NAMA[x]} value={a[x]} on={v => setA({ ...a, [x]: v })} min={x === 'fokus' ? 5 : 1} max={120} step={x === 'fokus' ? 5 : 1} akhiran=" mnt" /></Kolom>)}</Lipat>}
  </>
}
