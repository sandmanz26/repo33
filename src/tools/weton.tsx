import { useState } from 'react'
import { Kolom, Pilih, Teks } from '../ui/kit'
import { useHari } from '../lib/hari'
import { hijriah, selamatan, weton } from '../lib/kecil'
import { geser, tgl } from '../lib/format'

const L = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' } as const
export default function Weton() {
  const h = useHari(), [m, setM] = useState<'weton' | 'selamatan'>('weton'), [s, setS] = useState(h), w = s ? weton(s) : null
  const lagi = () => { let x = h; for (let i = 0; i < 35; i++, x = geser(x, 1)) { const y = weton(x); if (y.hari === w!.hari && y.pasaran === w!.pasaran) return x } return h }
  return <><Pilih berjudul label="Hitung" value={m} on={setM} opsi={[['weton', 'Weton'], ['selamatan', 'Selamatan']]} />
    <div className="kotak"><Kolom label={m === 'weton' ? 'Tanggal' : 'Tanggal wafat'}><Teks type="date" value={s} on={setS} /></Kolom>{w && m === 'weton' && <><div className="jawab" data-testid="weton"><b>{w.hari} {w.pasaran}</b><span>Neptu {w.neptu}</span></div><div className="rinci"><div><span>Hijriah</span><b data-testid="hijriah">{hijriah(s)}</b></div><div><span>Weton ini berikutnya</span><b>{lagi() === h ? 'Hari ini' : tgl(lagi())}</b></div></div></>}
      {s && m === 'selamatan' && <div className="rinci" data-testid="selamatan">{selamatan(s).map(x => <div key={x.n}><span>{x.n}</span><b>{weton(x.tgl).pasaran}, {tgl(x.tgl, L)}</b></div>)}</div>}</div>
    <p className="redup">{m === 'weton' ? 'Pergantian hari di sini tengah malam. Kalau lahir setelah magrib, hitungan Jawa biasanya memakai tanggal berikutnya. Tanggal Hijriah bisa berbeda satu hari dari ketetapan pemerintah.' : 'Hari wafat dihitung sebagai hari pertama. Kalau wafatnya setelah magrib, sebagian keluarga memakai tanggal berikutnya.'}</p></>
}
